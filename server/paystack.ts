import crypto from 'crypto';
import express from 'express';
import type { Express, Request, Response } from 'express';
import {
  ONE_TIME_GIFT_TIER,
  PARENT_PASS_PLANS,
  SUPPORT_CURRENCIES,
  SUPPORT_TIERS,
  getOneTimeCustomBounds,
} from '../src/data/supportTiers.ts';
import type { SupportCurrency, SupportTierId } from '../src/data/supportTiers.ts';
import type {
  ParentPassEntitlement,
  ParentPassPlanId,
  ReceiptPurpose,
  SubscriptionStatus,
  SupportFrequency,
  TransactionStatus,
} from '../src/types/lumo.ts';

const PAYSTACK_API_BASE = 'https://api.paystack.co';
const PAYSTACK_FETCH_TIMEOUT_MS = 15_000;
const MAX_TRACKED_TXNS = 500;
const MAX_CACHED_PLANS = 100;
const MAX_RATE_BUCKETS = 1_000;
const DUPLICATE_SUCCESS_WINDOW_MS = 10 * 60_000;
const DUPLICATE_PENDING_WINDOW_MS = 90_000;
const REFERENCE_PATTERN = /^[a-zA-Z0-9_-]{6,80}$/;
const SUB_CODE_PATTERN = /^SUB_[a-zA-Z0-9_-]{4,80}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const rateBuckets = new Map<string, number[]>();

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

function parseTierId(raw: unknown): SupportTierId {
  if (raw === 'one_time_gift' || raw === 'helper' || raw === 'champion' || raw === 'patron') {
    return raw;
  }
  return 'custom';
}

function parsePassPlanId(raw: unknown): ParentPassPlanId | null {
  if (raw === 'term_90d' || raw === 'family_lifetime') return raw;
  return null;
}

function parseFrequency(raw: unknown): SupportFrequency {
  return raw === 'monthly' ? 'monthly' : 'one_time';
}

interface TrackedTransaction {
  reference: string;
  verifyToken: string;
  frequency: SupportFrequency;
  purpose: ReceiptPurpose;
  planId?: ParentPassPlanId;
  paystackPlanCode?: string;
  subscriptionId?: string;
  subscriptionStatus?: SubscriptionStatus;
  currentPeriodEnd?: string | null;
  amountSubunit: number;
  currency: SupportCurrency;
  tierId: SupportTierId | ParentPassPlanId;
  tierName: string;
  email: string;
  supporterName: string;
  status: 'pending' | TransactionStatus;
  createdAt: number;
  verifiedAt?: string;
  refundRequestedAt?: string;
  channel?: string;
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

const trackedTransactions = new Map<string, TrackedTransaction>();
const cachedMonthlyPlanCodes = new Map<string, string>();

function getPaystackSecretKey(): string | null {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key || key === 'MY_PAYSTACK_SECRET_KEY') return null;
  return key;
}

function getPaystackMode(secretKey: string | null): 'test' | 'live' | 'unconfigured' {
  if (!secretKey) return 'unconfigured';
  if (secretKey.startsWith('sk_live_')) return 'live';
  return 'test';
}

