import {
  BadgeItem,
  BuddyAuraId,
  BuddyCharmId,
  BuddyOutfitId,
  BuddyOutfitPreset,
  CharacterLook,
  CharacterStyle,
  GnosisProgressState,
  LessonItem,
  NotificationItem,
  SubjectKey,
} from '../types/lumo';
import { ARTS_LESSONS } from './lessonsArts';
import { MATH_LESSONS } from './lessonsMath';
import { SCIENCE_LESSONS } from './lessonsScience';
import { STORIES_LESSONS } from './lessonsStories';

export const GNOSIS_IMAGES = {
  brandLogo: '/assets/aistudio/Lumo_Brand_Logo.png',
  brandWordmark: '/assets/aistudio/Lumo_Name_opt.png',
  fireflyIcon: '/assets/aistudio/Lumo_Logo_dd1f797e.png',
  pageBackground: '/assets/aistudio/Lumo_Webpage_2K_8c64ba93.jpg',
  storiesHero: '/src/assets/images/real_stories_hero_1796658309602.jpg',
  mathHero: '/src/assets/images/real_math_hero_1796658311614.jpg',
  scienceHero: '/src/assets/images/real_science_hero_1796658314617.jpg',
  artsHero: '/src/assets/images/real_arts_hero_1796658313618.jpg',
  subjectBgStories: '/src/assets/images/subject_bg_stories_1796910592919.jpg',
  subjectBgMath: '/src/assets/images/subject_bg_math_1796910592829.jpg',
  subjectBgScience: '/src/assets/images/subject_bg_science_1796910596989.jpg',
  subjectBgArts: '/src/assets/images/subject_bg_arts_1796910595194.jpg',
  realMathShapes: '/src/assets/images/real_math_shapes_1796658315719.jpg',
  jungleLion: '/src/assets/images/real3d_jungle_lion_1796565137070.jpg',
  spaceAstronaut: '/src/assets/images/outer_space_astronaut_1796568028979.jpg',
  weeklyMonster: '/src/assets/images/real3d_weekly_monster_1796565141047.jpg',
  artStudio: '/src/assets/images/lumo_art_studio_1796569665744.jpg',
  storyBaobabDrum: '/src/assets/images/story_baobab_drum_1796654921191.jpg',
  storyTimbuktuLibrary: '/src/assets/images/story_timbuktu_library_1796654922558.jpg',
  mathFractionInsets: '/src/assets/images/math_fraction_insets_1796654924818.jpg',
  scienceVolcanoPlates: '/src/assets/images/science_volcano_plates_1796654926364.jpg',
  artsTerracottaPottery: '/src/assets/images/arts_terracotta_pottery_1796654924680.jpg',
  girlBuddyVideo: '/assets/aistudio/Lumo_Girl_video_264f9679.mp4',
  boyBuddyVideo: '/assets/aistudio/Lumo_Boy_video_0ee91fcb.mp4',
  gnosisBoySit: '/assets/aistudio/Lumo_Boy_Avatar_87f43346.jpg',
  gnosisBoyWave: '/src/assets/images/lumo_boy_wave_1796945274347.jpg',
  gnosisBoyVictory: '/src/assets/images/lumo_boy_victory_1796945274596.jpg',
  gnosisBoyWonder: '/src/assets/images/lumo_boy_wonder_1796945274631.jpg',
  gnosisGirlSit: '/assets/aistudio/Lumo_Girl_Avatar_028c6244.jpg',
  gnosisGirlWave: '/src/assets/images/lumo_girl_wave_1796945270073.jpg',
  gnosisGirlVictory: '/src/assets/images/lumo_girl_victory_1796945270137.jpg',
  gnosisGirlWonder: '/src/assets/images/lumo_girl_wonder_1796945272662.jpg',
};

