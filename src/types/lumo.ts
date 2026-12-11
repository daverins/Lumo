export type NavTab = 'home' | 'learn' | 'games' | 'rewards' | 'profile';

export type SubjectKey = 'math' | 'stories' | 'science' | 'arts';

export type MathCategory = 'Basics' | 'Numbers' | 'Shapes';

export type CharacterStyle = 'boy' | 'girl';

export type GradeLevel = 3 | 4 | 5;

export type BuddyOutfitId =
  | 'boy-wave'
  | 'boy-sit'
  | 'boy-victory'
  | 'boy-wonder'
  | 'girl-wave'
  | 'girl-sit'
  | 'girl-victory'
  | 'girl-wonder';

export type BuddyCharmId = 'star' | 'trophy' | 'beaker' | 'palette' | 'none';

export type BuddyAuraId = 'lavender' | 'mint' | 'sky' | 'amber' | 'pink';

export interface CharacterLook {
  style: CharacterStyle;
  outfitId: BuddyOutfitId;
  charm: BuddyCharmId;
  aura: BuddyAuraId;
}

export interface BuddyOutfitPreset {
  id: BuddyOutfitId;
  style: CharacterStyle;
  name: string;
  tagline: string;
  image: string;
  avatarImage?: string;
  isTransparent?: boolean;
  defaultAura: BuddyAuraId;
}

export interface LessonQuestion {
  id: string;
  prompt: string;
  visualItems?: {
    type: 'stars' | 'apples' | 'blocks' | 'shapes' | 'pattern';
    count?: number;
    leftCount?: number;
    rightCount?: number;
    operator?: '+' | '-';
    shapeType?: 'circle' | 'triangle' | 'square' | 'star';
    sequence?: string[];
  };
  options: string[];
  correctAnswer: string;
  hint: string;
}

interface StoryPage {
  title: string;
  text: string;
  funFact: string;
}

export type LessonSymbolKey =
  // 15 Stories
  | 'story-toucan'
  | 'story-dino'
  | 'story-drum'
  | 'story-lantern'
  | 'story-tablet'
  | 'story-lighthouse'
  | 'story-tortoise'
  | 'story-compass'
  | 'story-scroll'
  | 'story-quill'
  | 'story-spider'
  | 'story-acorn'
  | 'story-felucca'
  | 'story-canoe'
  | 'story-bulb'
  // 15 Math
  | 'math-beads'
  | 'math-array'
  | 'math-fraction'
  | 'math-polygon'
  | 'math-sequence'
  | 'math-decimal'
  | 'math-area'
  | 'math-scale'
  | 'math-graph'
  | 'math-clock'
  | 'math-stamps'
  | 'math-ruler'
  | 'math-pegboard'
  | 'math-tubes'
  | 'math-cylinder'
  | 'math-perimeter'
  | 'math-symmetry'
  | 'math-angles'
  | 'math-grid'
  | 'math-brackets'
  | 'math-percent'
  | 'math-numline'
  | 'math-solids'
  | 'math-estimate'
  | 'math-quad'
  | 'math-ratio'
  | 'math-exponent'
  // 15 Science
  | 'sci-planet'
  | 'sci-leaf'
  | 'sci-water'
  | 'sci-butterfly'
  | 'sci-earth'
  | 'sci-lever'
  | 'sci-magnet'
  | 'sci-circuit'
  | 'sci-volcano'
  | 'sci-solar'
  | 'sci-flask'
  | 'sci-bee'
  | 'sci-prism'
  | 'sci-vane'
  | 'sci-heart'
  // 15 Arts
  | 'art-palette'
  | 'art-mosaic'
  | 'art-pottery'
  | 'art-perspective'
  | 'art-origami'
  | 'art-weaving'
  | 'art-sculpture'
  | 'art-music'
  | 'art-print'
  | 'art-puppet'
  | 'art-botanical'
  | 'art-watercolor'
  | 'art-arch'
  | 'art-calligraphy'
  | 'art-film';

