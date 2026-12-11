import crypto from 'crypto';
import express from 'express';
import type { Express, Request, Response } from 'express';
import Stripe from 'stripe';
import {
  ONE_TIME_GIFT_TIER,
  SUPPORT_TIERS,
  getOneTimeCustomBounds,
} from '../src/data/supportTiers.ts';
import type { SupportTierId } from '../src/data/supportTiers.ts';
import type {
  SubscriptionStatus,
  SupportFrequency,
  TransactionStatus,
} from '../src/types/lumo.ts';

const MAX_TRACKED_SESSIONS = 500;
const MAX_RATE_BUCKETS = 1_000;
const DUPLICATE_SUCCESS_WINDOW_MS = 10 * 60_000;
const DUPLICATE_PENDING_WINDOW_MS = 90_000;
const SESSION_ID_PATTERN = /^cs_(?:test_|live_)?[a-zA-Z0-9]{10,120}$/;
const SUB_ID_PATTERN = /^sub_[a-zA-Z0-9]{6,80}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface TrackedStripeSession {
  sessionId: string;
  verifyToken: string;
  frequency: SupportFrequency;
  amountSubunit: number;
  currency: 'USD';
  tierId: SupportTierId;
  tierName: string;
  email: string;
  supporterName: string;
  status: 'pending' | TransactionStatus;
  subscriptionId?: string;
  subscriptionStatus?: SubscriptionStatus;
  currentPeriodEnd?: string | null;
  customerId?: string;
  createdAt: number;
  verifiedAt?: string;
}

const rateBuckets = new Map<string, number[]>();
const trackedSessions = new Map<string, TrackedStripeSession>();

let cachedStripeKey: string | null = null;
let cachedStripeClient: Stripe | null = null;

function getStripeSecretKey(): string | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key || key === 'MY_STRIPE_SECRET_KEY') return null;
  return key;
}

function getStripeWebhookSecret(): string | null {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || secret === 'MY_STRIPE_WEBHOOK_SECRET') return null;
  return secret;
}

function getStripeMode(secretKey: string | null): 'test' | 'live' | 'unconfigured' {
  if (!secretKey) return 'unconfigured';
  if (secretKey.startsWith('sk_live_') || secretKey.startsWith('rk_live_')) return 'live';
  return 'test';
}

function getStripeClient(): Stripe | null {
  const secretKey = getStripeSecretKey();
  if (!secretKey) return null;
  if (!cachedStripeClient || cachedStripeKey !== secretKey) {
    cachedStripeClient = new Stripe(secretKey, {
      timeout: 15_000,
      maxNetworkRetries: 1,
    });
    cachedStripeKey = secretKey;
  }
  return cachedStripeClient;
}

function isRateLimited(scope: string, ip: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const key = `${scope}:${ip || 'unknown'}`;
  const timestamps = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.delete(key);
  rateBuckets.set(key, timestamps);
  while (rateBuckets.size > MAX_RATE_BUCKETS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    rateBuckets.delete(oldestKey);
  }
  return false;
}

function timingSafeHexEquals(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function timingSafeEmailEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a.trim().toLowerCase()).digest();
  const hashB = crypto.createHash('sha256').update(b.trim().toLowerCase()).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function sanitizeLabel(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function parseFrequency(raw: unknown): SupportFrequency {
  return raw === 'monthly' ? 'monthly' : 'one_time';
}

function parseTierId(raw: unknown): SupportTierId {
  if (raw === 'one_time_gift' || raw === 'helper' || raw === 'champion' || raw === 'patron') {
    return raw;
  }
  return 'custom';
}

function trackSession(session: TrackedStripeSession): void {
  if (trackedSessions.has(session.sessionId)) {
    trackedSessions.delete(session.sessionId);
  }
  trackedSessions.set(session.sessionId, session);
  while (trackedSessions.size > MAX_TRACKED_SESSIONS) {
    const oldest = trackedSessions.keys().next().value;
    if (oldest === undefined) break;
    trackedSessions.delete(oldest);
  }
}

function resolveSafeAppOrigin(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall back to request host
    }
  }
  const protoHeader = (req.headers['x-forwarded-proto'] as string | undefined)
    ?.split(',')[0]
    ?.trim();
  const proto = protoHeader === 'http' || protoHeader === 'https' ? protoHeader : req.protocol;
  const rawHost = (req.headers['x-forwarded-host'] as string | undefined)
    ?.split(',')[0]
    ?.trim() || req.get('host') || 'localhost:3000';
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3000';
  return `${proto === 'https' ? 'https' : 'http'}://${safeHost}`;
}