export const BUDDY_OUTFITS: BuddyOutfitPreset[] = [
  {
    id: 'girl-wave',
    style: 'girl',
    name: 'Classroom Hello',
    tagline: 'Friendly Wave Pose',
    image: GNOSIS_IMAGES.gnosisGirlWave,
    defaultAura: 'lavender',
  },
  {
    id: 'girl-sit',
    style: 'girl',
    name: 'Lumo Circle',
    tagline: 'Curious Sitting Pose',
    image: GNOSIS_IMAGES.gnosisGirlSit,
    defaultAura: 'pink',
  },
  {
    id: 'girl-victory',
    style: 'girl',
    name: 'Victory Thumbs Up',
    tagline: 'Proud Champion Pose',
    image: GNOSIS_IMAGES.gnosisGirlVictory,
    defaultAura: 'amber',
  },
  {
    id: 'girl-wonder',
    style: 'girl',
    name: 'Thinking Wonder',
    tagline: 'Bright Idea Pose',
    image: GNOSIS_IMAGES.gnosisGirlWonder,
    defaultAura: 'mint',
  },
  {
    id: 'boy-wave',
    style: 'boy',
    name: 'Classroom Hello',
    tagline: 'Friendly Wave Pose',
    image: GNOSIS_IMAGES.gnosisBoyWave,
    defaultAura: 'sky',
  },
  {
    id: 'boy-sit',
    style: 'boy',
    name: 'Deep Thinker',
    tagline: 'Curious Sitting Pose',
    image: GNOSIS_IMAGES.gnosisBoySit,
    defaultAura: 'mint',
  },
  {
    id: 'boy-victory',
    style: 'boy',
    name: 'Victory Thumbs Up',
    tagline: 'Proud Champion Pose',
    image: GNOSIS_IMAGES.gnosisBoyVictory,
    defaultAura: 'amber',
  },
  {
    id: 'boy-wonder',
    style: 'boy',
    name: 'Thinking Wonder',
    tagline: 'Bright Idea Pose',
    image: GNOSIS_IMAGES.gnosisBoyWonder,
    defaultAura: 'lavender',
  },
];

export const BUDDY_AURAS: {
  id: BuddyAuraId;
  name: string;
  hex: string;
  frameClass: string;
  activeCardClass: string;
  badgeClass: string;
  thumbTintClass: string;
  spotlightRgba: string;
}[] = [
  {
    id: 'lavender',
    name: 'Lumo Olive',
    hex: '#8CA63E',
    frameClass: 'bg-[#1D2B10]/55 backdrop-blur-md border-[#B9DA62]/45',
    activeCardClass:
      'bg-[#1D2B10]/74 border-[1.5px] border-[#B9DA62]/75 shadow-[inset_0_1px_0_rgba(185,218,98,0.28)]',
    badgeClass: 'bg-[#8CA63E] text-[#0E1605]',
    thumbTintClass: 'bg-[#8CA63E]/24 border border-[#B9DA62]/35',
    spotlightRgba: 'rgba(185, 218, 98, 0.28)',
  },
  {
    id: 'mint',
    name: 'Mint',
    hex: '#4DC4B2',
    frameClass: 'bg-[#0F2A26]/55 backdrop-blur-md border-[#6EE3D1]/45',
    activeCardClass:
      'bg-[#0F2A26]/74 border-[1.5px] border-[#6EE3D1]/75 shadow-[inset_0_1px_0_rgba(110,227,209,0.28)]',
    badgeClass: 'bg-[#4DC4B2] text-[#061A17]',
    thumbTintClass: 'bg-[#4DC4B2]/24 border border-[#6EE3D1]/35',
    spotlightRgba: 'rgba(110, 227, 209, 0.28)',
  },
  {
    id: 'sky',
    name: 'Sky',
    hex: '#56A8F5',
    frameClass: 'bg-[#10233A]/55 backdrop-blur-md border-[#7FC2FF]/45',
    activeCardClass:
      'bg-[#10233A]/74 border-[1.5px] border-[#7FC2FF]/75 shadow-[inset_0_1px_0_rgba(127,194,255,0.28)]',
    badgeClass: 'bg-[#56A8F5] text-[#071629]',
    thumbTintClass: 'bg-[#56A8F5]/24 border border-[#7FC2FF]/35',
    spotlightRgba: 'rgba(127, 194, 255, 0.28)',
  },
  {
    id: 'amber',
    name: 'Sunbeam',
    hex: '#F6B93B',
    frameClass: 'bg-[#2C200C]/55 backdrop-blur-md border-[#FFD06A]/45',
    activeCardClass:
      'bg-[#2C200C]/74 border-[1.5px] border-[#FFD06A]/75 shadow-[inset_0_1px_0_rgba(255,208,106,0.28)]',
    badgeClass: 'bg-[#F6B93B] text-[#241704]',
    thumbTintClass: 'bg-[#F6B93B]/24 border border-[#FFD06A]/35',
    spotlightRgba: 'rgba(255, 208, 106, 0.28)',
  },
  {
    id: 'pink',
    name: 'Blossom',
    hex: '#F472B6',
    frameClass: 'bg-[#2B1221]/55 backdrop-blur-md border-[#F993CA]/45',
    activeCardClass:
      'bg-[#2B1221]/74 border-[1.5px] border-[#F993CA]/75 shadow-[inset_0_1px_0_rgba(249,147,202,0.28)]',
    badgeClass: 'bg-[#F472B6] text-[#260918]',
    thumbTintClass: 'bg-[#F472B6]/24 border border-[#F993CA]/35',
    spotlightRgba: 'rgba(249, 147, 202, 0.28)',
  },
];

