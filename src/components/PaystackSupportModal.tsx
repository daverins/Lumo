import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Heart,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatSupportAmount,
  getOneTimeCustomBounds,
  getProviderForCurrency,
  ONE_TIME_GIFT_TIER,
  SUPPORT_CURRENCIES,
  SUPPORT_TIERS,
  SupportCurrency,
  SupportTierId,
} from '../data/supportTiers';
import {
  ParentPassEntitlement,
  ParentPassPlanId,
  PaymentProvider,
  ReceiptPurpose,
  SubscriptionStatus,
  SupporterReceipt,
  SupportFrequency,
  TransactionStatus,
} from '../types/lumo';
import { formatShortDate } from '../utils/parentAccess';
import { playPixelClick, playPixelCoin } from '../utils/pixelAudio';

export type ParentPortalTab = 'support' | 'restore';

interface PaystackSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName: string;
  supporterReceipts: SupporterReceipt[];
  initialTab?: ParentPortalTab;
  pendingStripeSessionId?: string | null;
  stripeCanceledNotice?: boolean;
  onRecordPayment: (payload: {
    receipt: SupporterReceipt;
    entitlement: ParentPassEntitlement | null;
  }) => void;
  onMarkRefunded: (reference: string, status: TransactionStatus, requestedAt?: string) => void;
  onUpdateReceiptSubscription: (
    reference: string,
    patch: {
      subscriptionId?: string;
      subscriptionStatus?: SubscriptionStatus;
      currentPeriodEnd?: string | null;
    }
  ) => void;
}

interface ParentGateChallenge {
  prompt: string;
  answer: number;
}

interface PaystackStatusInfo {
  configured: boolean;
  mode: 'test' | 'live' | 'unconfigured';
  currencies: SupportCurrency[];
}

interface StripeStatusInfo {
  configured: boolean;
  mode: 'test' | 'live' | 'unconfigured';
  webhookConfigured?: boolean;
  currency: 'USD';
}

interface VerifyResponsePayload {
  verified?: boolean;
  revoked?: boolean;
  provider?: PaymentProvider;
  frequency?: SupportFrequency;
  status?: TransactionStatus | string;
  error?: string;
  reference?: string;
  purpose?: ReceiptPurpose;
  planId?: ParentPassPlanId;
  amountSubunit?: number;
  currency?: SupportCurrency;
  tierId?: SupportTierId | ParentPassPlanId;
  tierName?: string;
  paidAt?: string;
  expiresAt?: string | null;
  refundEligibleUntil?: string;
  channel?: string;
  supporterName?: string;
  subscriptionId?: string;
  subscriptionStatus?: SubscriptionStatus;
  currentPeriodEnd?: string | null;
  entitlement?: ParentPassEntitlement | null;
}

const STRIPE_VT_STORAGE_PREFIX = 'lumo_stripe_vt_';

function saveStripeVerifyToken(sessionId: string, token: string): void {
  try {
    window.sessionStorage.setItem(`${STRIPE_VT_STORAGE_PREFIX}${sessionId}`, token);
  } catch {
    // Ignore storage errors
  }
}

function readStripeVerifyToken(sessionId: string): string | null {
  try {
    return window.sessionStorage.getItem(`${STRIPE_VT_STORAGE_PREFIX}${sessionId}`);
  } catch {
    return null;
  }
}

function clearStripeVerifyToken(sessionId: string): void {
  try {
    window.sessionStorage.removeItem(`${STRIPE_VT_STORAGE_PREFIX}${sessionId}`);
  } catch {
    // Ignore storage errors
  }
}

function isSafeHostedCheckoutUrl(raw: string | null | undefined, provider: PaymentProvider): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    if (provider === 'stripe') {
      return parsed.hostname === 'stripe.com' || parsed.hostname.endsWith('.stripe.com');
    }
    return parsed.hostname === 'paystack.com' || parsed.hostname.endsWith('.paystack.com');
  } catch {
    return false;
  }
}

function generateParentChallenge(): ParentGateChallenge {
  const left = 12 + Math.floor(Math.random() * 7); // 12..18
  const right = 3 + Math.floor(Math.random() * 5); // 3..7
  return {
    prompt: `${left} × ${right}`,
    answer: left * right,
  };
}

function buildReceiptFromVerify(
  payload: VerifyResponsePayload,
  fallbackName: string
): SupporterReceipt {
  const ref = payload.reference || '';
  const provider: PaymentProvider =
    payload.provider === 'stripe' || ref.startsWith('cs_') ? 'stripe' : 'paystack';
  const frequency: SupportFrequency = payload.frequency === 'monthly' ? 'monthly' : 'one_time';
  const purpose: ReceiptPurpose =
    payload.purpose === 'parent_pass' ? 'parent_pass' : 'voluntary_support';
  const planId =
    payload.planId === 'term_90d' || payload.planId === 'family_lifetime'
      ? payload.planId
      : undefined;
  const tierId =
    planId ??
    (payload.tierId === 'helper' || payload.tierId === 'champion' || payload.tierId === 'patron'
      ? payload.tierId
      : 'custom');

  return {
    reference: ref,
    provider,
    frequency,
    purpose,
    planId,
    status: 'success',
    subscriptionId: payload.subscriptionId,
    subscriptionStatus:
      payload.subscriptionStatus ?? (frequency === 'monthly' ? 'active' : undefined),
    currentPeriodEnd: payload.currentPeriodEnd ?? null,
    amountSubunit: payload.amountSubunit ?? 0,
    currency: payload.currency === 'USD' ? 'USD' : 'NGN',
    tierId,
    tierName: payload.tierName || 'Lumo Supporter',
    paidAt: payload.paidAt || new Date().toISOString(),
    expiresAt: payload.expiresAt ?? null,
    refundEligibleUntil: payload.refundEligibleUntil,
    channel: payload.channel || (provider === 'stripe' ? 'stripe' : 'card'),
    supporterName: payload.supporterName || fallbackName || 'Lumo Parent',
  };
}

function formatSubscriptionStatusLabel(
  status: SubscriptionStatus | undefined,
  periodEnd: string | null | undefined
): string {
  if (status === 'canceled') return 'Canceled';
  if (status === 'cancel_at_period_end') {
    return periodEnd ? `Ends ${formatShortDate(periodEnd)}` : 'Cancels at period end';
  }
  if (status === 'past_due') return 'Payment Past Due';
  return 'Active Monthly';
}