function sanitizeLabel(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function parseCurrency(raw: unknown): SupportCurrency | null {
  if (raw === 'NGN' || raw === 'USD') return raw;
  return null;
}

function trackTransaction(txn: TrackedTransaction): void {
  if (trackedTransactions.has(txn.reference)) {
    trackedTransactions.delete(txn.reference);
  }
  trackedTransactions.set(txn.reference, txn);
  while (trackedTransactions.size > MAX_TRACKED_TXNS) {
    const oldest = trackedTransactions.keys().next().value;
    if (oldest === undefined) break;
    trackedTransactions.delete(oldest);
  }
}

function isLumoOwnedTransaction(ref: string, metadata: Record<string, unknown>): boolean {
  if (ref.startsWith('lumo_pass_') && metadata.purpose === 'parent_pass') {
    return true;
  }
  if (
    ref.startsWith('lumo_sup_') &&
    (metadata.purpose === 'voluntary_parent_support' || metadata.purpose === 'voluntary_support')
  ) {
    return true;
  }
  return false;
}

function isValidPassPlanAmount(
  planId: ParentPassPlanId | null | undefined,
  currency: SupportCurrency | null,
  amountSubunit: number
): planId is ParentPassPlanId {
  if (!planId || !currency) return false;
  const spec = PARENT_PASS_PLANS.find((p) => p.id === planId);
  if (!spec) return false;
  return Number.isSafeInteger(amountSubunit) && amountSubunit >= spec.amounts[currency];
}

function addDaysIso(baseIso: string, days: number): string {
  const baseMs = Date.parse(baseIso);
  const start = Number.isNaN(baseMs) ? Date.now() : baseMs;
  return new Date(start + days * 86_400_000).toISOString();
}

function buildPassEntitlement(params: {
  planId: ParentPassPlanId;
  planName: string;
  reference: string;
  paidAt: string;
  currency: SupportCurrency;
  amountSubunit: number;
  status: TransactionStatus;
}): ParentPassEntitlement {
  const planSpec = PARENT_PASS_PLANS.find((p) => p.id === params.planId);
  const durationDays = planSpec?.durationDays ?? 90;
  return {
    planId: params.planId,
    planName: params.planName,
    reference: params.reference,
    status: params.status,
    activatedAt: params.paidAt,
    expiresAt: durationDays === null ? null : addDaysIso(params.paidAt, durationDays),
    currency: params.currency,
    amountSubunit: params.amountSubunit,
  };
}

function resolveCheckoutSelection(
  purpose: ReceiptPurpose,
  body: Record<string, unknown>,
  currency: SupportCurrency,
  frequency: SupportFrequency
):
  | {
      purpose: ReceiptPurpose;
      planId?: ParentPassPlanId;
      tierId: SupportTierId | ParentPassPlanId;
      tierName: string;
      amountSubunit: number;
    }
  | { error: string } {
  if (purpose === 'parent_pass') {
    const planId = parsePassPlanId(body.planId);
    const plan = PARENT_PASS_PLANS.find((p) => p.id === planId);
    if (!plan || !planId) {
      return { error: 'Please select a valid Parent Pass plan.' };
    }
    return {
      purpose: 'parent_pass',
      planId,
      tierId: planId,
      tierName: plan.name,
      amountSubunit: plan.amounts[currency],
    };
  }

  const cfg = SUPPORT_CURRENCIES[currency];
  const tierIdRaw = body.tierId;

  if (frequency === 'monthly') {
    const tier = SUPPORT_TIERS.find((t) => t.id === tierIdRaw);
    if (!tier) {
      return { error: 'Please select one of the Monthly Supporter tiers.' };
    }
    return {
      purpose: 'voluntary_support',
      tierId: tier.id,
      tierName: tier.name,
      amountSubunit: tier.amounts[currency],
    };
  }

  const bounds = getOneTimeCustomBounds(currency);

  if (tierIdRaw === 'custom') {
    const customAmountMajorRaw = body.customAmountMajor;
    const parsedMajor =
      typeof customAmountMajorRaw === 'number'
        ? customAmountMajorRaw
        : typeof customAmountMajorRaw === 'string' && customAmountMajorRaw.trim() !== ''
          ? Number(customAmountMajorRaw)
          : NaN;

    if (!Number.isFinite(parsedMajor)) {
      return { error: 'Please enter a valid support amount.' };
    }
    if (Math.abs(parsedMajor * 100 - Math.round(parsedMajor * 100)) > 1e-6) {
      return { error: 'Custom amount can have at most two decimal places.' };
    }
    if (parsedMajor < bounds.minMajor || parsedMajor > bounds.maxMajor) {
      return {
        error: `Custom one-time amount must be between ${cfg.symbol}${bounds.minMajor.toLocaleString()} and ${cfg.symbol}${bounds.maxMajor.toLocaleString()}.`,
      };
    }

    const amountSubunit = Math.round(parsedMajor * 100);
    if (amountSubunit < bounds.minMajor * 100 || amountSubunit > bounds.maxMajor * 100) {
      return {
        error: `Custom one-time amount must be between ${cfg.symbol}${bounds.minMajor.toLocaleString()} and ${cfg.symbol}${bounds.maxMajor.toLocaleString()}.`,
      };
    }
    return {
      purpose: 'voluntary_support',
      tierId: 'custom',
      tierName: 'Custom Support',
      amountSubunit,
    };
  }

  if (tierIdRaw !== ONE_TIME_GIFT_TIER.id) {
    return { error: 'Please select the One-Time Gift or enter a custom one-time amount.' };
  }

  return {
    purpose: 'voluntary_support',
    tierId: ONE_TIME_GIFT_TIER.id,
    tierName: ONE_TIME_GIFT_TIER.name,
    amountSubunit: ONE_TIME_GIFT_TIER.amounts[currency],
  };
}

function findRecentDuplicate(params: {
  email: string;
  frequency: SupportFrequency;
  purpose: ReceiptPurpose;
  tierId: SupportTierId | ParentPassPlanId;
  currency: SupportCurrency;
  amountSubunit: number;
}): TrackedTransaction | null {
  const now = Date.now();
  const entries = Array.from(trackedTransactions.values()).reverse();
  for (const txn of entries) {
    if (txn.email !== params.email) continue;
    if (txn.frequency !== params.frequency) continue;
    if (txn.purpose !== params.purpose) continue;
    if (txn.tierId !== params.tierId) continue;
    if (txn.currency !== params.currency) continue;
    if (txn.amountSubunit !== params.amountSubunit) continue;

    if (txn.status === 'success' && now - txn.createdAt < DUPLICATE_SUCCESS_WINDOW_MS) {
      return txn;
    }
    if (txn.status === 'pending' && now - txn.createdAt < DUPLICATE_PENDING_WINDOW_MS) {
      return txn;
    }
  }
  return null;
}

function mapPaystackSubStatus(rawStatus: string | undefined): SubscriptionStatus {
  const s = (rawStatus || '').toLowerCase();
  if (s === 'cancelled' || s === 'canceled' || s === 'completed') return 'canceled';
  if (s === 'non-renewing') return 'cancel_at_period_end';
  if (s === 'attention') return 'past_due';
  return 'active';
}

function isAllowedPaystackUrl(rawUrl: string | null | undefined): rawUrl is string {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'paystack.com' || parsed.hostname.endsWith('.paystack.com'))
    );
  } catch {
    return false;
  }
}

async function ensureMonthlyPaystackPlan(params: {
  secretKey: string;
  amountSubunit: number;
  currency: SupportCurrency;
  tierName: string;
}): Promise<{ ok: true; planCode: string } | { ok: false; message: string }> {
  const cacheKey = `${params.currency}:${params.amountSubunit}`;
  const cached = cachedMonthlyPlanCodes.get(cacheKey);
  if (cached) {
    cachedMonthlyPlanCodes.delete(cacheKey);
    cachedMonthlyPlanCodes.set(cacheKey, cached);
    return { ok: true, planCode: cached };
  }

  const planRes = await fetch(`${PAYSTACK_API_BASE}/plan`, {
    method: 'POST',
    signal: AbortSignal.timeout(PAYSTACK_FETCH_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${params.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: `Lumo Monthly · ${params.tierName} (${params.currency} ${Math.round(params.amountSubunit / 100)})`,
      interval: 'monthly',
      amount: params.amountSubunit,
      currency: params.currency,
      description: 'Monthly voluntary support for Lumo Kids Learning Quest.',
    }),
  });

  const payload = (await planRes.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: { plan_code?: string };
  } | null;

  const planCode = payload?.data?.plan_code;
  if (!planRes.ok || !payload?.status || typeof planCode !== 'string' || !planCode.trim()) {
    return {
      ok: false,
      message: payload?.message || 'Unable to create Paystack monthly plan right now.',
    };
  }

  cachedMonthlyPlanCodes.set(cacheKey, planCode);
  while (cachedMonthlyPlanCodes.size > MAX_CACHED_PLANS) {
    const oldest = cachedMonthlyPlanCodes.keys().next().value;
    if (oldest === undefined) break;
    cachedMonthlyPlanCodes.delete(oldest);
  }

  return { ok: true, planCode };
}