export const BUDDY_CHARMS: { id: BuddyCharmId; label: string }[] = [
  { id: 'star', label: 'Firefly' },
  { id: 'trophy', label: 'Trophy' },
  { id: 'beaker', label: 'Science' },
  { id: 'palette', label: 'Arts' },
  { id: 'none', label: 'None' },
];

export const DEFAULT_CHARACTER_LOOK: CharacterLook = {
  style: 'girl',
  outfitId: 'girl-sit',
  charm: 'star',
  aura: 'lavender',
};

export function getBuddyPreset(outfitId: BuddyOutfitId, style: CharacterStyle): BuddyOutfitPreset {
  return (
    BUDDY_OUTFITS.find((item) => item.id === outfitId) ??
    BUDDY_OUTFITS.find((item) => item.style === style) ??
    BUDDY_OUTFITS[0]
  );
}

export const SUBJECT_META: Record<
  SubjectKey,
  {
    label: string;
    bannerTitle: string;
    bannerClass: string;
    description: string;
    heroImage: string;
    heroCharacterName: string;
  }
> = {
  stories: {
    label: 'Stories',
    bannerTitle: 'Kids Learning Quest · World Tales',
    bannerClass: 'clay-banner-violet text-white',
    description: '15 upper-elementary folktales, quests & world literature (5 per grade).',
    heroImage: GNOSIS_IMAGES.storiesHero,
    heroCharacterName: 'Zara & Leo · Storytellers',
  },
  math: {
    label: 'Math',
    bannerTitle: 'Hands-On Lumo Math Studio',
    bannerClass: 'clay-banner-mint text-white',
    description: '27 math lessons — Grade 3, Grade 4 & Grade 5 each with 3 Basics, 3 Numbers & 3 Shapes.',
    heroImage: GNOSIS_IMAGES.mathHero,
    heroCharacterName: 'Kofi & Zara · Math Guides',
  },
  science: {
    label: 'Science',
    bannerTitle: 'Cosmic & Earth Science Discovery Lab',
    bannerClass: 'clay-banner-sky text-white',
    description: '15 astronomy, botany, matter, weather, geology & biology labs (5 per grade).',
    heroImage: GNOSIS_IMAGES.scienceHero,
    heroCharacterName: 'Maya & Leo · Science Explorers',
  },
  arts: {
    label: 'Arts',
    bannerTitle: 'Lumo Atelier & Creative Studio',
    bannerClass: 'clay-banner-coral text-white',
    description: '15 color, mosaic, pottery, watercolor, architecture & animation studios (5 per grade).',
    heroImage: GNOSIS_IMAGES.artsHero,
    heroCharacterName: 'Zara & Leo · Atelier Artists',
  },
};