function isAllowedStripeHostedUrl(rawUrl: string | null | undefined): rawUrl is string {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'checkout.stripe.com' ||
        parsed.hostname === 'billing.stripe.com' ||
        parsed.hostname.endsWith('.stripe.com'))
    );
  } catch {
    return false;
  }
}

function resolveUsdSelection(
  body: Record<string, unknown>,
  frequency: SupportFrequency
):
  | {
      tierId: SupportTierId;
      tierName: string;
      amountSubunit: number;
    }
  | { error: string } {
  const tierIdRaw = body.tierId;

  if (frequency === 'monthly') {
    const tier = SUPPORT_TIERS.find((t) => t.id === tierIdRaw);
    if (!tier) {
      return { error: 'Please select one of the Monthly Supporter tiers.' };
    }
    return {
      tierId: tier.id,
      tierName: tier.name,
      amountSubunit: tier.amounts.USD,
    };
  }

  const bounds = getOneTimeCustomBounds('USD');

  if (tierIdRaw === 'custom') {
    const customAmountMajorRaw = body.customAmountMajor;
    const parsedMajor =
      typeof customAmountMajorRaw === 'number'
        ? customAmountMajorRaw
        : typeof customAmountMajorRaw === 'string' && customAmountMajorRaw.trim() !== ''
          ? Number(customAmountMajorRaw)
          : NaN;

    if (!Number.isFinite(parsedMajor)) {
      return { error: 'Please enter a valid USD support amount.' };
    }
    if (Math.abs(parsedMajor * 100 - Math.round(parsedMajor * 100)) > 1e-6) {
      return { error: 'Custom amount can have at most two decimal places.' };
    }
    if (parsedMajor < bounds.minMajor || parsedMajor > bounds.maxMajor) {
      return {
        error: `Custom one-time USD amount must be between $${bounds.minMajor.toLocaleString()} and $${bounds.maxMajor.toLocaleString()}.`,
      };
    }

    const amountSubunit = Math.round(parsedMajor * 100);
    if (amountSubunit < bounds.minMajor * 100 || amountSubunit > bounds.maxMajor * 100) {
      return {
        error: `Custom one-time USD amount must be between $${bounds.minMajor.toLocaleString()} and $${bounds.maxMajor.toLocaleString()}.`,
      };
    }

    return {
      tierId: 'custom',
      tierName: 'Custom Support',
      amountSubunit,
    };
  }

  if (tierIdRaw !== ONE_TIME_GIFT_TIER.id) {
    return { error: 'Please select the One-Time Gift or enter a custom one-time USD amount.' };
  }

  return {
    tierId: ONE_TIME_GIFT_TIER.id,
    tierName: ONE_TIME_GIFT_TIER.name,
    amountSubunit: ONE_TIME_GIFT_TIER.amounts.USD,
  };
}

function findRecentDuplicate(params: {
  email: string;
  frequency: SupportFrequency;
  tierId: SupportTierId;
  amountSubunit: number;
}): TrackedStripeSession | null {
  const now = Date.now();
  const entries = Array.from(trackedSessions.values()).reverse();
  for (const s of entries) {
    if (s.email !== params.email) continue;
    if (s.frequency !== params.frequency) continue;
    if (s.tierId !== params.tierId) continue;
    if (s.amountSubunit !== params.amountSubunit) continue;

    if (s.status === 'success' && now - s.createdAt < DUPLICATE_SUCCESS_WINDOW_MS) {
      return s;
    }
    if (s.status === 'pending' && now - s.createdAt < DUPLICATE_PENDING_WINDOW_MS) {
      return s;
    }
  }
  return null;
}

