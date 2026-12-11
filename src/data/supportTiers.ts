import type { ParentPassPlanId, SupportFrequency } from '../types/lumo';

export type SupportCurrency = 'NGN' | 'USD';

export type SupportTierId = 'one_time_gift' | 'helper' | 'champion' | 'patron' | 'custom';

interface ParentPassSpec {
  id: ParentPassPlanId;
  name: string;
  shortName: string;
  tagline: string;
  durationDays: number | null;
  popular?: boolean;
  /** Amount in minor currency units (kobo for NGN, cents for USD) */
  amounts: Record<SupportCurrency, number>;
}

export const PARENT_PASS_PLANS: ParentPassSpec[] = [
  {
    id: 'term_90d',
    name: 'Term Pass (90 Days)',
    shortName: 'Term Pass',
    tagline: 'Unlocks Grades 4 & 5, Exam Practice, and all 12 Arcade games for 90 days.',
    durationDays: 90,
    amounts: {
      NGN: 3_000_000, // ₦30,000
      USD: 2_000, // $20
    },
  },
  {
    id: 'family_lifetime',
    name: 'Family Pass (Lifetime)',
    shortName: 'Family Pass',
    tagline: 'One-time permanent unlock for Grades 4 & 5, Exams, and all 12 games.',
    durationDays: null,
    popular: true,
    amounts: {
      NGN: 6_000_000, // ₦60,000
      USD: 4_000, // $40
    },
  },
];

export interface SupportTierSpec {
  id: Exclude<SupportTierId, 'custom'>;
  name: string;
  tagline: string;
  popular?: boolean;
  /** Amount in minor currency units (kobo for NGN, cents for USD) */
  amounts: Record<SupportCurrency, number>;
}

export interface CustomAmountBounds {
  minMajor: number;
  maxMajor: number;
  defaultCustomMajor: number;
}

interface CurrencyConfig {
  code: SupportCurrency;
  symbol: string;
  label: string;
  oneTimeCustomBounds: CustomAmountBounds;
}

export const SUPPORT_CURRENCIES: Record<SupportCurrency, CurrencyConfig> = {
  NGN: {
    code: 'NGN',
    symbol: '₦',
    label: 'NGN · Naira',
    oneTimeCustomBounds: {
      minMajor: 200_000,
      maxMajor: 1_000_000,
      defaultCustomMajor: 200_000,
    },
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD · US Dollar',
    oneTimeCustomBounds: {
      minMajor: 135,
      maxMajor: 1_000,
      defaultCustomMajor: 135,
    },
  },
};

export const ONE_TIME_GIFT_TIER: SupportTierSpec = {
  id: 'one_time_gift',
  name: 'Lumo One-Time Gift',
  tagline: 'A generous one-time gift helping keep Grade 3–5 learning 100% free for kids everywhere',
  amounts: {
    NGN: 20_000_000, // ₦200,000
    USD: 13_500, // $135
  },
};

export const SUPPORT_TIERS: SupportTierSpec[] = [
  {
    id: 'helper',
    name: 'Classroom Helper',
    tagline: 'Helps keep Grade 3 learning free for kids everywhere',
    amounts: {
      NGN: 1_500_000, // ₦15,000
      USD: 1_000, // $10
    },
  },
  {
    id: 'champion',
    name: 'Firefly Champion',
    tagline: 'Powers new stories, science labs, and voice games',
    popular: true,
    amounts: {
      NGN: 3_000_000, // ₦30,000
      USD: 2_000, // $20
    },
  },
  {
    id: 'patron',
    name: 'Lumo Patron',
    tagline: 'Sponsors free Grade 3–5 learning for dozens of explorers',
    amounts: {
      NGN: 6_000_000, // ₦60,000
      USD: 4_000, // $40
    },
  },
];

export function getOneTimeCustomBounds(currency: SupportCurrency): CustomAmountBounds {
  return SUPPORT_CURRENCIES[currency].oneTimeCustomBounds;
}

export function getProviderForCurrency(currency: SupportCurrency): 'paystack' | 'stripe' {
  return currency === 'USD' ? 'stripe' : 'paystack';
}

export function formatSupportAmount(
  amountSubunit: number,
  currency: SupportCurrency,
  frequency: SupportFrequency = 'one_time'
): string {
  const major = amountSubunit / 100;
  const hasCents = amountSubunit % 100 !== 0;
  const formatted = major.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  });
  const base = `${SUPPORT_CURRENCIES[currency].symbol}${formatted}`;
  return frequency === 'monthly' ? `${base}/mo` : base;
}