interface PaystackSubscriptionSummary {
  subscriptionCode: string;
  emailToken?: string;
  subscriptionStatus: SubscriptionStatus;
  currentPeriodEnd: string | null;
  customerEmail?: string;
}

async function fetchPaystackSubscriptionByCode(
  secretKey: string,
  subCode: string
): Promise<PaystackSubscriptionSummary | null> {
  try {
    const res = await fetch(`${PAYSTACK_API_BASE}/subscription/${encodeURIComponent(subCode)}`, {
      method: 'GET',
      signal: AbortSignal.timeout(PAYSTACK_FETCH_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const payload = (await res.json().catch(() => null)) as {
      status?: boolean;
      data?: {
        subscription_code?: string;
        email_token?: string;
        status?: string;
        next_payment_date?: string | null;
        customer?: { email?: string };
      };
    } | null;
    if (!res.ok || !payload?.status || !payload.data?.subscription_code) return null;
    return {
      subscriptionCode: payload.data.subscription_code,
      emailToken: payload.data.email_token,
      subscriptionStatus: mapPaystackSubStatus(payload.data.status),
      currentPeriodEnd:
        typeof payload.data.next_payment_date === 'string'
          ? payload.data.next_payment_date
          : null,
      customerEmail: payload.data.customer?.email?.trim().toLowerCase(),
    };
  } catch {
    return null;
  }
}

async function findPaystackSubscriptionForCustomer(
  secretKey: string,
  customerId: number | undefined,
  planId: number | undefined,
  planCode?: string
): Promise<PaystackSubscriptionSummary | null> {
  if (!customerId && !planId) return null;
  try {
    const qs = new URLSearchParams();
    if (customerId) qs.set('customer', String(customerId));
    if (planId) qs.set('plan', String(planId));
    qs.set('perPage', '5');
    const res = await fetch(`${PAYSTACK_API_BASE}/subscription?${qs.toString()}`, {
      method: 'GET',
      signal: AbortSignal.timeout(PAYSTACK_FETCH_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const payload = (await res.json().catch(() => null)) as {
      status?: boolean;
      data?: Array<{
        subscription_code?: string;
        email_token?: string;
        status?: string;
        next_payment_date?: string | null;
        plan?: { plan_code?: string };
        customer?: { email?: string };
      }>;
    } | null;
    if (!res.ok || !payload?.status || !Array.isArray(payload.data) || payload.data.length === 0) {
      return null;
    }
    const matched =
      (planCode
        ? payload.data.find((item) => item.plan?.plan_code === planCode)
        : undefined) ?? payload.data[0];
    if (!matched?.subscription_code) return null;
    return {
      subscriptionCode: matched.subscription_code,
      emailToken: matched.email_token,
      subscriptionStatus: mapPaystackSubStatus(matched.status),
      currentPeriodEnd:
        typeof matched.next_payment_date === 'string' ? matched.next_payment_date : null,
      customerEmail: matched.customer?.email?.trim().toLowerCase(),
    };
  } catch {
    return null;
  }
}

function verifyWebhookSignature(rawBody: Buffer, signatureHeader: unknown, secretKey: string): boolean {
  if (typeof signatureHeader !== 'string') return false;
  const sig = signatureHeader.trim().toLowerCase();
  if (!/^[0-9a-f]{128}$/.test(sig)) return false;

  const expectedHex = crypto.createHmac('sha512', secretKey).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (sigBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

interface PaystackVerifyData {
  status?: string;
  reference?: string;
  amount?: number;
  currency?: string;
  paid_at?: string;
  channel?: string;
  plan?: string | null;
  plan_object?: { id?: number; plan_code?: string; interval?: string };
  customer?: { id?: number; email?: string };
  metadata?: Record<string, unknown>;
}

async function fetchPaystackVerify(
  reference: string,
  secretKey: string
): Promise<{
  ok: boolean;
  message?: string;
  data?: PaystackVerifyData;
}> {
  const paystackRes = await fetch(
    `${PAYSTACK_API_BASE}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: 'GET',
      signal: AbortSignal.timeout(PAYSTACK_FETCH_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    }
  );
  const payload = (await paystackRes.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: PaystackVerifyData;
  } | null;

  if (!paystackRes.ok || !payload?.status || !payload.data) {
    return { ok: false, message: payload?.message || 'Unable to verify Paystack transaction.' };
  }
  return { ok: true, data: payload.data };
}

export function registerPaystackRoutes(app: Express): void {
  // Webhook route MUST receive the untouched raw Buffer before express.json() parses /api
  app.post(
    '/api/paystack/webhook',
    express.raw({ type: 'application/json', limit: '64kb' }),
    (req: Request, res: Response) => {
      const secretKey = getPaystackSecretKey();
      if (!secretKey) {
        res.status(503).json({ error: 'Paystack is not configured.' });
        return;
      }

      if (isRateLimited('paystack-webhook', req.ip ?? 'unknown', 120, 60_000)) {
        res.status(429).json({ error: 'Too many webhook requests.' });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
      const signature = req.headers['x-paystack-signature'];
      if (!verifyWebhookSignature(rawBody, signature, secretKey)) {
        res.status(401).json({ error: 'Invalid Paystack webhook signature.' });
        return;
      }

      let payload: { event?: string; data?: Record<string, unknown> };
      try {
        payload = JSON.parse(rawBody.toString('utf8')) as {
          event?: string;
          data?: Record<string, unknown>;
        };
      } catch {
        res.status(400).json({ error: 'Malformed webhook payload.' });
        return;
      }

      const eventName = payload.event ?? '';
      const data = payload.data;

      if (eventName === 'charge.success' && data) {
        const ref = typeof data.reference === 'string' ? data.reference.trim() : '';
        const amount =
          typeof data.amount === 'number' && Number.isSafeInteger(data.amount) ? data.amount : 0;
        const currency = parseCurrency(data.currency);
        const channel = sanitizeLabel(data.channel, 32, 'card');
        const paidAt =
          typeof data.paid_at === 'string' ? data.paid_at : new Date().toISOString();

        if (REFERENCE_PATTERN.test(ref) && amount > 0 && currency) {
          const existing = trackedTransactions.get(ref);
          if (existing) {
            if (existing.amountSubunit === amount && existing.currency === currency) {
              existing.status = 'success';
              existing.verifiedAt = paidAt;
              existing.channel = channel;
            }
          } else {
            const metadata =
              typeof data.metadata === 'object' && data.metadata !== null
                ? (data.metadata as Record<string, unknown>)
                : {};
            if (isLumoOwnedTransaction(ref, metadata)) {
              const customer =
                typeof data.customer === 'object' && data.customer !== null
                  ? (data.customer as Record<string, unknown>)
                  : {};
              const purpose: ReceiptPurpose = ref.startsWith('lumo_pass_')
                ? 'parent_pass'
                : 'voluntary_support';
              const planId = purpose === 'parent_pass' ? parsePassPlanId(metadata.planId) : null;
              if (purpose !== 'parent_pass' || isValidPassPlanAmount(planId, currency, amount)) {
                trackTransaction({
                  reference: ref,
                  verifyToken: crypto.randomBytes(24).toString('hex'),
                  frequency: metadata.frequency === 'monthly' ? 'monthly' : 'one_time',
                  purpose,
                  planId: planId ?? undefined,
                  paystackPlanCode:
                    typeof metadata.planCode === 'string' ? metadata.planCode : undefined,
                  amountSubunit: amount,
                  currency,
                  tierId: planId ?? parseTierId(metadata.tierId),
                  tierName: sanitizeLabel(metadata.tierName, 40, 'Lumo'),
                  email: sanitizeLabel(customer.email, 120, '').toLowerCase(),
                  supporterName: sanitizeLabel(metadata.supporterName, 40, 'Lumo Supporter'),
                  status: 'success',
                  createdAt: Date.now(),
                  verifiedAt: paidAt,
                  channel,
                });
              }
            }
          }
        }
      } else if (
        (eventName === 'subscription.create' ||
          eventName === 'subscription.disable' ||
          eventName === 'subscription.not_renew' ||
          eventName === 'invoice.payment_failed') &&
        data
      ) {
        const subCode =
          typeof data.subscription_code === 'string'
            ? data.subscription_code.trim()
            : typeof (data.subscription as { subscription_code?: string } | undefined)
                  ?.subscription_code === 'string'
              ? (data.subscription as { subscription_code: string }).subscription_code.trim()
              : '';
        const customerEmail = sanitizeLabel(
          (data.customer as { email?: string } | undefined)?.email,
          120,
          ''
        ).toLowerCase();
        const nextDate =
          typeof data.next_payment_date === 'string' ? data.next_payment_date : null;
        for (const txn of trackedTransactions.values()) {
          if (
            (subCode && txn.subscriptionId === subCode) ||
            (eventName === 'subscription.create' &&
              txn.frequency === 'monthly' &&
              customerEmail &&
              txn.email === customerEmail)
          ) {
            if (subCode) txn.subscriptionId = subCode;
            if (eventName === 'subscription.create') {
              txn.subscriptionStatus = 'active';
              if (nextDate) txn.currentPeriodEnd = nextDate;
            } else if (eventName === 'subscription.disable') {
              txn.subscriptionStatus = 'canceled';
            } else if (eventName === 'subscription.not_renew') {
              txn.subscriptionStatus = 'cancel_at_period_end';
            } else if (eventName === 'invoice.payment_failed') {
              txn.subscriptionStatus = 'past_due';
            }
          }
        }
      } else if (
        (eventName === 'refund.pending' ||
          eventName === 'refund.processing' ||
          eventName === 'refund.needs-attention' ||
          eventName === 'refund.processed' ||
          eventName === 'refund.failed') &&
        data
      ) {
        const ref =
          typeof data.transaction_reference === 'string'
            ? data.transaction_reference.trim()
            : typeof data.reference === 'string'
              ? data.reference.trim()
              : '';
        const existing = ref ? trackedTransactions.get(ref) : undefined;
        if (existing) {
          if (eventName === 'refund.processed') {
            existing.status = 'reversed';
          } else if (eventName === 'refund.failed') {
            existing.status = 'success';
          } else {
            existing.status = 'reversal_pending';
          }
        }
      }

      res.status(200).json({ received: true });
    }
  );

  const jsonParser = express.json({ limit: '16kb' });

  app.get('/api/paystack/status', (_req: Request, res: Response) => {
    const secretKey = getPaystackSecretKey();
    const mode = getPaystackMode(secretKey);
    res.json({
      configured: Boolean(secretKey),
      mode,
      currencies: ['NGN'] as SupportCurrency[],
    });
  });

  app.post('/api/paystack/initialize', jsonParser, async (req: Request, res: Response) => {
    const secretKey = getPaystackSecretKey();
    if (!secretKey) {
      res.status(503).json({
        code: 'PAYSTACK_NOT_CONFIGURED',
        error:
          'Paystack is not configured on the server yet. Add PAYSTACK_SECRET_KEY in Settings -> Secrets.',
      });
      return;
    }

    if (isRateLimited('paystack-init', req.ip ?? 'unknown', 15, 60_000)) {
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

    const currency = parseCurrency(body.currency);
    if (currency !== 'NGN') {
      res.status(400).json({
        error: 'Paystack checkout is configured for NGN. Switch to USD to pay with Stripe.',
      });
      return;
    }

    const frequency = parseFrequency(body.frequency);
    const resolved = resolveCheckoutSelection('voluntary_support', body, currency, frequency);
    if ('error' in resolved) {
      res.status(400).json({ error: resolved.error });
      return;
    }

    const allowDuplicate = body.allowDuplicate === true;
    if (!allowDuplicate) {
      const duplicate = findRecentDuplicate({
        email,
        frequency,
        purpose: resolved.purpose,
        tierId: resolved.tierId,
        currency,
        amountSubunit: resolved.amountSubunit,
      });
      if (duplicate) {
        const message =
          duplicate.status === 'success'
            ? `A matching ${frequency === 'monthly' ? 'Monthly Supporter plan' : 'Support Lumo gift'} was just completed for this email. Confirm below if you intended to make another.`
            : 'A checkout for this exact support amount is already in progress. Finish it or wait a moment before starting another.';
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
    const reference = `lumo_sup_${Date.now()}_${crypto.randomBytes(12).toString('hex')}`;
    const verifyToken = crypto.randomBytes(24).toString('hex');
    const metadataPurpose = 'voluntary_parent_support';

    try {
      let paystackPlanCode: string | undefined;
      if (frequency === 'monthly') {
        const planResult = await ensureMonthlyPaystackPlan({
          secretKey,
          amountSubunit: resolved.amountSubunit,
          currency,
          tierName: resolved.tierName,
        });
        if (!planResult.ok) {
          res.status(400).json({ error: planResult.message });
          return;
        }
        paystackPlanCode = planResult.planCode;
      }

      const paystackRes = await fetch(`${PAYSTACK_API_BASE}/transaction/initialize`, {
        method: 'POST',
        signal: AbortSignal.timeout(PAYSTACK_FETCH_TIMEOUT_MS),
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: resolved.amountSubunit,
          currency,
          reference,
          ...(paystackPlanCode ? { plan: paystackPlanCode } : {}),
          metadata: {
            app: 'Lumo Kids Learning Quest',
            purpose: metadataPurpose,
            frequency,
            planCode: paystackPlanCode,
            planId: resolved.planId,
            tierId: resolved.tierId,
            tierName: resolved.tierName,
            supporterName,
            studentName,
          },
        }),
      });

      const payload = (await paystackRes.json().catch(() => null)) as {
        status?: boolean;
        message?: string;
        data?: {
          access_code?: string;
          reference?: string;
        };
      } | null;

      if (!paystackRes.ok || !payload?.status || !payload.data?.access_code) {
        const upstreamMessage = payload?.message || 'Unable to start Paystack checkout.';
        res.status(400).json({ error: upstreamMessage });
        return;
      }

      const confirmedRef =
        typeof payload.data.reference === 'string' && REFERENCE_PATTERN.test(payload.data.reference)
          ? payload.data.reference
          : reference;

      trackTransaction({
        reference: confirmedRef,
        verifyToken,
        frequency,
        purpose: resolved.purpose,
        planId: resolved.planId,
        paystackPlanCode,
        amountSubunit: resolved.amountSubunit,
        currency,
        tierId: resolved.tierId,
        tierName: resolved.tierName,
        email,
        supporterName,
        status: 'pending',
        createdAt: Date.now(),
      });

      res.status(200).json({
        accessCode: payload.data.access_code,
        reference: confirmedRef,
        verifyToken,
        provider: 'paystack',
        frequency,
        purpose: resolved.purpose,
        planId: resolved.planId,
        amountSubunit: resolved.amountSubunit,
        currency,
        tierId: resolved.tierId,
        tierName: resolved.tierName,
      });
    } catch {
      res.status(502).json({
        error: 'Could not reach Paystack right now. Please try again in a moment.',
      });
    }
  });

  app.get('/api/paystack/verify/:reference', async (req: Request, res: Response) => {
    const secretKey = getPaystackSecretKey();
    if (!secretKey) {
      res.status(503).json({
        code: 'PAYSTACK_NOT_CONFIGURED',
        error: 'Paystack is not configured on the server yet.',
      });
      return;
    }

    if (isRateLimited('paystack-verify', req.ip ?? 'unknown', 30, 60_000)) {
      res.status(429).json({
        verified: false,
        error: 'Too many verification checks. Please wait a moment and retry.',
      });
      return;
    }

    const rawRef = typeof req.params.reference === 'string' ? req.params.reference.trim() : '';
    if (!REFERENCE_PATTERN.test(rawRef)) {
      res.status(400).json({ verified: false, error: 'Invalid Paystack transaction reference.' });
      return;
    }

    const tracked = trackedTransactions.get(rawRef);
    const providedTokenHeader = req.header('x-lumo-verify-token') ?? '';
    const providedToken = providedTokenHeader.trim();

    // Active checkout verification requires the per-checkout verifyToken issued by /api/paystack/initialize.
    // Cross-device restores must use POST /api/paystack/restore with reference + checkout email.
    if (!tracked || !timingSafeHexEquals(providedToken, tracked.verifyToken)) {
      res.status(403).json({
        verified: false,
        requireRestore: true,
        error:
          'Enter both your Paystack reference and checkout email in Receipts to verify on this device.',
      });
      return;
    }

    try {
      const verifyResult = await fetchPaystackVerify(rawRef, secretKey);
      if (!verifyResult.ok || !verifyResult.data) {
        res.status(400).json({
          verified: false,
          error: verifyResult.message || 'Unable to verify Paystack transaction.',
        });
        return;
      }

      const data = verifyResult.data;
      if (data.reference !== rawRef) {
        res.status(400).json({
          verified: false,
          error: 'Transaction reference mismatch.',
        });
        return;
      }

      if (data.status === 'reversed' || data.status === 'reversal pending') {
        const normalizedStatus: TransactionStatus =
          data.status === 'reversal pending' ? 'reversal_pending' : 'reversed';
        tracked.status = normalizedStatus;
        res.status(200).json({
          verified: false,
          revoked: true,
          status: normalizedStatus,
          reference: rawRef,
          error:
            normalizedStatus === 'reversal_pending'
              ? 'A refund is currently pending for this reference.'
              : 'This transaction was refunded or reversed on Paystack.',
        });
        return;
      }

      if (data.status !== 'success') {
        res.status(402).json({
          verified: false,
          status: data.status || 'incomplete',
          error: 'Payment has not completed yet.',
        });
        return;
      }

      const currency = parseCurrency(data.currency);
      const amountSubunit =
        typeof data.amount === 'number' && Number.isSafeInteger(data.amount) ? data.amount : 0;
      if (!currency || amountSubunit <= 0) {
        res.status(400).json({
          verified: false,
          error: 'Verified transaction returned an unexpected currency or amount.',
        });
        return;
      }

      if (tracked.amountSubunit !== amountSubunit || tracked.currency !== currency) {
        res.status(409).json({
          verified: false,
          error: 'Transaction amount or currency mismatch.',
        });
        return;
      }

      const purpose = tracked.purpose;
      const planId = purpose === 'parent_pass' ? tracked.planId : undefined;
      const paidAt = typeof data.paid_at === 'string' ? data.paid_at : new Date().toISOString();
      const channel = sanitizeLabel(data.channel, 32, 'card');

      const entitlement =
        purpose === 'parent_pass' && planId
          ? buildPassEntitlement({
              planId,
              planName: tracked.tierName,
              reference: rawRef,
              paidAt,
              currency,
              amountSubunit,
              status: 'success',
            })
          : null;

      const subSummary =
        tracked.frequency === 'monthly'
          ? await findPaystackSubscriptionForCustomer(
              secretKey,
              data.customer?.id,
              data.plan_object?.id,
              tracked.paystackPlanCode ?? data.plan_object?.plan_code ?? (typeof data.plan === 'string' ? data.plan : undefined)
            )
          : null;

      tracked.status = 'success';
      tracked.verifiedAt = paidAt;
      tracked.channel = channel;
      if (subSummary) {
        tracked.subscriptionId = subSummary.subscriptionCode;
        tracked.subscriptionStatus = subSummary.subscriptionStatus;
        tracked.currentPeriodEnd = subSummary.currentPeriodEnd;
      } else if (tracked.frequency === 'monthly') {
        tracked.subscriptionStatus = tracked.subscriptionStatus ?? 'active';
      }

      res.status(200).json({
        verified: true,
        provider: 'paystack',
        frequency: tracked.frequency,
        status: 'success' as TransactionStatus,
        reference: rawRef,
        purpose,
        planId,
        amountSubunit,
        currency,
        tierId: tracked.tierId,
        tierName: tracked.tierName,
        paidAt,
        expiresAt: entitlement ? entitlement.expiresAt : null,
        channel,
        supporterName: tracked.supporterName,
        subscriptionId: tracked.subscriptionId,
        subscriptionStatus: tracked.subscriptionStatus,
        currentPeriodEnd: tracked.currentPeriodEnd ?? null,
        entitlement,
      });
    } catch {
      res.status(502).json({
        verified: false,
        error: 'Could not verify payment with Paystack right now. Please retry.',
      });
    }
  });

  app.post('/api/paystack/restore', jsonParser, async (req: Request, res: Response) => {
    const secretKey = getPaystackSecretKey();
    if (!secretKey) {
      res.status(503).json({
        code: 'PAYSTACK_NOT_CONFIGURED',
        error: 'Paystack is not configured on the server yet.',
      });
      return;
    }

    if (isRateLimited('paystack-restore', req.ip ?? 'unknown', 10, 60_000)) {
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

    const reference = sanitizeLabel(body.reference, 80);
    if (!REFERENCE_PATTERN.test(reference)) {
      res.status(400).json({
        restored: false,
        error: 'Enter a valid Paystack reference code (for example, lumo_sup_...).',
      });
      return;
    }

    if (isRateLimited(`paystack-restore-ref:${reference}`, req.ip ?? 'unknown', 4, 30_000)) {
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
        error: 'Enter the parent email address used when completing that Paystack payment.',
      });
      return;
    }

    try {
      const genericRestoreDenied = {
        restored: false,
        verified: false,
        error: 'We could not verify that Paystack reference and email combination.',
      };

      const verifyResult = await fetchPaystackVerify(reference, secretKey);
      if (!verifyResult.ok || !verifyResult.data) {
        res.status(403).json(genericRestoreDenied);
        return;
      }

      const data = verifyResult.data;
      if (data.reference !== reference) {
        res.status(403).json(genericRestoreDenied);
        return;
      }

      const tracked = trackedTransactions.get(reference);
      const metadata =
        typeof data.metadata === 'object' && data.metadata !== null ? data.metadata : {};

      if (!tracked && !isLumoOwnedTransaction(reference, metadata)) {
        res.status(403).json(genericRestoreDenied);
        return;
      }

      // Verify checkout email ownership BEFORE disclosing payment or reversal status
      const customerEmail =
        typeof data.customer?.email === 'string' ? data.customer.email.trim().toLowerCase() : '';
      if (!customerEmail || !timingSafeEmailEquals(customerEmail, email)) {
        res.status(403).json(genericRestoreDenied);
        return;
      }

      if (data.status === 'reversed' || data.status === 'reversal pending') {
        const normalizedStatus: TransactionStatus =
          data.status === 'reversal pending' ? 'reversal_pending' : 'reversed';
        if (tracked) {
          tracked.status = normalizedStatus;
        }
        res.status(200).json({
          restored: false,
          verified: false,
          revoked: true,
          status: normalizedStatus,
          reference,
          error:
            normalizedStatus === 'reversal_pending'
              ? 'A refund is currently pending for this reference and cannot be restored.'
              : 'This transaction was refunded or reversed on Paystack and cannot be restored.',
        });
        return;
      }

      if (data.status !== 'success') {
        res.status(402).json({
          restored: false,
          verified: false,
          status: data.status || 'incomplete',
          error: 'Payment has not completed yet.',
        });
        return;
      }

      const currency = parseCurrency(data.currency);
      const amountSubunit =
        typeof data.amount === 'number' && Number.isSafeInteger(data.amount) ? data.amount : 0;
      if (!currency || amountSubunit <= 0) {
        res.status(400).json({
          restored: false,
          error: 'Verified transaction returned an unexpected currency or amount.',
        });
        return;
      }

      const purpose: ReceiptPurpose =
        tracked?.purpose ??
        (reference.startsWith('lumo_pass_') && metadata.purpose === 'parent_pass'
          ? 'parent_pass'
          : 'voluntary_support');
      const planId =
        purpose === 'parent_pass'
          ? (tracked?.planId ?? parsePassPlanId(metadata.planId))
          : undefined;

      if (
        purpose === 'parent_pass' &&
        !isValidPassPlanAmount(planId, currency, amountSubunit)
      ) {
        res.status(409).json({
          restored: false,
          verified: false,
          error: 'Transaction amount or plan does not match a valid Lumo Parent Pass.',
        });
        return;
      }

      const paidAt = typeof data.paid_at === 'string' ? data.paid_at : new Date().toISOString();
      const channel = sanitizeLabel(data.channel, 32, 'card');
      const tierName =
        tracked?.tierName ??
        sanitizeLabel(
          metadata.tierName,
          40,
          purpose === 'parent_pass' ? 'Lumo Parent Pass' : 'Lumo Supporter'
        );
      const tierId = tracked?.tierId ?? (planId ? planId : parseTierId(metadata.tierId));
      const supporterName =
        tracked?.supporterName ?? sanitizeLabel(metadata.supporterName, 40, 'Lumo Parent');

      const entitlement =
        purpose === 'parent_pass' && planId
          ? buildPassEntitlement({
              planId,
              planName: tierName,
              reference,
              paidAt,
              currency,
              amountSubunit,
              status: 'success',
            })
          : null;

      const frequency: SupportFrequency =
        tracked?.frequency ??
        (metadata.frequency === 'monthly' || Boolean(data.plan) || Boolean(data.plan_object?.plan_code)
          ? 'monthly'
          : 'one_time');

      const subSummary =
        frequency === 'monthly'
          ? await findPaystackSubscriptionForCustomer(
              secretKey,
              data.customer?.id,
              data.plan_object?.id,
              tracked?.paystackPlanCode ??
                data.plan_object?.plan_code ??
                (typeof data.plan === 'string' ? data.plan : undefined)
            )
          : null;

      if (tracked) {
        tracked.status = 'success';
        tracked.verifiedAt = paidAt;
        tracked.channel = channel;
        if (subSummary) {
          tracked.subscriptionId = subSummary.subscriptionCode;
          tracked.subscriptionStatus = subSummary.subscriptionStatus;
          tracked.currentPeriodEnd = subSummary.currentPeriodEnd;
        }
      }

      res.status(200).json({
        restored: true,
        verified: true,
        provider: 'paystack',
        frequency,
        status: 'success' as TransactionStatus,
        reference,
        purpose,
        planId,
        amountSubunit,
        currency,
        tierId,
        tierName,
        paidAt,
        expiresAt: entitlement ? entitlement.expiresAt : null,
        channel,
        supporterName,
        subscriptionId: subSummary?.subscriptionCode ?? tracked?.subscriptionId,
        subscriptionStatus:
          subSummary?.subscriptionStatus ??
          tracked?.subscriptionStatus ??
          (frequency === 'monthly' ? 'active' : undefined),
        currentPeriodEnd: subSummary?.currentPeriodEnd ?? tracked?.currentPeriodEnd ?? null,
        entitlement,
      });
    } catch {
      res.status(502).json({
        restored: false,
        error: 'Could not verify payment with Paystack right now. Please retry.',
      });
    }
  });

  async function resolveVerifiedPaystackSubscription(params: {
    secretKey: string;
    reference: string;
    subscriptionIdInput?: string;
    email: string;
  }): Promise<{ sub: PaystackSubscriptionSummary } | { error: string; status: number }> {
    const genericDenied = {
      status: 403,
      error: 'We could not verify that Paystack receipt and checkout email combination.',
    };

    const verifyResult = await fetchPaystackVerify(params.reference, params.secretKey);
    if (!verifyResult.ok || !verifyResult.data) {
      return genericDenied;
    }

    const data = verifyResult.data;
    const metadata =
      typeof data.metadata === 'object' && data.metadata !== null ? data.metadata : {};
    const tracked = trackedTransactions.get(params.reference);
    if (!tracked && !isLumoOwnedTransaction(params.reference, metadata)) {
      return genericDenied;
    }

    const customerEmail = (data.customer?.email || '').trim().toLowerCase();
    if (!customerEmail || !timingSafeEmailEquals(customerEmail, params.email)) {
      return genericDenied;
    }

    let sub: PaystackSubscriptionSummary | null = null;
    const candidateSubCode =
      params.subscriptionIdInput && SUB_CODE_PATTERN.test(params.subscriptionIdInput)
        ? params.subscriptionIdInput
        : tracked?.subscriptionId;

    if (candidateSubCode) {
      const fetched = await fetchPaystackSubscriptionByCode(params.secretKey, candidateSubCode);
      if (fetched && fetched.customerEmail && timingSafeEmailEquals(fetched.customerEmail, params.email)) {
        sub = fetched;
      }
    }

    if (!sub) {
      sub = await findPaystackSubscriptionForCustomer(
        params.secretKey,
        data.customer?.id,
        data.plan_object?.id,
        tracked?.paystackPlanCode ??
          data.plan_object?.plan_code ??
          (typeof data.plan === 'string' ? data.plan : undefined)
      );
    }

    if (!sub) {
      return {
        status: 404,
        error: 'No active Paystack monthly subscription was found for this receipt yet.',
      };
    }

    return { sub };
  }

  app.post('/api/paystack/subscription/manage', jsonParser, async (req: Request, res: Response) => {
    const secretKey = getPaystackSecretKey();
    if (!secretKey) {
      res.status(503).json({ error: 'Paystack is not configured on the server yet.' });
      return;
    }

    if (isRateLimited('paystack-sub-manage', req.ip ?? 'unknown', 10, 60_000)) {
      res.status(429).json({
        error: 'Too many subscription management requests. Please wait a minute and try again.',
      });
      return;
    }

    const rawBody = req.body;
    const body =
      typeof rawBody === 'object' && rawBody !== null && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : {};

    const reference = sanitizeLabel(body.reference, 80);
    const subscriptionIdInput = sanitizeLabel(body.subscriptionId, 80);
    const email = sanitizeLabel(body.email, 120).toLowerCase();

    if (!REFERENCE_PATTERN.test(reference)) {
      res.status(400).json({ error: 'Invalid Paystack receipt reference.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Enter the parent email used for this monthly plan.' });
      return;
    }

    try {
      const resolved = await resolveVerifiedPaystackSubscription({
        secretKey,
        reference,
        subscriptionIdInput,
        email,
      });
      if ('error' in resolved) {
        res.status(resolved.status).json({ error: resolved.error });
        return;
      }

      const linkRes = await fetch(
        `${PAYSTACK_API_BASE}/subscription/${encodeURIComponent(resolved.sub.subscriptionCode)}/manage/link`,
        {
          method: 'GET',
          signal: AbortSignal.timeout(PAYSTACK_FETCH_TIMEOUT_MS),
          headers: { Authorization: `Bearer ${secretKey}` },
        }
      );
      const linkPayload = (await linkRes.json().catch(() => null)) as {
        status?: boolean;
        message?: string;
        data?: { link?: string };
      } | null;

      if (!linkRes.ok || !linkPayload?.status || !isAllowedPaystackUrl(linkPayload.data?.link)) {
        res.status(400).json({
          error:
            linkPayload?.message ||
            'Could not generate a Paystack management link right now. You can still cancel directly below.',
        });
        return;
      }

      res.status(200).json({
        portalUrl: linkPayload.data.link,
        subscriptionId: resolved.sub.subscriptionCode,
        subscriptionStatus: resolved.sub.subscriptionStatus,
        currentPeriodEnd: resolved.sub.currentPeriodEnd,
      });
    } catch {
      res.status(502).json({
        error: 'Could not reach Paystack right now. Please try again in a moment.',
      });
    }
  });

  app.post('/api/paystack/subscription/cancel', jsonParser, async (req: Request, res: Response) => {
    const secretKey = getPaystackSecretKey();
    if (!secretKey) {
      res.status(503).json({ error: 'Paystack is not configured on the server yet.' });
      return;
    }

    if (isRateLimited('paystack-sub-cancel', req.ip ?? 'unknown', 8, 60_000)) {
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

    const reference = sanitizeLabel(body.reference, 80);
    const subscriptionIdInput = sanitizeLabel(body.subscriptionId, 80);
    const email = sanitizeLabel(body.email, 120).toLowerCase();

    if (!REFERENCE_PATTERN.test(reference)) {
      res.status(400).json({ error: 'Invalid Paystack receipt reference.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Enter the parent email used for this monthly plan.' });
      return;
    }

    try {
      const resolved = await resolveVerifiedPaystackSubscription({
        secretKey,
        reference,
        subscriptionIdInput,
        email,
      });
      if ('error' in resolved) {
        res.status(resolved.status).json({ error: resolved.error });
        return;
      }

      if (resolved.sub.subscriptionStatus === 'canceled') {
        res.status(200).json({
          canceled: true,
          reference,
          subscriptionId: resolved.sub.subscriptionCode,
          subscriptionStatus: 'canceled' as SubscriptionStatus,
          currentPeriodEnd: resolved.sub.currentPeriodEnd,
        });
        return;
      }

      if (!resolved.sub.emailToken) {
        res.status(400).json({
          error: 'Could not retrieve cancellation token from Paystack. Use Open Billing Portal instead.',
        });
        return;
      }

      const disableRes = await fetch(`${PAYSTACK_API_BASE}/subscription/disable`, {
        method: 'POST',
        signal: AbortSignal.timeout(PAYSTACK_FETCH_TIMEOUT_MS),
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: resolved.sub.subscriptionCode,
          token: resolved.sub.emailToken,
        }),
      });
      const disablePayload = (await disableRes.json().catch(() => null)) as {
        status?: boolean;
        message?: string;
      } | null;

      if (!disableRes.ok || !disablePayload?.status) {
        res.status(400).json({
          error: disablePayload?.message || 'Unable to cancel Paystack monthly plan right now.',
        });
        return;
      }

      const tracked = trackedTransactions.get(reference);
      if (tracked) {
        tracked.subscriptionId = resolved.sub.subscriptionCode;
        tracked.subscriptionStatus = 'canceled';
      }

      res.status(200).json({
        canceled: true,
        reference,
        subscriptionId: resolved.sub.subscriptionCode,
        subscriptionStatus: 'canceled' as SubscriptionStatus,
        currentPeriodEnd: resolved.sub.currentPeriodEnd,
      });
    } catch {
      res.status(502).json({
        error: 'Could not reach Paystack to cancel this monthly plan right now. Please try again.',
      });
    }
  });
}