function mapStripeSubscription(sub: Stripe.Subscription): {
  subscriptionId: string;
  subscriptionStatus: SubscriptionStatus;
  currentPeriodEnd: string | null;
} {
  let subscriptionStatus: SubscriptionStatus = 'active';
  if (sub.status === 'canceled' || sub.status === 'incomplete_expired' || sub.status === 'unpaid') {
    subscriptionStatus = 'canceled';
  } else if (sub.status === 'past_due') {
    subscriptionStatus = 'past_due';
  } else if (sub.cancel_at_period_end) {
    subscriptionStatus = 'cancel_at_period_end';
  }

  // Stripe SDK v18+ stores period end on subscription items or cancel_at
  const firstItemPeriodEnd = sub.items?.data?.[0]?.current_period_end;
  const periodUnix =
    typeof firstItemPeriodEnd === 'number'
      ? firstItemPeriodEnd
      : typeof sub.cancel_at === 'number'
        ? sub.cancel_at
        : null;

  return {
    subscriptionId: sub.id,
    subscriptionStatus,
    currentPeriodEnd: periodUnix ? new Date(periodUnix * 1000).toISOString() : null,
  };
}

function isLumoOwnedStripeSession(session: Stripe.Checkout.Session): boolean {
  const meta = session.metadata ?? {};
  return (
    meta.app === 'Lumo Kids Learning Quest' &&
    (meta.purpose === 'voluntary_parent_support' || meta.purpose === 'voluntary_support')
  );
}

async function resolveStripeCustomerAndSubscription(params: {
  stripe: Stripe;
  reference: string;
  subscriptionIdInput?: string;
  email: string;
}): Promise<
  | {
      customerId: string | null;
      subscription: Stripe.Subscription | null;
      sessionId: string;
    }
  | { error: string; status: number }
> {
  const genericDenied = {
    status: 403,
    error: 'We could not verify that Stripe receipt and checkout email combination.',
  };

  let session: Stripe.Checkout.Session;
  try {
    session = await params.stripe.checkout.sessions.retrieve(params.reference, {
      expand: ['subscription'],
    });
  } catch {
    return genericDenied;
  }

  if (!isLumoOwnedStripeSession(session)) {
    return genericDenied;
  }

  const sessionEmail = (
    session.customer_details?.email ||
    session.customer_email ||
    ''
  )
    .trim()
    .toLowerCase();

  let customerId =
    typeof session.customer === 'string'
      ? session.customer
      : session.customer && 'id' in session.customer
        ? session.customer.id
        : null;

  let verifiedEmail = sessionEmail;
  if (!verifiedEmail && customerId) {
    try {
      const cust = await params.stripe.customers.retrieve(customerId);
      if (!('deleted' in cust && cust.deleted) && cust.email) {
        verifiedEmail = cust.email.trim().toLowerCase();
      }
    } catch {
      return genericDenied;
    }
  }

  if (!verifiedEmail || !timingSafeEmailEquals(verifiedEmail, params.email)) {
    return genericDenied;
  }

  let subscription: Stripe.Subscription | null = null;
  if (session.subscription && typeof session.subscription !== 'string') {
    subscription = session.subscription;
  } else if (typeof session.subscription === 'string') {
    try {
      subscription = await params.stripe.subscriptions.retrieve(session.subscription);
    } catch {
      subscription = null;
    }
  } else if (params.subscriptionIdInput && SUB_ID_PATTERN.test(params.subscriptionIdInput)) {
    try {
      const sub = await params.stripe.subscriptions.retrieve(params.subscriptionIdInput);
      const subCustomerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
      if (customerId && subCustomerId === customerId) {
        subscription = sub;
      }
    } catch {
      subscription = null;
    }
  }

  if (!customerId && subscription) {
    customerId =
      typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
  }

  return {
    customerId,
    subscription,
    sessionId: session.id,
  };
}