// All 72 lessons (15 Stories + 27 Math + 15 Science + 15 Arts across Grades 3–5).
// Every lesson starts cleanly at 0 completed steps out of its exact interactive step count (storyPages + questions = 5).
export const LESSONS_CATALOG: LessonItem[] = [
  ...STORIES_LESSONS,
  ...MATH_LESSONS,
  ...SCIENCE_LESSONS,
  ...ARTS_LESSONS,
].map((lesson) => {
  const actualSteps = (lesson.storyPages?.length ?? 0) + lesson.questions.length;
  return {
    ...lesson,
    completedSteps: 0,
    totalSteps: actualSteps,
  };
});

export const BADGES_CATALOG: BadgeItem[] = [
  {
    id: 'first-steps',
    title: 'First Steps',
    description: 'Completed your very first discovery quest in Lumo!',
    tileStyle: 'blue',
    iconName: 'footprint',
    requirementText: 'Complete 1 lesson',
  },
  {
    id: 'math-genius',
    title: 'Golden Bead Pro',
    description: 'Mastered place value, arrays, fractions, and geometry challenges.',
    tileStyle: 'orange',
    iconText: '123',
    requirementText: 'Complete 15 math steps',
  },
  {
    id: 'science-star',
    title: 'Cosmic Scientist',
    description: 'Explored astronomy, botany, Earth layers, and physics labs.',
    tileStyle: 'green',
    iconName: 'science',
    requirementText: 'Complete 1 Science lab',
  },
  {
    id: 'story-lover',
    title: 'Great Storyteller',
    description: 'Completed a world folktale, history quest, or story mystery.',
    tileStyle: 'pink',
    iconName: 'book',
    requirementText: 'Complete 1 Story lesson',
  },
  {
    id: 'streak-hero',
    title: 'Quest Champion',
    description: 'Kept your curiosity shining across multiple Lumo lessons!',
    tileStyle: 'purple',
    iconName: 'flame',
    requirementText: 'Complete 3 lessons',
  },
  {
    id: 'pattern-pro',
    title: 'Atelier Master',
    description: 'Completed Grade 5 logic sequences and pattern studio challenges.',
    tileStyle: 'blue',
    iconName: 'star',
    requirementText: 'Finish Number Sequences (5 / 5)',
  },
];

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Welcome to Lumo!',
    message: '72 interactive lessons across Stories, Math, Science & Arts are ready — every quest starts fresh at 0/5 steps.',
    timeAgo: 'Just now',
    read: false,
  },
  {
    id: 'n2',
    title: 'Daily Goal Ready',
    message: 'Complete 5 lessons today to fill your Daily Goal star and earn Gold Coins!',
    timeAgo: 'Just now',
    read: false,
  },
  {
    id: 'n3',
    title: 'Weekly Challenge',
    message: 'Finish 10 lessons this week to unlock the Mystery Gift Box.',
    timeAgo: 'Just now',
    read: true,
  },
];

const INITIAL_PROGRESS_MAP: Record<string, number> = Object.fromEntries(
  LESSONS_CATALOG.map((lesson) => [lesson.id, 0])
);

export const INITIAL_GNOSIS_STATE: GnosisProgressState = {
  studentName: 'Friend',
  grade: 3,
  level: 1,
  levelTitle: 'Kids Learning Quest',
  coins: 0,
  dailyGoalCompleted: 0,
  dailyGoalTarget: 5,
  totalLessonsCompleted: 0,
  streakDays: 1,
  weeklyChallengeCompleted: 0,
  weeklyChallengeTarget: 10,
  lessonProgress: INITIAL_PROGRESS_MAP,
  unlockedBadgeIds: [],
  favoriteSubject: 'science',
  characterLook: DEFAULT_CHARACTER_LOOK,
  hasChosenAvatar: false,
  avatarLocked: false,
  notifications: INITIAL_NOTIFICATIONS,
  supporterReceipts: [],
  parentPass: null,
};