export interface LessonItem {
  id: string;
  title: string;
  subtitle: string;
  subject: SubjectKey;
  grade: GradeLevel;
  symbolKey: LessonSymbolKey;
  mathCategories?: MathCategory[];
  completedSteps: number;
  totalSteps: number;
  coinReward: number;
  questions: LessonQuestion[];
  storyPages?: StoryPage[];
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  tileStyle: 'blue' | 'orange' | 'green' | 'pink' | 'purple';
  iconName?: string;
  iconText?: string;
  requirementText: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  read: boolean;
}

export type ParentPassPlanId = 'term_90d' | 'family_lifetime';

export type ReceiptPurpose = 'parent_pass' | 'voluntary_support';

export type PaymentProvider = 'paystack' | 'stripe';

export type SupportFrequency = 'one_time' | 'monthly';

export type SubscriptionStatus = 'active' | 'cancel_at_period_end' | 'canceled' | 'past_due';

export type TransactionStatus = 'success' | 'reversal_pending' | 'reversed';

export interface ParentPassEntitlement {
  planId: ParentPassPlanId;
  planName: string;
  reference: string;
  status: TransactionStatus;
  activatedAt: string;
  expiresAt: string | null;
  refundEligibleUntil?: string;
  currency: 'NGN' | 'USD';
  amountSubunit: number;
}

export interface SupporterReceipt {
  reference: string;
  provider?: PaymentProvider;
  frequency?: SupportFrequency;
  purpose?: ReceiptPurpose;
  planId?: ParentPassPlanId;
  status?: TransactionStatus;
  subscriptionId?: string;
  subscriptionStatus?: SubscriptionStatus;
  currentPeriodEnd?: string | null;
  amountSubunit: number;
  currency: 'NGN' | 'USD';
  tierId: 'helper' | 'champion' | 'patron' | 'custom' | ParentPassPlanId;
  tierName: string;
  paidAt: string;
  expiresAt?: string | null;
  refundEligibleUntil?: string;
  refundRequestedAt?: string;
  channel: string;
  supporterName: string;
}

export interface GnosisProgressState {
  studentName: string;
  grade: GradeLevel;
  level: number;
  levelTitle: string;
  coins: number;
  dailyGoalCompleted: number;
  dailyGoalTarget: number;
  totalLessonsCompleted: number;
  streakDays: number;
  weeklyChallengeCompleted: number;
  weeklyChallengeTarget: number;
  lessonProgress: Record<string, number>;
  unlockedBadgeIds: string[];
  favoriteSubject: SubjectKey;
  characterLook: CharacterLook;
  hasChosenAvatar: boolean;
  avatarLocked: boolean;
  notifications: NotificationItem[];
  supporterReceipts: SupporterReceipt[];
  parentPass: ParentPassEntitlement | null;
}

export interface ChildProfile {
  id: string;
  studentName: string;
  grade: GradeLevel;
  level: number;
  levelTitle: string;
  coins: number;
  dailyGoalCompleted: number;
  dailyGoalTarget: number;
  totalLessonsCompleted: number;
  streakDays: number;
  weeklyChallengeCompleted: number;
  weeklyChallengeTarget: number;
  lessonProgress: Record<string, number>;
  unlockedBadgeIds: string[];
  favoriteSubject: SubjectKey;
  characterLook: CharacterLook;
  hasChosenAvatar: boolean;
  avatarLocked: boolean;
  notifications: NotificationItem[];
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface FamilyStoreState {
  activeChildId: string;
  children: ChildProfile[];
  supporterReceipts: SupporterReceipt[];
  parentPass: ParentPassEntitlement | null;
}

export interface SponsorProgram {
  id: string;
  schoolName: string;
  programTitle: string;
  tagline: string;
  gradeRange: string;
  posterUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  active: boolean;
  sortOrder: number;
  updatedByUid: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface AdminMember {
  uid: string;
  email: string;
  label: string;
  grantedByUid: string;
  createdAt?: string | null;
}