export function registerStripeRoutes(app: Express): void {
  // Webhook route MUST receive untouched raw Buffer BEFORE express.json() parses /api
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json', limit: '64kb' }),
    (req: Request, res: Response) => {
      const stripe = getStripeClient();
      const webhookSecret = getStripeWebhookSecret();
      if (!stripe || !webhookSecret) {
        res.status(503).json({ error: 'Stripe webhook is not configured.' });
        return;
      }

      if (isRateLimited('stripe-webhook', req.ip ?? 'unknown', 120, 60_000)) {
        res.status(429).json({ error: 'Too many webhook requests.' });
        return;
      }

      const sig = req.headers['stripe-signature'];
      if (typeof sig !== 'string' || !sig.trim()) {
        res.status(401).json({ error: 'Missing Stripe webhook signature.' });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
      let event: Stripe.Event;
      try {
        event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
      } catch {
        res.status(401).json({ error: 'Invalid Stripe webhook signature.' });
        return;
      }

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const tracked = trackedSessions.get(session.id);
        if (tracked && session.payment_status === 'paid') {
          tracked.status = 'success';
          tracked.verifiedAt = new Date().toISOString();
          if (typeof session.customer === 'string') {
            tracked.customerId = session.customer;
          }
          if (typeof session.subscription === 'string') {
            tracked.subscriptionId = session.subscription;
            tracked.subscriptionStatus = 'active';
          }
        }
      } else if (
        event.type === 'customer.subscription.updated' ||
        event.type === 'customer.subscription.deleted'
      ) {
        const sub = event.data.object as Stripe.Subscription;
        const mapped = mapStripeSubscription(sub);
        for (const tracked of trackedSessions.values()) {
          if (tracked.subscriptionId === sub.id) {
            tracked.subscriptionStatus = mapped.subscriptionStatus;
            tracked.currentPeriodEnd = mapped.currentPeriodEnd;
          }
        }
      } else if (event.type === 'invoice.payment_failed') {
        const invoice = event.data.object as Stripe.Invoice & {
          subscription?: string | Stripe.Subscription | null;
        };
        const subId =
          typeof invoice.subscription === 'string'
            ? invoice.subscription
            : invoice.subscription?.id;
        if (subId) {
          for (const tracked of trackedSessions.values()) {
            if (tracked.subscriptionId === subId) {
              tracked.subscriptionStatus = 'past_due';
            }
          }
        }
      } else if (event.type === 'charge.refunded') {
        const charge = event.data.object as Stripe.Charge;
        const email = (charge.billing_details?.email || '').trim().toLowerCase();
        if (email) {
          for (const tracked of trackedSessions.values()) {
            if (tracked.email === email && tracked.amountSubunit === charge.amount) {
              tracked.status = 'reversed';
            }
          }
        }
      }

      res.status(200).json({ received: true });
    }
  );

  const jsonParser = express.json({ limit: '16kb' });

  app.get('/api/stripe/status', (_req: Request, res: Response) => {
    const secretKey = getStripeSecretKey();
    res.json({
      configured: Boolean(secretKey),
      mode: getStripeMode(secretKey),
      webhookConfigured: Boolean(getStripeWebhookSecret()),
      currency: 'USD' as const,
    });
  });

  app.post('/api/stripe/checkout', jsonParser, async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        error:
          'Stripe is not configured on the server yet. Add STRIPE_SECRET_KEY in Settings -> Secrets to enable USD donations.',
      });
      return;
    }

    if (isRateLimited('stripe-checkout', req.ip ?? 'unknown', 15, 60_000)) {
      res.status(429).json({
        error: 'Too many checkout attempts. Please wait a minute and try again.',
      });
      return;
    }

    const rawBody = req.body;
    const body =
      typeof rawBody === 'object' && rawBody !== null && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : {};

    const email = sanitizeLabel(body.email, 120).toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Please enter a valid parent email address for your receipt.' });
      return;
    }

    const frequency = parseFrequency(body.frequency);
    const resolved = resolveUsdSelection(body, frequency);
    if ('error' in resolved) {
      res.status(400).json({ error: resolved.error });
      return;
    }

    const allowDuplicate = body.allowDuplicate === true;
    if (!allowDuplicate) {
      const duplicate = findRecentDuplicate({
        email,
        frequency,
        tierId: resolved.tierId,
        amountSubunit: resolved.amountSubunit,
      });
      if (duplicate) {
        const message =
          duplicate.status === 'success'
            ? `A matching ${frequency === 'monthly' ? 'Monthly Supporter plan' : 'Support Lumo gift'} was just completed for this email. Confirm below if you meant to start another.`
            : 'A Stripe checkout for this exact amount is already in progress. Finish it or wait a moment before starting another.';
        res.status(409).json({
          code: 'DUPLICATE_RECENT_PAYMENT',
          duplicateStatus: duplicate.status,
          error: message,
        });
        return;
      }
    }

    const supporterName = sanitizeLabel(body.supporterName, 40, 'Lumo Parent');
    const studentName = sanitizeLabel(body.studentName, 28, 'Friend');
    const verifyToken = crypto.randomBytes(24).toString('hex');
    const origin = resolveSafeAppOrigin(req);

    const productName =
      frequency === 'monthly'
        ? `Lumo Monthly Supporter · ${resolved.tierName}`
        : `Lumo Kids Learning · ${resolved.tierName}`;
    const productDescription =
      frequency === 'monthly'
        ? 'Monthly voluntary support helping keep Lumo Grades 3–5 learning 100% free forever. Cancel anytime.'
        : 'Voluntary one-time gift helping keep Lumo Grades 3–5 learning 100% free forever.';

    const metadata = {
      app: 'Lumo Kids Learning Quest',
      purpose: 'voluntary_parent_support',
      frequency,
      tierId: resolved.tierId,
      tierName: resolved.tierName,
      supporterName,
      studentName,
    };

    try {
      const priceData: Stripe.Checkout.SessionCreateParams.LineItem.PriceData = {
        currency: 'usd',
        unit_amount: resolved.amountSubunit,
        product_data: {
          name: productName,
          description: productDescription,
        },
        ...(frequency === 'monthly' ? { recurring: { interval: 'month' } } : {}),
      };

      const session = await stripe.checkout.sessions.create({
        mode: frequency === 'monthly' ? 'subscription' : 'payment',
        customer_email: email,
        line_items: [{ price_data: priceData, quantity: 1 }],
        success_url: `${origin}/?stripe_session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/?stripe_canceled=1`,
        metadata,
        ...(frequency === 'monthly' ? { subscription_data: { metadata } } : {}),
      });

      if (!session.id || !isAllowedStripeHostedUrl(session.url)) {
        res.status(502).json({
          error: 'Stripe did not return a valid hosted checkout URL. Please try again.',
        });
        return;
      }

      trackSession({
        sessionId: session.id,
        verifyToken,
        frequency,
        amountSubunit: resolved.amountSubunit,
        currency: 'USD',
        tierId: resolved.tierId,
        tierName: resolved.tierName,
        email,
        supporterName,
        status: 'pending',
        createdAt: Date.now(),
      });

      res.status(200).json({
        sessionId: session.id,
        reference: session.id,
        checkoutUrl: session.url,
        verifyToken,
        provider: 'stripe',
        frequency,
        amountSubunit: resolved.amountSubunit,
        currency: 'USD',
        tierId: resolved.tierId,
        tierName: resolved.tierName,
      });
    } catch {
      res.status(502).json({
        error: 'Could not start Stripe Checkout right now. Please check your Stripe key and try again.',
      });
    }
  });

  app.get('/api/stripe/verify/:sessionId', async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        error: 'Stripe is not configured on the server yet.',
      });
      return;
    }

    if (isRateLimited('stripe-verify', req.ip ?? 'unknown', 30, 60_000)) {
      res.status(429).json({
        verified: false,
        error: 'Too many verification checks. Please wait a moment and retry.',
      });
      return;
    }

    const sessionId = typeof req.params.sessionId === 'string' ? req.params.sessionId.trim() : '';
    if (!SESSION_ID_PATTERN.test(sessionId)) {
      res.status(400).json({ verified: false, error: 'Invalid Stripe session reference.' });
      return;
    }

    const tracked = trackedSessions.get(sessionId);
    const providedToken = (req.header('x-lumo-verify-token') ?? '').trim();

    if (!tracked || !timingSafeHexEquals(providedToken, tracked.verifyToken)) {
      res.status(403).json({
        verified: false,
        requireRestore: true,
        error:
          'Enter both your Stripe session reference and checkout email in Receipts to verify on this device.',
      });
      return;
    }

    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['subscription'],
      });

      if (session.id !== sessionId) {
        res.status(400).json({ verified: false, error: 'Stripe session mismatch.' });
        return;
      }

      if (session.payment_status !== 'paid') {
        res.status(402).json({
          verified: false,
          status: session.payment_status || session.status || 'unpaid',
          error:
            'Stripe payment is not completed yet. Finish checkout in the Stripe tab, then click Verify again.',
        });
        return;
      }

      const amountSubunit =
        typeof session.amount_total === 'number' && Number.isSafeInteger(session.amount_total)
          ? session.amount_total
          : 0;
      const currency = (session.currency || '').toUpperCase();
      if (currency !== 'USD' || amountSubunit !== tracked.amountSubunit) {
        res.status(409).json({
          verified: false,
          error: 'Stripe transaction amount or currency mismatch.',
        });
        return;
      }

      const paidAt = new Date((session.created || Math.floor(Date.now() / 1000)) * 1000).toISOString();
      const customerId =
        typeof session.customer === 'string'
          ? session.customer
          : session.customer && 'id' in session.customer
            ? session.customer.id
            : undefined;

      let subscriptionId: string | undefined;
      let subscriptionStatus: SubscriptionStatus | undefined;
      let currentPeriodEnd: string | null = null;

      if (session.mode === 'subscription') {
        if (session.subscription && typeof session.subscription !== 'string') {
          const mapped = mapStripeSubscription(session.subscription);
          subscriptionId = mapped.subscriptionId;
          subscriptionStatus = mapped.subscriptionStatus;
          currentPeriodEnd = mapped.currentPeriodEnd;
        } else if (typeof session.subscription === 'string') {
          subscriptionId = session.subscription;
          subscriptionStatus = 'active';
        }
      }

      tracked.status = 'success';
      tracked.verifiedAt = paidAt;
      tracked.customerId = customerId;
      tracked.subscriptionId = subscriptionId;
      tracked.subscriptionStatus = subscriptionStatus;
      tracked.currentPeriodEnd = currentPeriodEnd;

      res.status(200).json({
        verified: true,
        provider: 'stripe',
        frequency: tracked.frequency,
        status: 'success' as TransactionStatus,
        reference: sessionId,
        purpose: 'voluntary_support',
        amountSubunit,
        currency: 'USD',
        tierId: tracked.tierId,
        tierName: tracked.tierName,
        paidAt,
        expiresAt: null,
        channel: 'stripe',
        supporterName: tracked.supporterName,
        subscriptionId,
        subscriptionStatus,
        currentPeriodEnd,
        entitlement: null,
      });
    } catch {
      res.status(502).json({
        verified: false,
        error: 'Could not verify payment with Stripe right now. Please retry.',
      });
    }
  });

  app.post('/api/stripe/restore', jsonParser, async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        error: 'Stripe is not configured on the server yet.',
      });
      return;
    }

    if (isRateLimited('stripe-restore', req.ip ?? 'unknown', 10, 60_000)) {
      res.status(429).json({
        restored: false,
        error: 'Too many restore attempts. Please wait a minute and try again.',
      });
      return;
    }

    const rawBody = req.body;
    const body =
      typeof rawBody === 'object' && rawBody !== null && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : {};

    const reference = sanitizeLabel(body.reference, 140);
    if (!SESSION_ID_PATTERN.test(reference)) {
      res.status(400).json({
        restored: false,
        error: 'Enter a valid Stripe checkout session ID (starts with cs_...).',
      });
      return;
    }

    if (isRateLimited(`stripe-restore-ref:${reference}`, req.ip ?? 'unknown', 4, 30_000)) {
      res.status(429).json({
        restored: false,
        error: 'Please wait a few seconds before checking that reference again.',
      });
      return;
    }

    const email = sanitizeLabel(body.email, 120).toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({
        restored: false,
        error: 'Enter the parent email address used when completing that Stripe payment.',
      });
      return;
    }

    const genericDenied = {
      restored: false,
      verified: false,
      error: 'We could not verify that Stripe reference and email combination.',
    };

    try {
      const session = await stripe.checkout.sessions.retrieve(reference, {
        expand: ['subscription'],
      });

      if (session.id !== reference || !isLumoOwnedStripeSession(session)) {
        res.status(403).json(genericDenied);
        return;
      }

      const customerEmail = (
        session.customer_details?.email ||
        session.customer_email ||
        ''
      )
        .trim()
        .toLowerCase();
      if (!customerEmail || !timingSafeEmailEquals(customerEmail, email)) {
        res.status(403).json(genericDenied);
        return;
      }

      if (session.payment_status !== 'paid') {
        res.status(402).json({
          restored: false,
          verified: false,
          status: session.payment_status || 'unpaid',
          error: 'This Stripe checkout has not completed payment.',
        });
        return;
      }

      const amountSubunit =
        typeof session.amount_total === 'number' && Number.isSafeInteger(session.amount_total)
          ? session.amount_total
          : 0;
      const currency = (session.currency || '').toUpperCase();
      if (currency !== 'USD' || amountSubunit <= 0) {
        res.status(400).json({
          restored: false,
          error: 'Verified Stripe session returned an unexpected currency or amount.',
        });
        return;
      }

      const meta = session.metadata ?? {};
      const frequency: SupportFrequency =
        session.mode === 'subscription' || meta.frequency === 'monthly' ? 'monthly' : 'one_time';
      const tierId = parseTierId(meta.tierId);
      const tierName = sanitizeLabel(meta.tierName, 40, 'Lumo Supporter');
      const supporterName = sanitizeLabel(meta.supporterName, 40, 'Lumo Parent');
      const paidAt = new Date((session.created || Math.floor(Date.now() / 1000)) * 1000).toISOString();

      let subscriptionId: string | undefined;
      let subscriptionStatus: SubscriptionStatus | undefined;
      let currentPeriodEnd: string | null = null;

      if (frequency === 'monthly') {
        if (session.subscription && typeof session.subscription !== 'string') {
          const mapped = mapStripeSubscription(session.subscription);
          subscriptionId = mapped.subscriptionId;
          subscriptionStatus = mapped.subscriptionStatus;
          currentPeriodEnd = mapped.currentPeriodEnd;
        } else if (typeof session.subscription === 'string') {
          subscriptionId = session.subscription;
          subscriptionStatus = 'active';
        }
      }

      res.status(200).json({
        restored: true,
        verified: true,
        provider: 'stripe',
        frequency,
        status: 'success' as TransactionStatus,
        reference,
        purpose: 'voluntary_support',
        amountSubunit,
        currency: 'USD',
        tierId,
        tierName,
        paidAt,
        expiresAt: null,
        channel: 'stripe',
        supporterName,
        subscriptionId,
        subscriptionStatus,
        currentPeriodEnd,
        entitlement: null,
      });
    } catch {
      res.status(403).json(genericDenied);
    }
  });

  app.post('/api/stripe/portal', jsonParser, async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        error: 'Stripe is not configured on the server yet.',
      });
      return;
    }

    if (isRateLimited('stripe-portal', req.ip ?? 'unknown', 10, 60_000)) {
      res.status(429).json({
        error: 'Too many billing portal requests. Please wait a minute and try again.',
      });
      return;
    }

    const rawBody = req.body;
    const body =
      typeof rawBody === 'object' && rawBody !== null && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : {};

    const reference = sanitizeLabel(body.reference, 140);
    const subscriptionIdInput = sanitizeLabel(body.subscriptionId, 100);
    const email = sanitizeLabel(body.email, 120).toLowerCase();

    if (!SESSION_ID_PATTERN.test(reference)) {
      res.status(400).json({ error: 'Invalid Stripe receipt reference.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Enter the parent email used for this monthly plan.' });
      return;
    }

    const resolved = await resolveStripeCustomerAndSubscription({
      stripe,
      reference,
      subscriptionIdInput,
      email,
    });
    if ('error' in resolved) {
      res.status(resolved.status).json({ error: resolved.error });
      return;
    }

    if (!resolved.customerId) {
      res.status(400).json({
        error: 'No Stripe customer billing profile was found for this receipt.',
      });
      return;
    }

    try {
      const origin = resolveSafeAppOrigin(req);
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: resolved.customerId,
        return_url: `${origin}/`,
      });

      if (!isAllowedStripeHostedUrl(portalSession.url)) {
        res.status(502).json({ error: 'Stripe returned an invalid billing portal URL.' });
        return;
      }

      const subInfo = resolved.subscription ? mapStripeSubscription(resolved.subscription) : null;
      res.status(200).json({
        portalUrl: portalSession.url,
        subscriptionId: subInfo?.subscriptionId,
        subscriptionStatus: subInfo?.subscriptionStatus,
        currentPeriodEnd: subInfo?.currentPeriodEnd ?? null,
      });
    } catch {
      res.status(400).json({
        error:
          'Stripe Billing Portal is not enabled in your Stripe Dashboard yet. You can still use Cancel Monthly Plan below.',
      });
    }
  });

  app.post('/api/stripe/subscription/cancel', jsonParser, async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        error: 'Stripe is not configured on the server yet.',
      });
      return;
    }

    if (isRateLimited('stripe-cancel', req.ip ?? 'unknown', 8, 60_000)) {
      res.status(429).json({
        error: 'Too many cancellation requests. Please wait a minute and try again.',
      });
      return;
    }

    const rawBody = req.body;
    const body =
      typeof rawBody === 'object' && rawBody !== null && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : {};

    const reference = sanitizeLabel(body.reference, 140);
    const subscriptionIdInput = sanitizeLabel(body.subscriptionId, 100);
    const email = sanitizeLabel(body.email, 120).toLowerCase();

    if (!SESSION_ID_PATTERN.test(reference)) {
      res.status(400).json({ error: 'Invalid Stripe receipt reference.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Enter the parent email used for this monthly plan.' });
      return;
    }

    const resolved = await resolveStripeCustomerAndSubscription({
      stripe,
      reference,
      subscriptionIdInput,
      email,
    });
    if ('error' in resolved) {
      res.status(resolved.status).json({ error: resolved.error });
      return;
    }

    if (!resolved.subscription) {
      res.status(404).json({
        error: 'No active monthly Stripe subscription was found for this receipt.',
      });
      return;
    }

    try {
      const updated =
        resolved.subscription.status === 'canceled'
          ? resolved.subscription
          : await stripe.subscriptions.update(resolved.subscription.id, {
              cancel_at_period_end: true,
            });
      const mapped = mapStripeSubscription(updated);

      const tracked = trackedSessions.get(reference);
      if (tracked) {
        tracked.subscriptionId = mapped.subscriptionId;
        tracked.subscriptionStatus = mapped.subscriptionStatus;
        tracked.currentPeriodEnd = mapped.currentPeriodEnd;
      }

      res.status(200).json({
        canceled: true,
        reference,
        subscriptionId: mapped.subscriptionId,
        subscriptionStatus: mapped.subscriptionStatus,
        currentPeriodEnd: mapped.currentPeriodEnd,
      });
    } catch {
      res.status(502).json({
        error: 'Could not update your Stripe subscription right now. Please try again.',
      });
    }
  });
}