export function PaystackSupportModal({
  isOpen,
  onClose,
  studentName,
  supporterReceipts,
  initialTab = 'support',
  pendingStripeSessionId = null,
  stripeCanceledNotice = false,
  onRecordPayment,
  onMarkRefunded,
  onUpdateReceiptSubscription,
}: PaystackSupportModalProps) {
  const [gatePassed, setGatePassed] = useState(false);
  const [challenge, setChallenge] = useState<ParentGateChallenge>(generateParentChallenge);
  const [gateInput, setGateInput] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ParentPortalTab>(initialTab);
  const [currency, setCurrency] = useState<SupportCurrency>('NGN');
  const [frequency, setFrequency] = useState<SupportFrequency>('one_time');
  const [selectedTier, setSelectedTier] = useState<SupportTierId>('one_time_gift');
  const [customAmount, setCustomAmount] = useState(
    String(getOneTimeCustomBounds('NGN').defaultCustomMajor)
  );
  const [email, setEmail] = useState('');
  const [supporterName, setSupporterName] = useState('');

  const [paystackStatus, setPaystackStatus] = useState<PaystackStatusInfo | null>(null);
  const [stripeStatus, setStripeStatus] = useState<StripeStatusInfo | null>(null);
  const [phase, setPhase] = useState<
    'form' | 'initializing' | 'checkout' | 'stripe_ready' | 'verifying' | 'success'
  >('form');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [allowDuplicateConfirm, setAllowDuplicateConfirm] = useState(false);
  const [latestReceipt, setLatestReceipt] = useState<SupporterReceipt | null>(null);
  const [pendingVerifyRef, setPendingVerifyRef] = useState<string | null>(null);
  const [pendingVerifyToken, setPendingVerifyToken] = useState<string | null>(null);
  const [pendingVerifyProvider, setPendingVerifyProvider] = useState<PaymentProvider>('paystack');
  const [stripeCheckoutUrl, setStripeCheckoutUrl] = useState<string | null>(null);

  // Receipt restore state
  const [restoreRefInput, setRestoreRefInput] = useState('');
  const [restoreEmailInput, setRestoreEmailInput] = useState('');
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  // Subscription management drawer state (per receipt)
  const [managingReceiptRef, setManagingReceiptRef] = useState<string | null>(null);
  const [manageEmailInput, setManageEmailInput] = useState('');
  const [manageBusy, setManageBusy] = useState<'portal' | 'cancel' | null>(null);
  const [confirmCancelRef, setConfirmCancelRef] = useState<string | null>(null);
  const [managePortalLink, setManagePortalLink] = useState<{
    ref: string;
    url: string;
    provider: PaymentProvider;
  } | null>(null);
  const [manageFeedback, setManageFeedback] = useState<{
    ref: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const sessionIdRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);
  const pendingVerifyTokenRef = useRef<string | null>(null);
  const stripeCheckoutUrlRef = useRef<string | null>(null);
  const supporterNameRef = useRef('');
  const onRecordPaymentRef = useRef(onRecordPayment);
  const onMarkRefundedRef = useRef(onMarkRefunded);

  pendingVerifyTokenRef.current = pendingVerifyToken;
  stripeCheckoutUrlRef.current = stripeCheckoutUrl;
  supporterNameRef.current = supporterName;
  onRecordPaymentRef.current = onRecordPayment;
  onMarkRefundedRef.current = onMarkRefunded;

  const verifyPaymentWithServer = useCallback(
    async (
      provider: PaymentProvider,
      reference: string,
      verifyToken?: string | null,
      expectedSessionId?: number
    ) => {
      const activeSessionId = expectedSessionId ?? sessionIdRef.current;
      if (sessionIdRef.current !== activeSessionId) return;
      const tokenToUse = verifyToken ?? pendingVerifyTokenRef.current;
      setPhase('verifying');
      setErrorMessage(null);
      setPendingVerifyRef(reference);
      setPendingVerifyProvider(provider);
      if (tokenToUse) {
        setPendingVerifyToken(tokenToUse);
      }

      const endpoint =
        provider === 'stripe'
          ? `/api/stripe/verify/${encodeURIComponent(reference)}`
          : `/api/paystack/verify/${encodeURIComponent(reference)}`;
      const providerLabel = provider === 'stripe' ? 'Stripe' : 'Paystack';

      try {
        const headers: Record<string, string> = {};
        if (tokenToUse) {
          headers['X-Lumo-Verify-Token'] = tokenToUse;
        }
        const verifyRes = await fetch(endpoint, { headers });
        const payload = (await verifyRes.json().catch(() => null)) as
          | (VerifyResponsePayload & { requireRestore?: boolean })
          | null;

        if (sessionIdRef.current !== activeSessionId) return;

        if (payload?.revoked) {
          const revStatus: TransactionStatus =
            payload.status === 'reversal_pending' ? 'reversal_pending' : 'reversed';
          onMarkRefundedRef.current(reference, revStatus);
          setPhase('form');
          setErrorMessage(
            payload.error || `This ${providerLabel} transaction was refunded or reversed.`
          );
          return;
        }

        if (payload?.requireRestore) {
          setPhase('form');
          setActiveTab('restore');
          setRestoreRefInput(reference);
          setRestoreStatus({
            type: 'error',
            message:
              payload.error ||
              `Enter the email used on ${providerLabel} to verify and save this receipt on this device.`,
          });
          return;
        }

        if (!verifyRes.ok || !payload?.verified || !payload.reference || !payload.amountSubunit) {
          setPhase(provider === 'stripe' && stripeCheckoutUrlRef.current ? 'stripe_ready' : 'form');
          setErrorMessage(
            payload?.error ||
              `We could not verify that ${providerLabel} payment yet. If you completed checkout, tap Verify again.`
          );
          return;
        }

        const verifiedReceipt = buildReceiptFromVerify(payload, supporterNameRef.current.trim());
        if (provider === 'stripe') {
          clearStripeVerifyToken(reference);
        }

        onRecordPaymentRef.current({ receipt: verifiedReceipt, entitlement: null });
        setLatestReceipt(verifiedReceipt);
        setPendingVerifyRef(null);
        setPendingVerifyToken(null);
        setStripeCheckoutUrl(null);
        setAllowDuplicateConfirm(false);
        setPhase('success');
        playPixelCoin();
      } catch {
        if (sessionIdRef.current !== activeSessionId) return;
        setPhase(provider === 'stripe' && stripeCheckoutUrlRef.current ? 'stripe_ready' : 'form');
        setErrorMessage(
          `Connection hiccup while verifying your ${providerLabel} receipt. Tap Retry Verification below.`
        );
      }
    },
    []
  );

  useEffect(() => {
    sessionIdRef.current += 1;
    const currentSession = sessionIdRef.current;
    if (!isOpen) return;

    const returningFromStripe = Boolean(pendingStripeSessionId || stripeCanceledNotice);
    setGatePassed(returningFromStripe);
    setChallenge(generateParentChallenge());
    setGateInput('');
    setGateError(null);
    setActiveTab(initialTab);
    setPhase('form');
    setErrorMessage(
      stripeCanceledNotice
        ? 'Stripe checkout was canceled before completion. Nothing was charged.'
        : null
    );
    const initialCurrency: SupportCurrency = returningFromStripe ? 'USD' : 'NGN';
    setCurrency(initialCurrency);
    setFrequency('one_time');
    setSelectedTier('one_time_gift');
    setCustomAmount(String(getOneTimeCustomBounds(initialCurrency).defaultCustomMajor));
    setAllowDuplicateConfirm(false);
    setLatestReceipt(null);
    setPendingVerifyRef(null);
    setPendingVerifyToken(null);
    setStripeCheckoutUrl(null);
    setRestoreStatus(null);
    setManagingReceiptRef(null);
    setConfirmCancelRef(null);
    setManagePortalLink(null);
    setManageFeedback(null);

    let cancelled = false;
    Promise.all([
      fetch('/api/paystack/status')
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch('/api/stripe/status')
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([psData, stData]: [PaystackStatusInfo | null, StripeStatusInfo | null]) => {
      if (cancelled) return;
      if (psData && typeof psData.configured === 'boolean') {
        setPaystackStatus(psData);
      }
      if (stData && typeof stData.configured === 'boolean') {
        setStripeStatus(stData);
      }
    });

    if (pendingStripeSessionId) {
      const savedToken = readStripeVerifyToken(pendingStripeSessionId);
      if (savedToken) {
        void verifyPaymentWithServer('stripe', pendingStripeSessionId, savedToken, currentSession);
      } else {
        setActiveTab('restore');
        setRestoreRefInput(pendingStripeSessionId);
        setRestoreStatus({
          type: 'error',
          message:
            'Enter the parent email you used on Stripe Checkout to verify and save your receipt.',
        });
      }
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, initialTab, pendingStripeSessionId, stripeCanceledNotice, verifyPaymentWithServer]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        phase !== 'initializing' &&
        phase !== 'checkout' &&
        phase !== 'verifying' &&
        !restoreBusy &&
        !manageBusy
      ) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, phase, restoreBusy, manageBusy]);

  if (!isOpen) return null;

  const activeProvider = getProviderForCurrency(currency);
  const activeProviderLabel = activeProvider === 'stripe' ? 'Stripe' : 'Paystack';
  const activeProviderStatus = activeProvider === 'stripe' ? stripeStatus : paystackStatus;
  const currencyCfg = SUPPORT_CURRENCIES[currency];
  const customBounds = getOneTimeCustomBounds(currency);
  const isBusy =
    phase === 'initializing' ||
    phase === 'checkout' ||
    phase === 'verifying' ||
    restoreBusy ||
    manageBusy !== null;
  const activeReceipts = supporterReceipts.filter((r) => (r.status ?? 'success') === 'success');
  const activeMonthlyCount = activeReceipts.filter(
    (r) =>
      r.frequency === 'monthly' &&
      r.subscriptionStatus !== 'canceled'
  ).length;
  const latestSavedReceipt = activeReceipts[0] ?? supporterReceipts[0] ?? null;

  const handleCopyReference = async (ref: string) => {
    try {
      await navigator.clipboard.writeText(ref);
      setCopiedRef(ref);
      playPixelClick();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedRef(null);
      }, 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleCurrencyChange = (nextCurrency: SupportCurrency) => {
    if (nextCurrency === currency) return;
    playPixelClick();
    setCurrency(nextCurrency);
    setCustomAmount(String(getOneTimeCustomBounds(nextCurrency).defaultCustomMajor));
    setErrorMessage(null);
    setAllowDuplicateConfirm(false);
    setStripeCheckoutUrl(null);
    if (phase === 'stripe_ready') {
      setPhase('form');
    }
  };

  const handleFrequencyChange = (nextFrequency: SupportFrequency) => {
    if (nextFrequency === frequency) return;
    playPixelClick();
    setFrequency(nextFrequency);
    setSelectedTier(nextFrequency === 'one_time' ? 'one_time_gift' : 'champion');
    setCustomAmount(String(getOneTimeCustomBounds(currency).defaultCustomMajor));
    setErrorMessage(null);
    setAllowDuplicateConfirm(false);
    setStripeCheckoutUrl(null);
    if (phase === 'stripe_ready') {
      setPhase('form');
    }
  };

  const handleParentGateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(gateInput.trim());
    if (Number.isFinite(numeric) && numeric === challenge.answer) {
      playPixelClick();
      setGateError(null);
      setGatePassed(true);
      return;
    }
    setGateError('Not quite right — try again or tap New Question.');
  };

  const handleRefreshChallenge = () => {
    playPixelClick();
    setChallenge(generateParentChallenge());
    setGateInput('');
    setGateError(null);
  };

  const computeSupportAmountLabel = (): string => {
    if (frequency === 'one_time') {
      if (selectedTier === 'custom') {
        const parsed = Number(customAmount);
        if (Number.isFinite(parsed) && parsed > 0) {
          return formatSupportAmount(Math.round(parsed * 100), currency, 'one_time');
        }
        return `${currencyCfg.symbol}0`;
      }
      return formatSupportAmount(ONE_TIME_GIFT_TIER.amounts[currency], currency, 'one_time');
    }
    const tier = SUPPORT_TIERS.find((t) => t.id === selectedTier) ?? SUPPORT_TIERS[1];
    return formatSupportAmount(tier.amounts[currency], currency, 'monthly');
  };

  const startCheckout = async (forceAllowDuplicate = false) => {
    if (!gatePassed || isBusy) return;
    if (activeTab !== 'support') return;

    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setErrorMessage(
        `Please enter a valid parent email address so ${activeProviderLabel} can send your receipt.`
      );
      return;
    }

    let customAmountMajor: number | undefined;
    if (frequency === 'one_time' && selectedTier === 'custom') {
      const parsed = Number(customAmount.trim());
      if (
        !Number.isFinite(parsed) ||
        parsed < customBounds.minMajor ||
        parsed > customBounds.maxMajor
      ) {
        setErrorMessage(
          `Enter a custom one-time amount between ${currencyCfg.symbol}${customBounds.minMajor.toLocaleString()} and ${currencyCfg.symbol}${customBounds.maxMajor.toLocaleString()}.`
        );
        return;
      }
      if (Math.abs(parsed * 100 - Math.round(parsed * 100)) > 1e-6) {
        setErrorMessage('Custom amount can have at most two decimal places.');
        return;
      }
      customAmountMajor = parsed;
    }

    const activeSessionId = sessionIdRef.current;
    playPixelClick();
    setPhase('initializing');

    if (activeProvider === 'stripe') {
      try {
        const initRes = await fetch('/api/stripe/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            frequency,
            tierId: selectedTier,
            customAmountMajor,
            email: trimmedEmail,
            supporterName: supporterName.trim() || 'Lumo Parent',
            studentName,
            allowDuplicate: forceAllowDuplicate || allowDuplicateConfirm,
          }),
        });

        const initData = (await initRes.json().catch(() => null)) as {
          code?: string;
          sessionId?: string;
          checkoutUrl?: string;
          verifyToken?: string;
          error?: string;
        } | null;

        if (sessionIdRef.current !== activeSessionId) return;

        if (initRes.status === 409 && initData?.code === 'DUPLICATE_RECENT_PAYMENT') {
          setPhase('form');
          setAllowDuplicateConfirm(true);
          setErrorMessage(initData.error || 'A matching gift was just completed for this email.');
          return;
        }

        if (
          !initRes.ok ||
          !initData?.sessionId ||
          !initData?.verifyToken ||
          !isSafeHostedCheckoutUrl(initData.checkoutUrl, 'stripe')
        ) {
          setPhase('form');
          setErrorMessage(initData?.error || 'Unable to start Stripe checkout right now.');
          return;
        }

        saveStripeVerifyToken(initData.sessionId, initData.verifyToken);
        setPendingVerifyRef(initData.sessionId);
        setPendingVerifyToken(initData.verifyToken);
        setPendingVerifyProvider('stripe');
        setStripeCheckoutUrl(initData.checkoutUrl);
        setPhase('stripe_ready');
      } catch {
        if (sessionIdRef.current !== activeSessionId) return;
        setPhase('form');
        setErrorMessage('Could not connect to the server to start Stripe checkout.');
      }
      return;
    }

    // NGN -> Paystack Inline Checkout (One-Time or Monthly Plan)
    try {
      const initRes = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purpose: 'voluntary_support',
          frequency,
          tierId: selectedTier,
          customAmountMajor,
          currency: 'NGN',
          email: trimmedEmail,
          supporterName: supporterName.trim() || 'Lumo Parent',
          studentName,
          allowDuplicate: forceAllowDuplicate || allowDuplicateConfirm,
        }),
      });

      const initData = (await initRes.json().catch(() => null)) as {
        code?: string;
        accessCode?: string;
        reference?: string;
        verifyToken?: string;
        error?: string;
      } | null;

      if (sessionIdRef.current !== activeSessionId) return;

      if (initRes.status === 409 && initData?.code === 'DUPLICATE_RECENT_PAYMENT') {
        setPhase('form');
        setAllowDuplicateConfirm(true);
        setErrorMessage(initData.error || 'A matching gift was just completed for this email.');
        return;
      }

      if (!initRes.ok || !initData?.accessCode || !initData?.reference || !initData?.verifyToken) {
        setPhase('form');
        setErrorMessage(initData?.error || 'Unable to start Paystack checkout right now.');
        return;
      }

      const expectedRef = initData.reference;
      const checkoutVerifyToken = initData.verifyToken;
      setPendingVerifyToken(checkoutVerifyToken);
      setPendingVerifyProvider('paystack');
      setPhase('checkout');

      const { default: PaystackPop } = await import('@paystack/inline-js');
      if (sessionIdRef.current !== activeSessionId) return;

      const popup = new PaystackPop();
      popup.resumeTransaction(initData.accessCode, {
        onSuccess: (txn) => {
          if (sessionIdRef.current !== activeSessionId) return;
          const refToVerify = txn?.reference || expectedRef;
          void verifyPaymentWithServer('paystack', refToVerify, checkoutVerifyToken, activeSessionId);
        },
        onCancel: () => {
          if (sessionIdRef.current !== activeSessionId) return;
          setPhase('form');
          setErrorMessage('Checkout window closed before completion. Nothing was charged.');
        },
        onClose: () => {
          if (sessionIdRef.current !== activeSessionId) return;
          setPhase((current) => (current === 'checkout' ? 'form' : current));
        },
        onError: (err) => {
          if (sessionIdRef.current !== activeSessionId) return;
          setPhase('form');
          setErrorMessage(
            err?.message || 'Paystack checkout encountered an error. Please try again.'
          );
        },
      });
    } catch {
      if (sessionIdRef.current !== activeSessionId) return;
      setPhase('form');
      setErrorMessage('Could not connect to the server to start Paystack checkout.');
    }
  };

  const handleCheckoutFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void startCheckout(false);
  };

  const handleRestoreReference = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = restoreRefInput.trim();
    const ownerEmail = restoreEmailInput.trim();

    const isStripeRef = ref.startsWith('cs_');
    const validRef = isStripeRef
      ? /^cs_(?:test_|live_)?[a-zA-Z0-9]{10,120}$/.test(ref)
      : /^[a-zA-Z0-9_-]{6,80}$/.test(ref);

    if (!validRef) {
      setRestoreStatus({
        type: 'error',
        message: 'Enter a valid Paystack reference (lumo_sup_...) or Stripe session ID (cs_...).',
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ownerEmail)) {
      setRestoreStatus({
        type: 'error',
        message: 'Enter the parent email address used during checkout.',
      });
      return;
    }

    const activeSessionId = sessionIdRef.current;
    playPixelClick();
    setRestoreBusy(true);
    setRestoreStatus(null);

    const endpoint = isStripeRef ? '/api/stripe/restore' : '/api/paystack/restore';
    const providerLabel = isStripeRef ? 'Stripe' : 'Paystack';

    try {
      const verifyRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: ref,
          email: ownerEmail,
        }),
      });
      const payload = (await verifyRes.json().catch(() => null)) as
        | (VerifyResponsePayload & { restored?: boolean })
        | null;
      if (sessionIdRef.current !== activeSessionId) return;

      if (payload?.revoked) {
        const revStatus: TransactionStatus =
          payload.status === 'reversal_pending' ? 'reversal_pending' : 'reversed';
        onMarkRefunded(ref, revStatus);
        setRestoreStatus({
          type: 'error',
          message:
            payload.error || 'This transaction has been refunded/reversed and cannot be restored.',
        });
        return;
      }

      if (!verifyRes.ok || !payload?.restored || !payload.reference || !payload.amountSubunit) {
        setRestoreStatus({
          type: 'error',
          message:
            payload?.error ||
            `Could not verify that reference and email pair with ${providerLabel}. Double-check both fields.`,
        });
        return;
      }

      const restoredReceipt = buildReceiptFromVerify(payload, supporterName.trim());
      onRecordPayment({ receipt: restoredReceipt, entitlement: null });
      playPixelCoin();
      setRestoreRefInput('');
      setRestoreEmailInput('');
      setRestoreStatus({
        type: 'success',
        message: `${
          restoredReceipt.frequency === 'monthly' ? 'Monthly supporter' : 'Support'
        } receipt (${restoredReceipt.tierName}) verified with ${providerLabel} and saved on this device.`,
      });
    } catch {
      if (sessionIdRef.current !== activeSessionId) return;
      setRestoreStatus({
        type: 'error',
        message: `Connection hiccup while checking ${providerLabel}. Please retry.`,
      });
    } finally {
      if (sessionIdRef.current === activeSessionId) {
        setRestoreBusy(false);
      }
    }
  };

  const handleOpenBillingPortal = async (receipt: SupporterReceipt) => {
    const ownerEmail = manageEmailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ownerEmail)) {
      setManageFeedback({
        ref: receipt.reference,
        type: 'error',
        message: 'Enter the parent email used when starting this monthly plan.',
      });
      return;
    }

    const provider: PaymentProvider =
      receipt.provider === 'stripe' || receipt.reference.startsWith('cs_') ? 'stripe' : 'paystack';
    const endpoint =
      provider === 'stripe' ? '/api/stripe/portal' : '/api/paystack/subscription/manage';

    playPixelClick();
    setManageBusy('portal');
    setManageFeedback(null);
    setManagePortalLink(null);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: receipt.reference,
          subscriptionId: receipt.subscriptionId,
          email: ownerEmail,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        portalUrl?: string;
        subscriptionId?: string;
        subscriptionStatus?: SubscriptionStatus;
        currentPeriodEnd?: string | null;
        error?: string;
      } | null;

      if (!res.ok || !isSafeHostedCheckoutUrl(data?.portalUrl, provider)) {
        setManageFeedback({
          ref: receipt.reference,
          type: 'error',
          message:
            data?.error ||
            `Could not open ${provider === 'stripe' ? 'Stripe' : 'Paystack'} billing portal right now.`,
        });
        return;
      }

      if (data.subscriptionId || data.subscriptionStatus) {
        onUpdateReceiptSubscription(receipt.reference, {
          subscriptionId: data.subscriptionId,
          subscriptionStatus: data.subscriptionStatus,
          currentPeriodEnd: data.currentPeriodEnd,
        });
      }

      setManagePortalLink({
        ref: receipt.reference,
        url: data.portalUrl,
        provider,
      });
    } catch {
      setManageFeedback({
        ref: receipt.reference,
        type: 'error',
        message: 'Connection hiccup while generating your billing portal link. Please retry.',
      });
    } finally {
      setManageBusy(null);
    }
  };

  const handleCancelMonthlyPlan = async (receipt: SupporterReceipt) => {
    const ownerEmail = manageEmailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ownerEmail)) {
      setManageFeedback({
        ref: receipt.reference,
        type: 'error',
        message: 'Enter the parent email used when starting this monthly plan.',
      });
      return;
    }

    const provider: PaymentProvider =
      receipt.provider === 'stripe' || receipt.reference.startsWith('cs_') ? 'stripe' : 'paystack';
    const endpoint =
      provider === 'stripe'
        ? '/api/stripe/subscription/cancel'
        : '/api/paystack/subscription/cancel';

    playPixelClick();
    setManageBusy('cancel');
    setManageFeedback(null);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: receipt.reference,
          subscriptionId: receipt.subscriptionId,
          email: ownerEmail,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        canceled?: boolean;
        subscriptionId?: string;
        subscriptionStatus?: SubscriptionStatus;
        currentPeriodEnd?: string | null;
        error?: string;
      } | null;

      if (!res.ok || !data?.canceled) {
        setManageFeedback({
          ref: receipt.reference,
          type: 'error',
          message: data?.error || 'Could not cancel this monthly plan right now.',
        });
        return;
      }

      const nextStatus: SubscriptionStatus =
        data.subscriptionStatus ?? (provider === 'stripe' ? 'cancel_at_period_end' : 'canceled');
      onUpdateReceiptSubscription(receipt.reference, {
        subscriptionId: data.subscriptionId,
        subscriptionStatus: nextStatus,
        currentPeriodEnd: data.currentPeriodEnd,
      });
      setConfirmCancelRef(null);
      setManageFeedback({
        ref: receipt.reference,
        type: 'success',
        message:
          nextStatus === 'cancel_at_period_end' && data.currentPeriodEnd
            ? `Monthly renewal canceled. Active through ${formatShortDate(data.currentPeriodEnd)} with no future charges.`
            : 'Monthly supporter plan has been canceled with no future renewals.',
      });
    } catch {
      setManageFeedback({
        ref: receipt.reference,
        type: 'error',
        message: 'Connection hiccup while canceling your monthly plan. Please retry.',
      });
    } finally {
      setManageBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Support Lumo — Voluntary Parent Gifts, Monthly Support & Receipts"
      className="fixed inset-0 z-50 bg-black/62 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-[600px] max-h-[92dvh] overflow-y-auto rounded-[30px] border-[1.5px] border-[#C6EA72]/32 bg-[#0B170D]/94 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_64px_rgba(0,0,0,0.62)] p-5 sm:p-6 flex flex-col gap-4 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[16px] bg-amber-clay/20 border-[1.5px] border-amber-clay/45 flex items-center justify-center shrink-0 text-amber-dark">
              {!gatePassed ? (
                <ShieldCheck className="w-5 h-5" />
              ) : activeTab === 'restore' ? (
                <Receipt className="w-5 h-5" />
              ) : (
                <Heart className="w-5 h-5 fill-current" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink leading-tight">
                {!gatePassed
                  ? 'Grown-Up Check'
                  : activeTab === 'restore'
                    ? 'Receipts & Plans'
                    : 'Support Lumo'}
              </h2>
              <p className="text-xs font-semibold text-ink-muted mt-0.5">
                {!gatePassed
                  ? 'Parent Gate · Keeps kids from opening checkout by mistake'
                  : 'Paystack (NGN) & Stripe (USD) · One-time or Monthly Supporter'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              playPixelClick();
              onClose();
            }}
            aria-label="Close Support Lumo modal"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 100% Free Forever Promise Banner */}
        <div className="rounded-[20px] border-[1.5px] border-[#B6DA5E]/30 bg-[#172610]/70 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-[#DDF59C]">
          <Sparkles className="w-4 h-4 shrink-0 text-amber-clay" />
          <span>
            Lumo is 100% Free Forever across Grades 3–5, Exam Practice &amp; all 12 Arcade Games. Voluntary one-time or monthly gifts help keep free learning growing!
          </span>
        </div>

        {/* STEP 1: PARENT GATE */}
        {!gatePassed ? (
          <form onSubmit={handleParentGateSubmit} className="flex flex-col gap-4">
            <div className="clay-inset p-4 sm:p-5 flex flex-col gap-3 text-center">
              <p className="text-xs font-display font-bold uppercase tracking-wider text-ink-muted">
                Solve to enter Parent Support
              </p>
              <div className="font-display text-3xl sm:text-4xl font-bold text-ink tabular-nums">
                {challenge.prompt} = ?
              </div>

              <div className="flex items-center justify-center gap-2 max-w-[240px] mx-auto w-full mt-1">
                <input
                  type="number"
                  inputMode="numeric"
                  autoFocus
                  value={gateInput}
                  onChange={(e) => {
                    setGateInput(e.target.value);
                    if (gateError) setGateError(null);
                  }}
                  aria-label={`Answer to ${challenge.prompt}`}
                  placeholder="Answer"
                  className="w-full h-11 px-3.5 rounded-[16px] bg-white/10 border-[1.5px] border-white/22 text-center font-mono text-base font-bold text-ink focus:bg-white/14"
                />
                <button
                  type="button"
                  onClick={handleRefreshChallenge}
                  aria-label="New math question"
                  title="New question"
                  className="w-11 h-11 rounded-[16px] clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {gateError && (
                <p className="text-xs font-bold text-[#FFB4A0]" role="alert">
                  {gateError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playPixelClick();
                  onClose();
                }}
                className="clay-btn-white min-h-[42px] px-4 py-2 text-xs sm:text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="clay-btn-purple min-h-[42px] px-5 py-2 text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Continue as Parent</span>
              </button>
            </div>
          </form>
        ) : phase === 'success' && latestReceipt ? (
          /* VERIFIED RECEIPT CONFIRMATION + COPYABLE REFERENCE */
          <div className="flex flex-col gap-4">
            <div className="rounded-[24px] border-[1.5px] border-emerald-clay/45 bg-[#0F2A1E]/75 p-5 text-center flex flex-col items-center gap-2.5">
              <div className="w-14 h-14 rounded-full bg-emerald-clay/22 border-[1.5px] border-emerald-clay/50 flex items-center justify-center text-emerald-dark">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-bold text-ink">
                Thank You, {latestReceipt.supporterName}!
              </h3>
              <p className="text-sm font-semibold text-ink-muted max-w-md">
                Your {latestReceipt.frequency === 'monthly' ? 'monthly supporter plan' : 'voluntary gift'} of{' '}
                {formatSupportAmount(
                  latestReceipt.amountSubunit,
                  latestReceipt.currency,
                  latestReceipt.frequency ?? 'one_time'
                )}{' '}
                was verified with {latestReceipt.provider === 'stripe' ? 'Stripe' : 'Paystack'} and
                saved on this device.
              </p>

              <div className="w-full clay-inset p-3.5 mt-1 text-left text-xs flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted font-semibold">Support Plan</span>
                  <span className="text-ink font-bold">
                    {latestReceipt.tierName} ·{' '}
                    {latestReceipt.frequency === 'monthly' ? 'Monthly' : 'One-Time'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted font-semibold">Gateway</span>
                  <span className="text-ink font-bold">
                    {latestReceipt.provider === 'stripe' ? 'Stripe (USD)' : 'Paystack (NGN)'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted font-semibold">Amount Paid</span>
                  <span className="font-mono text-emerald-dark font-bold tabular-nums">
                    {formatSupportAmount(
                      latestReceipt.amountSubunit,
                      latestReceipt.currency,
                      latestReceipt.frequency ?? 'one_time'
                    )}{' '}
                    {latestReceipt.currency}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                  <span className="text-ink-muted font-semibold">Receipt Reference</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyReference(latestReceipt.reference)}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#DDF59C] hover:underline cursor-pointer"
                  >
                    <span className="truncate max-w-[200px]">{latestReceipt.reference}</span>
                    {copiedRef === latestReceipt.reference ? (
                      <Check className="w-3.5 h-3.5 text-emerald-dark shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {latestReceipt.frequency === 'monthly' && (
                <button
                  type="button"
                  onClick={() => {
                    playPixelClick();
                    setPhase('form');
                    setActiveTab('restore');
                  }}
                  className="clay-btn-white min-h-[44px] flex-1 py-2.5 text-xs sm:text-sm cursor-pointer"
                >
                  View in Receipts &amp; Plans
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playPixelClick();
                  onClose();
                }}
                className="clay-btn-emerald min-h-[44px] flex-1 py-2.5 text-sm cursor-pointer"
              >
                Back to Learning
              </button>
            </div>
          </div>
        ) : phase === 'stripe_ready' && stripeCheckoutUrl && pendingVerifyRef ? (
          /* IFRAME-SAFE STRIPE HOSTED CHECKOUT HANDOFF */
          <div className="flex flex-col gap-4">
            <div className="rounded-[24px] border-[1.5px] border-[#82C3FF]/40 bg-[#0D1E2E]/85 p-5 flex flex-col gap-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#4A9BF0]/20 border border-[#82C3FF]/40 flex items-center justify-center text-[#99CEFF] mx-auto">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-ink">
                  Complete Your {computeSupportAmountLabel()} USD Checkout on Stripe
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-ink-muted mt-1 leading-relaxed">
                  Open Stripe’s secure checkout page below to finish your{' '}
                  {frequency === 'monthly' ? 'monthly supporter plan' : 'one-time gift'}. Once
                  done, return here and tap Verify Receipt.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 mt-1">
                <a
                  href={stripeCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playPixelClick()}
                  className="clay-btn-purple min-h-[46px] w-full py-2.5 px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue to Stripe Checkout</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>

                <button
                  type="button"
                  onClick={() =>
                    void verifyPaymentWithServer('stripe', pendingVerifyRef, pendingVerifyToken)
                  }
                  className="clay-btn-emerald min-h-[44px] w-full py-2 px-4 text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>I Completed Payment — Verify Receipt</span>
                </button>
              </div>

              {errorMessage && (
                <p role="alert" className="text-xs font-semibold text-[#FFC4B2] mt-1">
                  {errorMessage}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                playPixelClick();
                setPhase('form');
                setErrorMessage(null);
              }}
              className="clay-btn-white min-h-[40px] w-full py-2 text-xs cursor-pointer"
            >
              Back to Support Options
            </button>
          </div>
        ) : (
          /* GATED PORTAL: 2 CLEAN TABS — SUPPORT LUMO / RECEIPTS */
          <div className="flex flex-col gap-4">
            <div
              role="tablist"
              aria-label="Support Lumo sections"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-full border-[1.5px] border-white/16 bg-[#071109]/75"
            >
              {(
                [
                  { id: 'support', label: 'Support Lumo', icon: Heart },
                  { id: 'restore', label: 'Receipts & Plans', icon: Receipt },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    disabled={isBusy}
                    aria-selected={active}
                    onClick={() => {
                      playPixelClick();
                      setActiveTab(tab.id);
                      setErrorMessage(null);
                      setAllowDuplicateConfirm(false);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-full font-display text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'clay-btn-purple text-white'
                        : 'text-ink-muted hover:text-ink hover:bg-white/8'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Gateway Configuration Alert (Support Tab) */}
            {activeTab === 'support' &&
              activeProviderStatus &&
              !activeProviderStatus.configured && (
                <div
                  role="status"
                  className="rounded-[20px] border-[1.5px] border-amber-clay/45 bg-[#2B1F0A]/75 p-3.5 flex items-start gap-2.5 text-xs text-amber-dark"
                >
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="font-bold block text-ink">
                      {activeProvider === 'stripe'
                        ? 'Stripe Secret Key Needed for USD'
                        : 'Paystack Secret Key Needed for NGN'}
                    </span>
                    Add{' '}
                    <span className="font-mono font-bold">
                      {activeProvider === 'stripe' ? 'STRIPE_SECRET_KEY' : 'PAYSTACK_SECRET_KEY'}
                    </span>{' '}
                    in Settings &rarr; Secrets to activate live or test {currency} payments.
                  </div>
                </div>
              )}

            {activeTab === 'restore' ? (
              /* TAB 2: RECEIPTS, RESTORE & SUBSCRIPTION MANAGEMENT */
              <div className="flex flex-col gap-4">
                {/* Supporter Status Card */}
                <div className="rounded-[22px] border-[1.5px] border-white/16 bg-white/6 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted">
                      Supporter &amp; Monthly Plan Status
                    </div>
                    <div className="font-display text-sm sm:text-base font-bold text-ink mt-0.5">
                      {activeReceipts.length > 0
                        ? `${
                            activeMonthlyCount > 0
                              ? `Monthly Supporter (${activeMonthlyCount} Active)`
                              : 'Lumo Supporter'
                          } · ${activeReceipts.length} Verified ${
                            activeReceipts.length === 1 ? 'Receipt' : 'Receipts'
                          }`
                        : '100% Free Forever · All Grades & Games Open'}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-dark mt-0.5">
                      Grades 3–5, Exam Practice &amp; all 12 Arcade games are free for every learner.
                    </div>
                  </div>

                  {latestSavedReceipt && (
                    <button
                      type="button"
                      onClick={() => void handleCopyReference(latestSavedReceipt.reference)}
                      className="clay-btn-white min-h-[38px] px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {copiedRef === latestSavedReceipt.reference ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-dark" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Latest Ref</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Cross-Device Receipt Restore (Paystack + Stripe) */}
                <form onSubmit={handleRestoreReference} className="clay-inset p-4 flex flex-col gap-2.5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-ink flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-[#D2EE76]" />
                      <span>Verify &amp; Restore a Support Receipt</span>
                    </h3>
                    <p className="text-[11px] font-semibold text-ink-muted mt-0.5">
                      Enter your Paystack reference (lumo_sup_...) or Stripe session ID (cs_...) with your checkout email.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={isBusy}
                      value={restoreRefInput}
                      onChange={(e) => {
                        setRestoreRefInput(e.target.value);
                        if (restoreStatus) setRestoreStatus(null);
                      }}
                      placeholder="lumo_sup_... or cs_..."
                      aria-label="Paystack reference or Stripe session ID"
                      className="h-10 px-3 rounded-[14px] bg-[#071109]/80 border-[1.5px] border-white/20 font-mono text-xs font-bold text-ink"
                    />
                    <input
                      type="email"
                      disabled={isBusy}
                      value={restoreEmailInput}
                      onChange={(e) => {
                        setRestoreEmailInput(e.target.value);
                        if (restoreStatus) setRestoreStatus(null);
                      }}
                      placeholder="Checkout email address"
                      aria-label="Checkout email used for payment"
                      className="h-10 px-3 rounded-[14px] bg-[#071109]/80 border-[1.5px] border-white/20 text-xs font-semibold text-ink"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="clay-btn-purple min-h-[40px] px-4 py-1.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
                    >
                      {restoreBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Verify Email &amp; Restore</span>
                    </button>
                  </div>

                  {restoreStatus && (
                    <p
                      role="status"
                      className={`text-xs font-semibold ${
                        restoreStatus.type === 'success' ? 'text-emerald-dark' : 'text-[#FFC4B2]'
                      }`}
                    >
                      {restoreStatus.message}
                    </p>
                  )}
                </form>

                {/* Saved Receipts & Active Monthly Plans */}
                {supporterReceipts.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-emerald-dark">
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Saved Receipts on This Device ({supporterReceipts.length})</span>
                    </div>
                    <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
                      {supporterReceipts.map((r) => {
                        const status = r.status ?? 'success';
                        const provider: PaymentProvider =
                          r.provider === 'stripe' || r.reference.startsWith('cs_')
                            ? 'stripe'
                            : 'paystack';
                        const isMonthly = r.frequency === 'monthly';
                        const isManagingThis = managingReceiptRef === r.reference;
                        const canManageMonthly =
                          isMonthly && status === 'success' && r.subscriptionStatus !== 'canceled';

                        return (
                          <div
                            key={r.reference}
                            className="rounded-[16px] bg-white/6 border border-white/14 px-3 py-2.5 flex flex-col gap-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="font-bold text-ink truncate">
                                  {r.tierName} · {provider === 'stripe' ? 'Stripe' : 'Paystack'} ·{' '}
                                  {formatShortDate(r.paidAt)}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-ink-muted mt-0.5">
                                  <span>{isMonthly ? 'Monthly Plan' : 'One-Time Gift'}</span>
                                  {isMonthly && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className={
                                          r.subscriptionStatus === 'canceled'
                                            ? 'text-[#FFB4A0]'
                                            : r.subscriptionStatus === 'cancel_at_period_end' ||
                                                r.subscriptionStatus === 'past_due'
                                              ? 'text-amber-dark'
                                              : 'text-emerald-dark'
                                        }
                                      >
                                        {formatSubscriptionStatusLabel(
                                          r.subscriptionStatus,
                                          r.currentPeriodEnd
                                        )}
                                      </span>
                                    </>
                                  )}
                                  {status === 'reversal_pending' && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-amber-dark">Refund Pending</span>
                                    </>
                                  )}
                                  {status === 'reversed' && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#FFB4A0]">Refunded</span>
                                    </>
                                  )}
                                </div>
                                <div className="font-mono text-[10px] text-ink-subtle truncate mt-0.5">
                                  {r.reference}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono font-bold text-emerald-dark tabular-nums">
                                  {formatSupportAmount(
                                    r.amountSubunit,
                                    r.currency,
                                    isMonthly ? 'monthly' : 'one_time'
                                  )}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyReference(r.reference)}
                                  aria-label={`Copy reference ${r.reference}`}
                                  className="min-h-[32px] px-2.5 py-1 rounded-[10px] bg-white/8 hover:bg-white/15 text-[11px] font-bold text-ink cursor-pointer whitespace-nowrap"
                                >
                                  {copiedRef === r.reference ? 'Copied' : 'Copy'}
                                </button>
                                {canManageMonthly && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      playPixelClick();
                                      setManagingReceiptRef(isManagingThis ? null : r.reference);
                                      setConfirmCancelRef(null);
                                      setManagePortalLink(null);
                                      setManageFeedback(null);
                                      if (!manageEmailInput && email) {
                                        setManageEmailInput(email);
                                      }
                                    }}
                                    className="min-h-[32px] px-2.5 py-1 rounded-[10px] border border-[#C6EA72]/45 bg-[#1B3113]/85 hover:bg-[#24421A] text-[11px] font-bold text-[#DDF59C] cursor-pointer whitespace-nowrap"
                                  >
                                    {isManagingThis ? 'Close' : 'Manage'}
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Inline Manage Subscription Drawer */}
                            {isManagingThis && (
                              <div className="pt-2 border-t border-white/12 flex flex-col gap-2.5">
                                <p className="text-[11px] font-semibold text-ink-muted">
                                  Confirm your checkout email to open your{' '}
                                  {provider === 'stripe' ? 'Stripe' : 'Paystack'} billing portal or
                                  cancel future monthly renewals.
                                </p>
                                <input
                                  type="email"
                                  disabled={manageBusy !== null}
                                  value={manageEmailInput}
                                  onChange={(e) => {
                                    setManageEmailInput(e.target.value);
                                    if (manageFeedback?.ref === r.reference) {
                                      setManageFeedback(null);
                                    }
                                  }}
                                  placeholder="Checkout email used for this monthly plan"
                                  aria-label="Checkout email for subscription management"
                                  className="h-9 px-3 rounded-[12px] bg-[#071109]/85 border-[1.5px] border-white/20 text-xs font-semibold text-ink"
                                />

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={manageBusy !== null}
                                    onClick={() => void handleOpenBillingPortal(r)}
                                    className="clay-btn-purple min-h-[36px] px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                  >
                                    {manageBusy === 'portal' ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    )}
                                    <span>
                                      {provider === 'stripe'
                                        ? 'Open Stripe Portal'
                                        : 'Get Paystack Manage Link'}
                                    </span>
                                  </button>

                                  {r.subscriptionStatus !== 'cancel_at_period_end' &&
                                    (confirmCancelRef === r.reference ? (
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          disabled={manageBusy !== null}
                                          onClick={() => void handleCancelMonthlyPlan(r)}
                                          className="min-h-[36px] px-3 py-1.5 rounded-full border border-[#FF9E84]/60 bg-[#4A1710] hover:bg-[#611F16] text-[11px] font-bold text-[#FFD1C4] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                        >
                                          {manageBusy === 'cancel' && (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          )}
                                          <span>Confirm Cancel</span>
                                        </button>
                                        <button
                                          type="button"
                                          disabled={manageBusy !== null}
                                          onClick={() => setConfirmCancelRef(null)}
                                          className="min-h-[36px] px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/18 text-[11px] font-bold text-ink cursor-pointer"
                                        >
                                          Keep Plan
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={manageBusy !== null}
                                        onClick={() => {
                                          playPixelClick();
                                          setConfirmCancelRef(r.reference);
                                        }}
                                        className="min-h-[36px] px-3 py-1.5 rounded-full border border-[#FF9E84]/45 bg-[#2E130D]/80 hover:bg-[#441B12] text-[11px] font-bold text-[#FFC4B2] cursor-pointer whitespace-nowrap"
                                      >
                                        Cancel Monthly Plan
                                      </button>
                                    ))}
                                </div>

                                {managePortalLink && managePortalLink.ref === r.reference && (
                                  <a
                                    href={managePortalLink.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="clay-btn-emerald min-h-[38px] px-3.5 py-1.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                  >
                                    <span>
                                      Continue to{' '}
                                      {managePortalLink.provider === 'stripe'
                                        ? 'Stripe Billing Portal'
                                        : 'Paystack Subscription Page'}
                                    </span>
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                  </a>
                                )}

                                {manageFeedback && manageFeedback.ref === r.reference && (
                                  <p
                                    role="status"
                                    className={`text-[11px] font-semibold ${
                                      manageFeedback.type === 'success'
                                        ? 'text-emerald-dark'
                                        : 'text-[#FFC4B2]'
                                    }`}
                                  >
                                    {manageFeedback.message}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* TAB 1: VOLUNTARY SUPPORT CHECKOUT FORM (PAYSTACK NGN + STRIPE USD, ONE-TIME + MONTHLY) */
              <form onSubmit={handleCheckoutFormSubmit} className="flex flex-col gap-4">
                {/* Currency & Gateway Switch */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted">
                      Choose Currency &amp; Gateway
                    </span>
                    {activeProviderStatus?.configured && activeProviderStatus.mode === 'test' && (
                      <span className="font-mono text-[10px] font-bold text-sky-dark">
                        {activeProviderLabel} Test Mode
                      </span>
                    )}
                  </div>

                  <div
                    role="group"
                    aria-label="Choose currency and payment gateway"
                    className="grid grid-cols-2 gap-2 p-1 rounded-full border-[1.5px] border-white/16 bg-[#071109]/70"
                  >
                    {(
                      [
                        { code: 'NGN' as const, label: 'NGN (₦) · Paystack' },
                        { code: 'USD' as const, label: 'USD ($) · Stripe' },
                      ] as const
                    ).map((opt) => {
                      const active = currency === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          disabled={isBusy}
                          aria-pressed={active}
                          onClick={() => handleCurrencyChange(opt.code)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-full font-display text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap truncate ${
                            active
                              ? opt.code === 'NGN'
                                ? 'grade-btn-3-active'
                                : 'grade-btn-4-active'
                              : 'text-ink-muted hover:text-ink hover:bg-white/8'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* One-Time vs Monthly Supporter Switch */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted">
                    Support Frequency
                  </span>
                  <div
                    role="group"
                    aria-label="Choose support frequency"
                    className="grid grid-cols-2 gap-2 p-1 rounded-full border-[1.5px] border-white/16 bg-[#071109]/70"
                  >
                    {(
                      [
                        { id: 'one_time' as const, label: 'One-Time Gift' },
                        { id: 'monthly' as const, label: 'Monthly Supporter' },
                      ] as const
                    ).map((opt) => {
                      const active = frequency === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isBusy}
                          aria-pressed={active}
                          onClick={() => handleFrequencyChange(opt.id)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-full font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'clay-btn-purple text-white'
                              : 'text-ink-muted hover:text-ink hover:bg-white/8'
                          }`}
                        >
                          {opt.id === 'monthly' && <CalendarClock className="w-3.5 h-3.5 shrink-0" />}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Voluntary Support Tiers */}
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted">
                    Choose {frequency === 'monthly' ? 'Monthly Support Amount' : 'One-Time Gift Amount'}
                  </span>

                  {frequency === 'one_time' ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-pressed={selectedTier === ONE_TIME_GIFT_TIER.id}
                      onClick={() => {
                        playPixelClick();
                        setSelectedTier(ONE_TIME_GIFT_TIER.id);
                        setErrorMessage(null);
                        setAllowDuplicateConfirm(false);
                      }}
                      className={`rounded-[20px] border-[1.5px] p-4 text-left flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-all cursor-pointer ${
                        selectedTier === ONE_TIME_GIFT_TIER.id
                          ? 'bg-[#1D3214]/90 border-[#C6EA72] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                          : 'clay-card-interactive'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm sm:text-base font-bold text-ink leading-tight">
                          {ONE_TIME_GIFT_TIER.name}
                        </div>
                        <div className="text-xs font-medium text-ink-muted leading-snug mt-1">
                          {ONE_TIME_GIFT_TIER.tagline}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
                          {formatSupportAmount(
                            ONE_TIME_GIFT_TIER.amounts[currency],
                            currency,
                            'one_time'
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-ink-muted">
                          One-time · {currency}
                        </div>
                      </div>
                    </button>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {SUPPORT_TIERS.map((tier) => {
                        const active = selectedTier === tier.id;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            disabled={isBusy}
                            aria-pressed={active}
                            onClick={() => {
                              playPixelClick();
                              setSelectedTier(tier.id);
                              setErrorMessage(null);
                              setAllowDuplicateConfirm(false);
                            }}
                            className={`relative rounded-[20px] border-[1.5px] p-3 text-left flex flex-col justify-between gap-1.5 transition-all cursor-pointer ${
                              active
                                ? 'bg-[#1D3214]/90 border-[#C6EA72] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                                : 'clay-card-interactive'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-display text-base sm:text-lg font-bold text-ink tabular-nums">
                                {formatSupportAmount(tier.amounts[currency], currency, 'monthly')}
                              </span>
                              {tier.popular && (
                                <span className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-dark">
                                  Popular
                                </span>
                              )}
                            </div>
                            <div>
                              <div className="font-display text-xs font-bold text-ink leading-tight">
                                {tier.name}
                              </div>
                              <div className="text-[11px] font-medium text-ink-muted leading-snug mt-0.5">
                                {tier.tagline}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Optional Custom Amount (One-Time Gifts Only) */}
                  {frequency === 'one_time' && (
                    <div
                      className={`rounded-[20px] border-[1.5px] p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 transition-colors ${
                        selectedTier === 'custom'
                          ? 'bg-[#1D3214]/85 border-[#C6EA72]'
                          : 'bg-white/6 border-white/14'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          playPixelClick();
                          setSelectedTier('custom');
                          setErrorMessage(null);
                          setAllowDuplicateConfirm(false);
                        }}
                        className="text-left flex-1 min-w-[140px] cursor-pointer"
                      >
                        <div className="font-display text-xs sm:text-sm font-bold text-ink">
                          Custom {currency} One-Time Amount
                        </div>
                        <div className="text-[11px] font-semibold text-ink-muted tabular-nums">
                          {currencyCfg.symbol}
                          {customBounds.minMajor.toLocaleString()} – {currencyCfg.symbol}
                          {customBounds.maxMajor.toLocaleString()}
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 w-full sm:w-[168px]">
                        <span className="font-mono text-sm font-bold text-ink-muted">
                          {currencyCfg.symbol}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={customBounds.minMajor}
                          max={customBounds.maxMajor}
                          step="0.01"
                          disabled={isBusy}
                          value={customAmount}
                          onFocus={() => setSelectedTier('custom')}
                          onChange={(e) => {
                            setSelectedTier('custom');
                            setCustomAmount(e.target.value);
                            if (errorMessage) setErrorMessage(null);
                            setAllowDuplicateConfirm(false);
                          }}
                          aria-label={`Custom ${currency} one-time support amount`}
                          className="w-full h-9 px-2.5 rounded-[12px] bg-[#071109]/80 border-[1.5px] border-white/20 font-mono text-sm font-bold text-ink tabular-nums"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Parent Email & Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="support-parent-email"
                      className="block text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted mb-1"
                    >
                      Parent Email (For Receipt)
                    </label>
                    <input
                      id="support-parent-email"
                      type="email"
                      required
                      disabled={isBusy}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                        setAllowDuplicateConfirm(false);
                      }}
                      placeholder="parent@example.com"
                      className="w-full h-10 px-3 clay-inset text-sm font-semibold text-ink focus:bg-white/12"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="support-supporter-name"
                      className="block text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted mb-1"
                    >
                      Parent Name (Optional)
                    </label>
                    <input
                      id="support-supporter-name"
                      type="text"
                      maxLength={40}
                      disabled={isBusy}
                      value={supporterName}
                      onChange={(e) => setSupporterName(e.target.value)}
                      placeholder="e.g. Ada’s Mom"
                      className="w-full h-10 px-3 clay-inset text-sm font-semibold text-ink focus:bg-white/12"
                    />
                  </div>
                </div>

                {/* Pre-checkout Transparency Summary */}
                <p className="text-[11px] font-semibold text-ink-muted leading-relaxed">
                  {frequency === 'monthly' ? (
                    <>
                      <span className="text-ink font-bold">Billed monthly until canceled.</span>{' '}
                      Manage or cancel anytime in{' '}
                    </>
                  ) : (
                    <>
                      Includes{' '}
                      <span className="text-ink font-bold">duplicate-charge protection</span>. View
                      or verify receipts anytime in{' '}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('restore')}
                    className="text-[#D2EE76] underline cursor-pointer"
                  >
                    Receipts &amp; Plans
                  </button>
                  .
                </p>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-[18px] border-[1.5px] border-[#FF9E84]/45 bg-[#2E130D]/80 px-3.5 py-2.5 text-xs font-semibold text-[#FFC4B2] flex flex-col gap-2"
                  >
                    <span>{errorMessage}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {pendingVerifyRef && (
                        <button
                          type="button"
                          onClick={() =>
                            void verifyPaymentWithServer(
                              pendingVerifyProvider,
                              pendingVerifyRef,
                              pendingVerifyToken
                            )
                          }
                          className="clay-btn-amber px-3 py-1 text-[11px] cursor-pointer"
                        >
                          Retry Verification
                        </button>
                      )}
                      {allowDuplicateConfirm && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRestoreEmailInput(email.trim());
                              setActiveTab('restore');
                              setErrorMessage(null);
                            }}
                            className="clay-btn-purple px-3 py-1 text-[11px] cursor-pointer"
                          >
                            Open Receipts Tab
                          </button>
                          <button
                            type="button"
                            onClick={() => void startCheckout(true)}
                            className="clay-btn-white px-3 py-1 text-[11px] cursor-pointer"
                          >
                            Continue Anyway
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    isBusy || (activeProviderStatus !== null && !activeProviderStatus.configured)
                  }
                  className="clay-btn-amber min-h-[46px] w-full py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {phase === 'verifying'
                          ? `Verifying with ${activeProviderLabel}...`
                          : phase === 'checkout'
                            ? `Complete in ${activeProviderLabel} Checkout...`
                            : `Preparing ${activeProviderLabel} Checkout...`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Heart className="w-4 h-4 fill-current" />
                      <span>
                        {frequency === 'monthly' ? 'Give' : 'Support'} {computeSupportAmountLabel()}{' '}
                        ({currency}) with {activeProviderLabel}
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
