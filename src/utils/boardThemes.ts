import { GNOSIS_IMAGES } from '../data/lumoData';
import { GradeLevel, SubjectKey } from '../types/lumo';

interface SubjectBoardTheme {
  columnSurface: string;
  sidebarCardSurface: string;
  secondaryCardSurface: string;
  insetSurface: string;
  cardSurface: string;
  iconWellSurface: string;
  dockTileSurface: string;
  dockIconWell: string;
  dockSubText: string;
  activeTabClass: string;
  countBadgeClass: string;
  accentText: string;
  progressTrack: string;
  progressFill: string;
  ctaCircleClass: string;
}

export const SUBJECT_BOARD_THEMES: Record<SubjectKey, SubjectBoardTheme> = {
  stories: {
    columnSurface:
      'bg-[#2C1810]/58 backdrop-blur-xl border-[#FF9E70]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    sidebarCardSurface:
      'bg-[#2C1810]/60 backdrop-blur-xl border-[#FF9E70]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    secondaryCardSurface:
      'bg-[#2B1522]/60 backdrop-blur-xl border-[#F88BC2]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    insetSurface: 'bg-[#170C07]/50 backdrop-blur-md border-[#FF9E70]/28',
    cardSurface:
      'bg-[#24130C]/58 backdrop-blur-xl border-[#FF9E70]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#331B12]/72 hover:border-[#FFB288]/60',
    iconWellSurface: 'bg-[#FF8C58]/20 backdrop-blur-md border-[#FFAA80]/40',
    dockTileSurface:
      'bg-[#2A160E]/55 backdrop-blur-lg border-[#FF9E70]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#3A1F14]/70 hover:border-[#FFB48E]/60',
    dockIconWell: 'bg-[#FF8E5B]/22 border-[#FFAE87]/42',
    dockSubText: 'text-[#FFC1A1]',
    activeTabClass:
      'bg-[#EE724D]/82 backdrop-blur-lg border-[#FFC0AC]/55 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]',
    countBadgeClass: 'text-[#FFC1A1]',
    accentText: 'text-[#FFC1A1]',
    progressTrack: 'bg-white/12 border-[#FF9E70]/25',
    progressFill: 'bg-[#FF9266]',
    ctaCircleClass: 'bg-[#EE724D]/85 border-[#FFBA9F]/55 text-white',
  },
  math: {
    columnSurface:
      'bg-[#0E2036]/58 backdrop-blur-xl border-[#6BBBFF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    sidebarCardSurface:
      'bg-[#0E2036]/60 backdrop-blur-xl border-[#6BBBFF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    secondaryCardSurface:
      'bg-[#261E0C]/60 backdrop-blur-xl border-[#FFCB5C]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    insetSurface: 'bg-[#081322]/50 backdrop-blur-md border-[#6BBBFF]/28',
    cardSurface:
      'bg-[#0B1A2C]/58 backdrop-blur-xl border-[#6BBBFF]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#132945]/72 hover:border-[#8FD0FF]/60',
    iconWellSurface: 'bg-[#4BA5FA]/20 backdrop-blur-md border-[#88CAFF]/40',
    dockTileSurface:
      'bg-[#0D1E33]/55 backdrop-blur-lg border-[#6BBBFF]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#152E4D]/70 hover:border-[#94D2FF]/60',
    dockIconWell: 'bg-[#4BA5FA]/22 border-[#8ACAFF]/42',
    dockSubText: 'text-[#A3D6FF]',
    activeTabClass:
      'bg-[#3C95EC]/82 backdrop-blur-lg border-[#B5DEFF]/55 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]',
    countBadgeClass: 'text-[#A3D6FF]',
    accentText: 'text-[#A3D6FF]',
    progressTrack: 'bg-white/12 border-[#6BBBFF]/25',
    progressFill: 'bg-[#5CB3FF]',
    ctaCircleClass: 'bg-[#3C95EC]/85 border-[#A5D7FF]/55 text-white',
  },
  science: {
    columnSurface:
      'bg-[#0C2521]/58 backdrop-blur-xl border-[#5CE0CC]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    sidebarCardSurface:
      'bg-[#0C2521]/60 backdrop-blur-xl border-[#5CE0CC]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    secondaryCardSurface:
      'bg-[#0E2036]/60 backdrop-blur-xl border-[#6BBBFF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    insetSurface: 'bg-[#061513]/50 backdrop-blur-md border-[#5CE0CC]/28',
    cardSurface:
      'bg-[#091E1A]/58 backdrop-blur-xl border-[#5CE0CC]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#102E29]/72 hover:border-[#85F2E1]/60',
    iconWellSurface: 'bg-[#3CCBB6]/20 backdrop-blur-md border-[#7CECD9]/40',
    dockTileSurface:
      'bg-[#0B231F]/55 backdrop-blur-lg border-[#5CE0CC]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#12352F]/70 hover:border-[#88F2E2]/60',
    dockIconWell: 'bg-[#3CCBB6]/22 border-[#7FEEDB]/42',
    dockSubText: 'text-[#93F5E6]',
    activeTabClass:
      'bg-[#2BB39F]/82 backdrop-blur-lg border-[#AEF8EB]/55 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]',
    countBadgeClass: 'text-[#93F5E6]',
    accentText: 'text-[#93F5E6]',
    progressTrack: 'bg-white/12 border-[#5CE0CC]/25',
    progressFill: 'bg-[#4ADAC4]',
    ctaCircleClass: 'bg-[#2BB39F]/85 border-[#9BF4E5]/55 text-white',
  },
  arts: {
    columnSurface:
      'bg-[#2A1220]/58 backdrop-blur-xl border-[#FA85C4]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    sidebarCardSurface:
      'bg-[#2A1220]/60 backdrop-blur-xl border-[#FA85C4]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    secondaryCardSurface:
      'bg-[#261E0C]/60 backdrop-blur-xl border-[#FFCB5C]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
    insetSurface: 'bg-[#170911]/50 backdrop-blur-md border-[#FA85C4]/28',
    cardSurface:
      'bg-[#220E19]/58 backdrop-blur-xl border-[#FA85C4]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#321526]/72 hover:border-[#FFABD9]/60',
    iconWellSurface: 'bg-[#F068B0]/20 backdrop-blur-md border-[#FFA3D4]/40',
    dockTileSurface:
      'bg-[#27101D]/55 backdrop-blur-lg border-[#FA85C4]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#38172B]/70 hover:border-[#FFAFDB]/60',
    dockIconWell: 'bg-[#F068B0]/22 border-[#FFA5D5]/42',
    dockSubText: 'text-[#FFB8DF]',
    activeTabClass:
      'bg-[#E4579B]/82 backdrop-blur-lg border-[#FFC2E2]/55 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]',
    countBadgeClass: 'text-[#FFB8DF]',
    accentText: 'text-[#FFB8DF]',
    progressTrack: 'bg-white/12 border-[#FA85C4]/25',
    progressFill: 'bg-[#F77BB9]',
    ctaCircleClass: 'bg-[#E4579B]/85 border-[#FFB8DF]/55 text-white',
  },
};

interface RecommendedSpec {
  lessonId: string;
  subject: SubjectKey;
  image: string;
  alt: string;
}

export const RECOMMENDED_BY_GRADE: Record<GradeLevel, RecommendedSpec[]> = {
  3: [
    {
      lessonId: 'anansi-wisdom-pot',
      subject: 'stories',
      image: GNOSIS_IMAGES.storiesHero,
      alt: 'Realistic 3D kids gathered around colorful storybooks in a warm reading nook',
    },
    {
      lessonId: 'place-value-beads',
      subject: 'math',
      image: GNOSIS_IMAGES.mathHero,
      alt: 'Realistic 3D kids exploring Montessori golden beads and place value blocks',
    },
    {
      lessonId: 'space-explorer',
      subject: 'science',
      image: GNOSIS_IMAGES.spaceAstronaut,
      alt: 'Realistic 3D astronaut floating in outer space surrounded by ringed planets, Earth, and starry galaxies',
    },
    {
      lessonId: 'geometric-mosaics',
      subject: 'arts',
      image: GNOSIS_IMAGES.artsHero,
      alt: 'Realistic 3D kid artists painting a color wheel, arranging geometric tile mosaics, and sculpting pottery',
    },
  ],
  4: [
    {
      lessonId: 'baobab-storyteller',
      subject: 'stories',
      image: GNOSIS_IMAGES.storyBaobabDrum,
      alt: 'Warm 3D storybook diorama of a grand baobab tree and West African talking drum',
    },
    {
      lessonId: 'fractions-skittles',
      subject: 'math',
      image: GNOSIS_IMAGES.mathFractionInsets,
      alt: 'Realistic 3D colorful Montessori fraction circle insets arranged on a sunlit studio desk',
    },
    {
      lessonId: 'water-cycle-rivers',
      subject: 'science',
      image: GNOSIS_IMAGES.scienceHero,
      alt: 'Realistic 3D science explorers investigating rivers, clouds, and Earth systems',
    },
    {
      lessonId: 'clay-pottery-craft',
      subject: 'arts',
      image: GNOSIS_IMAGES.artsTerracottaPottery,
      alt: 'Hand-sculpted 3D terracotta clay coil pottery and geometric patterns in an art studio',
    },
  ],
  5: [
    {
      lessonId: 'timbuktu-manuscripts',
      subject: 'stories',
      image: GNOSIS_IMAGES.storyTimbuktuLibrary,
      alt: 'Illuminated 3D diorama of ancient Timbuktu libraries and golden scholar manuscripts',
    },
    {
      lessonId: 'shapes-around-us',
      subject: 'math',
      image: GNOSIS_IMAGES.realMathShapes,
      alt: 'Realistic 3D colorful geometry models, polygons, and measuring protractors',
    },
    {
      lessonId: 'volcanoes-plate-tectonics',
      subject: 'science',
      image: GNOSIS_IMAGES.scienceVolcanoPlates,
      alt: 'Realistic 3D cross-section volcano model and shifting tectonic Earth plates',
    },
    {
      lessonId: 'architecture-arches-domes',
      subject: 'arts',
      image: GNOSIS_IMAGES.artStudio,
      alt: 'Sunlit 3D atelier workshop with creative architecture arches and studio sculptures',
    },
  ],
};

export function getGradeButtonClass(grade: GradeLevel, active: boolean): string {
  switch (grade) {
    case 3:
      return active ? 'grade-btn-3-active' : 'grade-btn-3-idle';
    case 4:
      return active ? 'grade-btn-4-active' : 'grade-btn-4-idle';
    case 5:
      return active ? 'grade-btn-5-active' : 'grade-btn-5-idle';
  }
}
