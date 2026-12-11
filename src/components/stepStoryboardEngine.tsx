import { ReactNode } from 'react';
import { LessonItem, LessonQuestion, SubjectKey } from '../types/lumo';

interface StepSceneSpec {
  lesson: LessonItem;
  stepIndex: number; // 0..4 across chapters and quiz steps
  stepKind: 'story' | 'quiz';
  stepTitle?: string;
  stepTopicText?: string;
  visualItems?: LessonQuestion['visualItems'];
}

interface RenderedStepArtwork {
  bgClass: string;
  sceneLabel: string;
  svg: ReactNode;
}

interface PaletteStop {
  skyTop: string;
  skyBottom: string;
  ground: string;
  accent: string;
  secondary: string;
  ink: string;
  bgClass: string;
}

const STEP_LIGHTING_THEMES: Record<SubjectKey, PaletteStop[]> = {
  stories: [
    {
      skyTop: '#FFF1D6',
      skyBottom: '#FAD2A4',
      ground: '#6CC27D',
      accent: '#EC734F',
      secondary: '#7C65FF',
      ink: '#241F3B',
      bgClass: 'bg-[#FFF3DC]',
    },
    {
      skyTop: '#DCF5FF',
      skyBottom: '#FCE8D5',
      ground: '#59B87A',
      accent: '#F59E2D',
      secondary: '#4DC4B2',
      ink: '#241F3B',
      bgClass: 'bg-[#E5F6FF]',
    },
    {
      skyTop: '#243572',
      skyBottom: '#5E72C4',
      ground: '#346EA8',
      accent: '#FFE066',
      secondary: '#7CE7FF',
      ink: '#FFFFFF',
      bgClass: 'bg-[#243572]',
    },
    {
      skyTop: '#FFE3EE',
      skyBottom: '#FFF6DB',
      ground: '#7AC994',
      accent: '#F472B6',
      secondary: '#7C65FF',
      ink: '#241F3B',
      bgClass: 'bg-[#FFEAF2]',
    },
    {
      skyTop: '#EAF7EA',
      skyBottom: '#FFF0C8',
      ground: '#55AD6B',
      accent: '#2D9C6F',
      secondary: '#F8B638',
      ink: '#241F3B',
      bgClass: 'bg-[#ECF8EC]',
    },
  ],
  math: [
    {
      skyTop: '#EDF6FF',
      skyBottom: '#DCEEFF',
      ground: '#D6E8FA',
      accent: '#3B97EE',
      secondary: '#F8B638',
      ink: '#1E2C4A',
      bgClass: 'bg-[#EDF6FF]',
    },
    {
      skyTop: '#EAFBF6',
      skyBottom: '#D6F5EB',
      ground: '#C9EBDD',
      accent: '#2BB39F',
      secondary: '#7C65FF',
      ink: '#1C3530',
      bgClass: 'bg-[#EAFBF6]',
    },
    {
      skyTop: '#FFF8E8',
      skyBottom: '#FFEDC9',
      ground: '#F7DFB4',
      accent: '#EE9424',
      secondary: '#56A8F5',
      ink: '#2D2414',
      bgClass: 'bg-[#FFF8E8]',
    },
    {
      skyTop: '#F3EFFF',
      skyBottom: '#E6DFFF',
      ground: '#D8CEFA',
      accent: '#7C65FF',
      secondary: '#4AC97E',
      ink: '#241F3B',
      bgClass: 'bg-[#F3EFFF]',
    },
    {
      skyTop: '#FFF1F7',
      skyBottom: '#FFE1EE',
      ground: '#F8CFE1',
      accent: '#E5589B',
      secondary: '#3B97EE',
      ink: '#311B28',
      bgClass: 'bg-[#FFF1F7]',
    },
  ],
  science: [
    {
      skyTop: '#DDF3FF',
      skyBottom: '#EFFBFF',
      ground: '#63C382',
      accent: '#2B9FD9',
      secondary: '#F8B638',
      ink: '#1A2D42',
      bgClass: 'bg-[#E3F5FF]',
    },
    {
      skyTop: '#1A2454',
      skyBottom: '#324B96',
      ground: '#263878',
      accent: '#FFE066',
      secondary: '#6CD9FF',
      ink: '#FFFFFF',
      bgClass: 'bg-[#1D285C]',
    },
    {
      skyTop: '#E8FAF4',
      skyBottom: '#D7F5EA',
      ground: '#5CC084',
      accent: '#1F9E89',
      secondary: '#F472B6',
      ink: '#1A332D',
      bgClass: 'bg-[#E8FAF4]',
    },
    {
      skyTop: '#FFF2DC',
      skyBottom: '#FFE4BA',
      ground: '#C78A52',
      accent: '#E8683C',
      secondary: '#3FA7EB',
      ink: '#2F1F14',
      bgClass: 'bg-[#FFF2DC]',
    },
    {
      skyTop: '#EDF1FF',
      skyBottom: '#DCE5FF',
      ground: '#7F91D6',
      accent: '#6356E5',
      secondary: '#4DC4B2',
      ink: '#1F2347',
      bgClass: 'bg-[#EDF1FF]',
    },
  ],
  arts: [
    {
      skyTop: '#FFF3EC',
      skyBottom: '#FFE4D6',
      ground: '#F3D2BA',
      accent: '#EC734F',
      secondary: '#56A8F5',
      ink: '#2D1E18',
      bgClass: 'bg-[#FFF3EC]',
    },
    {
      skyTop: '#FFF0F7',
      skyBottom: '#FFE0EF',
      ground: '#F3C7DB',
      accent: '#E5589B',
      secondary: '#F8B638',
      ink: '#311A28',
      bgClass: 'bg-[#FFF0F7]',
    },
    {
      skyTop: '#EDF6FF',
      skyBottom: '#DCEEFF',
      ground: '#8CC4EC',
      accent: '#3B97EE',
      secondary: '#EC734F',
      ink: '#1E2C4A',
      bgClass: 'bg-[#EDF6FF]',
    },
    {
      skyTop: '#FAF2DF',
      skyBottom: '#F5E5C2',
      ground: '#E2C38E',
      accent: '#C97B36',
      secondary: '#4DC4B2',
      ink: '#2D2114',
      bgClass: 'bg-[#FAF2DF]',
    },
    {
      skyTop: '#2A224A',
      skyBottom: '#433772',
      ground: '#342A5B',
      accent: '#FFD966',
      secondary: '#F472B6',
      ink: '#FFFFFF',
      bgClass: 'bg-[#2A224A]',
    },
  ],
};

function hasWord(corpus: string, ...terms: string[]): boolean {
  return terms.some((t) => corpus.includes(t));
}

function buildStepCorpus(spec: StepSceneSpec): string {
  return [
    spec.lesson.id,
    spec.lesson.title,
    spec.stepTitle ?? '',
    spec.stepTopicText ?? '',
  ]
    .join(' ')
    .toLowerCase();
}

/* ============================================================================
   STORIES STEP TOPIC DIORAMAS
   ============================================================================ */
function renderStoriesStepSvg(spec: StepSceneSpec): RenderedStepArtwork | null {
  const { lesson, stepIndex } = spec;
  const c = buildStepCorpus(spec);

  // Rainforest canopy & ecology
  if (lesson.id === 'jungle-adventure') {
    if (stepIndex !== 0 && hasWord(c, 'bromeliad', 'rainwater', 'sky pond', 'frog', 'cup-shaped')) {
      return {
        bgClass: 'bg-[#DDF6EC]',
        sceneLabel: 'Bromeliad Sky Pond',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#DDF6EC" />
            <circle cx="540" cy="54" r="30" fill="#FFE066" />
            {/* Canopy branch & hanging vines */}
            <path d="M0 198 Q180 162 420 192 T640 176 L640 260 L0 260 Z" fill="#59B87A" />
            <path d="M110 0 Q126 70 96 130 M504 0 Q488 64 516 122" stroke="#3B935B" strokeWidth="7" fill="none" strokeLinecap="round" />
            {/* Giant Bromeliad Cup Leaf holding sky water */}
            <path d="M180 184 Q205 110 278 134 Q320 90 362 134 Q435 110 460 184 Q320 218 180 184 Z" fill="#3FA665" />
            <path d="M228 164 Q320 132 412 164 Q320 196 228 164 Z" fill="#68CEF5" />
            {/* Raindrops splashing into cup leaf */}
            <g fill="#42B5EE">
              <path d="M294 64 Q302 82 294 90 Q286 82 294 64 Z" />
              <path d="M342 46 Q350 64 342 72 Q334 64 342 46 Z" />
              <path d="M318 88 Q326 104 318 112 Q310 104 318 88 Z" />
            </g>
            {/* Emerald tree frog */}
            <ellipse cx="388" cy="134" rx="22" ry="16" fill="#7AD957" />
            <circle cx="378" cy="120" r="6" fill="#FFFFFF" />
            <circle cx="378" cy="120" r="3" fill="#241F3B" />
            <circle cx="394" cy="120" r="6" fill="#FFFFFF" />
            <circle cx="394" cy="120" r="3" fill="#241F3B" />
          </svg>
        ),
      };
    }
    if (stepIndex !== 0 && hasWord(c, '6%', 'land surface', 'species')) {
      return {
        bgClass: 'bg-[#E4F7FF]',
        sceneLabel: 'Rainforests on Earth',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#E4F7FF" />
            {/* Planet Earth showing lush equatorial rainforest belt */}
            <circle cx="228" cy="130" r="88" fill="#46A2EB" />
            <path d="M168 92 Q212 72 252 104 Q284 128 242 158 Q194 176 164 140 Z" fill="#5AC97E" />
            <path d="M148 124 H308" stroke="#2B9348" strokeWidth="18" strokeLinecap="round" opacity="0.88" />
            {/* Visual biodiversity gauge card */}
            <rect x="358" y="64" width="214" height="132" rx="24" fill="#FFFFFF" stroke="#B6E4CC" strokeWidth="3" />
            <rect x="382" y="92" width="166" height="24" rx="12" fill="#E2F2E9" />
            <rect x="382" y="92" width="32" height="24" rx="12" fill="#2D9C6F" />
            <text x="465" y="148" textAnchor="middle" fill="#1F6F50" fontSize="18" fontWeight="700" fontFamily="Fredoka, sans-serif">
              Tropical Belt
            </text>
            <text x="465" y="174" textAnchor="middle" fill="#5D6850" fontSize="14" fontWeight="700" fontFamily="Fredoka, sans-serif">
              Rich in Life
            </text>
          </svg>
        ),
      };
    }
    // Step 1 or Emergent / Four layers
    return {
      bgClass: 'bg-[#E5F7E8]',
      sceneLabel: 'Four Rainforest Layers',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#E5F7E8" />
          {/* Clouds & Emergent tallest crown */}
          <g fill="#FFFFFF" opacity="0.9">
            <rect x="70" y="34" width="110" height="26" rx="13" />
            <circle cx="110" cy="34" r="18" />
          </g>
          {/* 4 Distinct Layer Bands */}
          <rect x="0" y="210" width="640" height="50" fill="#6E4F37" />
          <rect x="0" y="158" width="640" height="56" fill="#4FA368" />
          <rect x="0" y="96" width="640" height="66" fill="#68C37E" />
          {/* Giant Emergent Tree piercing into clouds */}
          <rect x="294" y="62" width="38" height="198" rx="10" fill="#8C5932" />
          <circle cx="313" cy="58" r="46" fill="#2E8B57" />
          <circle cx="272" cy="74" r="30" fill="#3BA469" />
          <circle cx="354" cy="74" r="30" fill="#3BA469" />
          {/* Canopy trees & understory fern */}
          <circle cx="146" cy="126" r="42" fill="#47B570" />
          <circle cx="486" cy="122" r="44" fill="#47B570" />
          {/* Toucan silhouette on canopy */}
          <ellipse cx="164" cy="108" rx="14" ry="18" fill="#241F3B" />
          <path d="M174 102 Q204 96 206 112 Q184 114 174 110 Z" fill="#F8B638" />
          {/* Layer markers */}
          {[
            { y: 54, label: '4 · Top' },
            { y: 118, label: '3 · Canopy' },
            { y: 178, label: '2 · Understory' },
            { y: 234, label: '1 · Floor' },
          ].map((m) => (
            <g key={m.label}>
              <rect x="488" y={m.y - 14} width="124" height="22" rx="11" fill="#FFFFFF" opacity="0.92" />
              <text x="550" y={m.y + 1} textAnchor="middle" fill="#232B18" fontSize="11" fontWeight="700" fontFamily="Fredoka, sans-serif">
                {m.label}
              </text>
            </g>
          ))}
        </svg>
      ),
    };
  }

  // Dinosaurs & Timeline of Life
  if (lesson.id === 'dino-world') {
    if (hasWord(c, 'footprint', 'stone', 'fossil', 'palentolog', 'mud', 'preserve')) {
      return {
        bgClass: 'bg-[#FFF3DE]',
        sceneLabel: 'Fossils in Stone',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF3DE" />
            {/* Sedimentary rock layers */}
            <rect x="0" y="176" width="640" height="84" fill="#D9A066" />
            <rect x="0" y="212" width="640" height="48" fill="#B87D4B" />
            {/* Sandstone Slab with 3-toed Dino Footprint */}
            <rect x="116" y="48" width="210" height="156" rx="28" fill="#E9C394" stroke="#B88753" strokeWidth="4" />
            <g fill="#9C6538">
              <ellipse cx="221" cy="148" rx="28" ry="22" />
              <path d="M180 124 L164 78 L194 114 Z" />
              <path d="M221 118 L221 66 L236 118 Z" />
              <path d="M262 124 L278 78 L248 114 Z" />
            </g>
            {/* Paleontologist magnifying glass & brush */}
            <circle cx="454" cy="112" r="46" fill="#E4F5FF" stroke="#7C65FF" strokeWidth="8" />
            <line x1="486" y1="146" x2="538" y2="198" stroke="#8C5932" strokeWidth="14" strokeLinecap="round" />
            <path d="M432 104 Q454 88 476 108" fill="none" stroke="#80C8F5" strokeWidth="5" strokeLinecap="round" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#E8F8EC]',
      sceneLabel: stepIndex === 0 ? 'Timeline of Life' : 'Mesozoic Era',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#E8F8EC" />
          <path d="M0 176 Q220 144 440 176 T640 162 L640 260 L0 260 Z" fill="#74CA84" />
          {/* Montessori Timeline Ribbon */}
          <rect x="64" y="42" width="512" height="32" rx="16" fill="#FFFFFF" stroke="#BBE2C6" strokeWidth="3" />
          <rect x="74" y="50" width="136" height="16" rx="8" fill="#8C99AE" />
          <rect x="218" y="50" width="196" height="16" rx="8" fill="#4DC4B2" />
          <rect x="422" y="50" width="144" height="16" rx="8" fill="#F8B638" />
          {/* Friendly long-neck dino & fern */}
          <ellipse cx="326" cy="176" rx="64" ry="34" fill="#49B475" />
          <path d="M276 168 Q250 112 224 102 Q204 94 198 112 Q216 122 246 172 Z" fill="#49B475" />
          <rect x="290" y="196" width="16" height="34" rx="6" fill="#3B9B62" />
          <rect x="348" y="196" width="16" height="34" rx="6" fill="#3B9B62" />
          {/* Prehistoric volcano & ferns */}
          <polygon points="468,180 526,96 584,180" fill="#9E7354" />
          <circle cx="526" cy="84" r="14" fill="#FF9666" opacity="0.7" />
        </svg>
      ),
    };
  }

  // Aesop Fables
  if (lesson.id === 'fables-wisdom') {
    if (hasWord(c, 'crow', 'pitcher', 'pebble', 'thirsty', 'water')) {
      return {
        bgClass: 'bg-[#E2F4FF]',
        sceneLabel: 'The Crow & the Pitcher',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#E2F4FF" />
            <rect y="196" width="640" height="64" fill="#77C983" />
            {/* Large Clay Water Pitcher with pebbles raising the water level */}
            <ellipse cx="336" cy="164" rx="54" ry="62" fill="#D97B48" />
            <rect x="308" y="88" width="56" height="32" rx="10" fill="#C26435" />
            <ellipse cx="336" cy="92" rx="34" ry="9" fill="#5BBDF0" />
            {/* Rising pebbles & water splash */}
            <circle cx="318" cy="196" r="11" fill="#8D99AE" />
            <circle cx="344" cy="200" r="12" fill="#A5B0C4" />
            <circle cx="332" cy="176" r="10" fill="#7C889E" />
            <circle cx="294" cy="56" r="8" fill="#8D99AE" />
            {/* Clever black crow dropping pebble */}
            <ellipse cx="234" cy="74" rx="34" ry="20" fill="#2B3042" />
            <circle cx="266" cy="64" r="14" fill="#2B3042" />
            <polygon points="278,62 302,68 278,74" fill="#F8B638" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFF5DC]',
      sceneLabel: 'Steady Steps Race',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF5DC" />
          <path d="M0 176 Q180 132 360 170 T640 156 L640 260 L0 260 Z" fill="#83CF89" />
          <path d="M40 246 Q210 198 340 192 T590 158" fill="none" stroke="#F5DFB0" strokeWidth="30" strokeLinecap="round" />
          {/* Checkered Finish Banner */}
          <line x1="538" y1="74" x2="538" y2="178" stroke="#6E4726" strokeWidth="7" strokeLinecap="round" />
          <rect x="466" y="74" width="72" height="38" rx="6" fill="#EC734F" />
          {/* Friendly Tortoise steadily advancing */}
          <path d="M244 196 A44 36 0 0 1 332 196 Z" fill="#3FA665" />
          <circle cx="344" cy="186" r="12" fill="#7AD957" />
          <circle cx="264" cy="202" r="8" fill="#7AD957" />
          <circle cx="312" cy="202" r="8" fill="#7AD957" />
        </svg>
      ),
    };
  }

  // Anansi & Pot of Wisdom
  if (lesson.id === 'anansi-wisdom-pot') {
    if (hasWord(c, 'share', 'everyone', 'shatter', 'scatter', 'tree') && stepIndex >= 1) {
      return {
        bgClass: 'bg-[#FFF1D2]',
        sceneLabel: 'Wisdom Shared Everywhere',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF1D2" />
            <path d="M0 184 Q180 154 360 182 T640 170 L640 260 L0 260 Z" fill="#6BBF70" />
            <rect x="288" y="28" width="64" height="232" rx="18" fill="#9E6238" />
            {/* Golden wisdom stars floating freely to everyone */}
            {[
              [120, 72],
              [194, 114],
              [224, 56],
              [426, 62],
              [484, 108],
              [540, 74],
            ].map(([sx, sy], i) => (
              <circle key={i} cx={sx} cy={sy} r="14" fill="#FFD166" stroke="#EE9424" strokeWidth="3" />
            ))}
            {/* Open glowing clay pot below */}
            <ellipse cx="436" cy="184" rx="44" ry="30" fill="#D97B48" />
            <ellipse cx="436" cy="158" rx="28" ry="9" fill="#FFE066" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFE8B5]',
      sceneLabel: 'Pot of Wisdom & Web',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFE8B5" />
          <path d="M0 184 Q160 154 320 180 T640 170 L640 260 L0 260 Z" fill="#6BBF70" />
          <rect x="288" y="34" width="64" height="226" rx="20" fill="#9E6238" />
          <g stroke="#FFFFFF" strokeWidth="2.4" opacity="0.88" fill="none">
            <circle cx="150" cy="94" r="54" />
            <circle cx="150" cy="94" r="34" />
            <line x1="96" y1="94" x2="204" y2="94" />
            <line x1="150" y1="40" x2="150" y2="148" />
          </g>
          <ellipse cx="446" cy="176" rx="46" ry="38" fill="#D97B48" />
          <ellipse cx="446" cy="144" rx="28" ry="10" fill="#FFE066" />
          <circle cx="446" cy="116" r="8" fill="#FFF3B0" />
          <circle cx="422" cy="126" r="5" fill="#FFF3B0" />
          <circle cx="472" cy="124" r="6" fill="#FFF3B0" />
        </svg>
      ),
    };
  }

  // Acorn to Oak Tree
  if (lesson.id === 'seed-to-forest-tale') {
    if (hasWord(c, 'root', 'sprout', 'spring', 'downward', 'autumn', 'soil')) {
      return {
        bgClass: 'bg-[#E2F6E7]',
        sceneLabel: 'Sprouting Root & Soil',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="148" fill="#E2F6E7" />
            <rect y="148" width="640" height="112" fill="#8C6239" />
            {/* Acorn underground pushing root downward & sprout upward */}
            <ellipse cx="320" cy="146" rx="26" ry="20" fill="#C98A4B" />
            <path d="M294 140 Q320 116 346 140 Z" fill="#7D4E28" />
            <path d="M320 164 Q322 204 294 236 M320 184 Q344 210 364 234" stroke="#F6E5B8" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M320 126 Q320 82 296 72 M320 126 Q324 84 348 72" stroke="#4AC97E" strokeWidth="7" strokeLinecap="round" fill="none" />
            {/* Fallen autumn leaves enriching forest soil */}
            <ellipse cx="144" cy="146" rx="22" ry="9" fill="#EC734F" />
            <ellipse cx="494" cy="146" rx="24" ry="9" fill="#F8B638" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#DCF4E4]',
      sceneLabel: 'Mighty Oak Canopy',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#DCF4E4" />
          <path d="M0 194 Q200 174 420 198 T640 186 L640 260 L0 260 Z" fill="#6BCB85" />
          <rect x="296" y="74" width="44" height="140" rx="14" fill="#85522B" />
          <circle cx="318" cy="74" r="64" fill="#3FA665" />
          <circle cx="262" cy="96" r="42" fill="#4DC479" />
          <circle cx="374" cy="96" r="42" fill="#4DC479" />
          <circle cx="142" cy="156" r="24" fill="#5AC97E" />
          <circle cx="496" cy="148" r="28" fill="#5AC97E" />
        </svg>
      ),
    };
  }

  // Baobab & Talking Drum
  if (lesson.id === 'baobab-storyteller') {
    if (hasWord(c, 'drum', 'pitch', 'tension', 'cord', 'griot', 'music')) {
      return {
        bgClass: 'bg-[#FFF0D8]',
        sceneLabel: 'Talking Drum & Sound',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF0D8" />
            <rect y="196" width="640" height="64" fill="#E3AD6B" />
            {/* Hourglass Talking Drum with tension cords */}
            <path d="M248 56 Q300 130 248 204 H392 Q340 130 392 56 Z" fill="#C26D38" stroke="#8C481E" strokeWidth="4" />
            <ellipse cx="320" cy="56" rx="72" ry="14" fill="#FFE6B3" stroke="#8C481E" strokeWidth="3" />
            <ellipse cx="320" cy="204" rx="72" ry="14" fill="#FFE6B3" stroke="#8C481E" strokeWidth="3" />
            {[262, 290, 320, 350, 378].map((x) => (
              <line key={x} x1={x} y1="66" x2={x} y2="194" stroke="#FFF2CC" strokeWidth="4" />
            ))}
            {/* Sound waves */}
            <path d="M168 96 Q148 130 168 164 M472 96 Q492 130 472 164" fill="none" stroke="#EC734F" strokeWidth="6" strokeLinecap="round" />
            <path d="M132 76 Q104 130 132 184 M508 76 Q536 130 508 184" fill="none" stroke="#F8B638" strokeWidth="6" strokeLinecap="round" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFEBC6]',
      sceneLabel: 'Ancient Savanna Baobab',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFEBC6" />
          <circle cx="516" cy="64" r="34" fill="#FFCE54" />
          <path d="M0 190 Q200 162 420 190 T640 176 L640 260 L0 260 Z" fill="#A6CF6A" />
          {/* Bottle-trunk Baobab storing water */}
          <path d="M266 208 Q258 148 274 96 H366 Q382 148 374 208 Z" fill="#9E6238" />
          <path d="M286 98 L226 68 M354 98 L414 68 M320 98 V56" stroke="#9E6238" strokeWidth="14" strokeLinecap="round" />
          <ellipse cx="232" cy="62" rx="46" ry="22" fill="#52AE62" />
          <ellipse cx="320" cy="48" rx="64" ry="28" fill="#449C54" />
          <ellipse cx="408" cy="62" rx="46" ry="22" fill="#52AE62" />
        </svg>
      ),
    };
  }

  // Silk Road
  if (lesson.id === 'silk-road-caravan') {
    if (hasWord(c, 'oasis', 'caravanserai', 'courtyard', 'rest')) {
      return {
        bgClass: 'bg-[#FFE8C8]',
        sceneLabel: 'Oasis Caravanserai',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFE8C8" />
            <path d="M0 186 Q200 156 420 186 T640 170 L640 260 L0 260 Z" fill="#E3AD6B" />
            {/* Courtyard arch & glowing oasis pool */}
            <rect x="176" y="76" width="288" height="122" rx="18" fill="#F2D0A4" stroke="#C98A4B" strokeWidth="4" />
            <path d="M268 198 V124 A52 52 0 0 1 372 124 V198 Z" fill="#46A2EB" />
            <circle cx="320" cy="112" r="14" fill="#FFE066" />
            {/* Palm tree */}
            <rect x="98" y="96" width="14" height="104" rx="6" fill="#8C5932" />
            <ellipse cx="105" cy="92" rx="44" ry="16" fill="#4FA368" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#253263]',
      sceneLabel: 'Silk Road Crossroads',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#253263" />
          <path d="M0 190 Q200 164 420 190 T640 176 L640 260 L0 260 Z" fill="#C99153" />
          {/* Dotted trade trail across 3 continents */}
          <path d="M84 146 Q240 82 360 124 T556 96" fill="none" stroke="#FFE066" strokeWidth="5" strokeDasharray="10 8" />
          {[
            [84, 146, '#EC734F'],
            [320, 114, '#4DC4B2'],
            [556, 96, '#F472B6'],
          ].map(([cx, cy, fill], i) => (
            <circle key={i} cx={Number(cx)} cy={Number(cy)} r="22" fill={String(fill)} stroke="#FFFFFF" strokeWidth="4" />
          ))}
        </svg>
      ),
    };
  }

  // Desert Star Navigators
  if (lesson.id === 'desert-star-navigators') {
    if (hasWord(c, 'compass', 'magnetic', 'needle', 'earth')) {
      return {
        bgClass: 'bg-[#EAF3FF]',
        sceneLabel: 'Magnetic Compass Rose',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#EAF3FF" />
            <circle cx="320" cy="130" r="88" fill="#FFFFFF" stroke="#F8B638" strokeWidth="8" />
            <circle cx="320" cy="130" r="70" fill="none" stroke="#B6D5F7" strokeWidth="3" strokeDasharray="6 6" />
            <polygon points="320,58 338,130 302,130" fill="#EF5B6C" />
            <polygon points="320,202 338,130 302,130" fill="#3B97EE" />
            <circle cx="320" cy="130" r="10" fill="#241F3B" />
            <text x="320" y="42" textAnchor="middle" fill="#EF5B6C" fontSize="18" fontWeight="700" fontFamily="Fredoka, sans-serif">N</text>
          </svg>
        ),
      };
    }
    if (hasWord(c, 'ibn battuta', 'miles', 'journey', 'coast')) {
      return {
        bgClass: 'bg-[#FFF3DC]',
        sceneLabel: 'Charting World Coasts',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF3DC" />
            <rect x="86" y="34" width="468" height="192" rx="28" fill="#F9E3BA" stroke="#D19D59" strokeWidth="4" />
            <path d="M126 176 Q220 112 318 142 T510 82" fill="none" stroke="#EC734F" strokeWidth="6" strokeDasharray="8 8" />
            <circle cx="126" cy="176" r="12" fill="#4AC97E" />
            <circle cx="318" cy="142" r="12" fill="#3B97EE" />
            <circle cx="510" cy="82" r="12" fill="#7C65FF" />
          </svg>
        ),
      };
    }
  }

  // Nile River Chronicles
  if (lesson.id === 'nile-river-chronicles') {
    if (hasWord(c, 'sail', 'wind', 'upstream', 'felucca', 'current') && stepIndex >= 1) {
      return {
        bgClass: 'bg-[#DDF3FF]',
        sceneLabel: 'Felucca Catching North Wind',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#DDF3FF" />
            <rect y="164" width="640" height="96" fill="#46A2DF" />
            <path d="M236 176 H414 L388 214 H262 Z" fill="#9C5B2E" />
            <path d="M326 44 L424 170 H314 Z" fill="#FFFFFF" stroke="#E2D3B8" strokeWidth="3" />
            {/* Wind flow arrows */}
            <path d="M100 84 H210 M80 118 H186" stroke="#70C4F0" strokeWidth="6" strokeLinecap="round" />
            <polygon points="210,74 232,84 210,94" fill="#70C4F0" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFE4B0]',
      sceneLabel: 'Fertile Nile Riverbanks',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFE4B0" />
          <polygon points="74,174 164,66 254,174" fill="#E3A962" />
          <polygon points="212,174 282,92 352,174" fill="#D5954C" />
          <rect y="172" width="640" height="88" fill="#46A2DF" />
          <rect y="160" width="640" height="16" fill="#59B87A" />
          <path d="M388 188 H518 L498 214 H408 Z" fill="#9C5B2E" />
          <path d="M454 78 L526 184 L444 184 Z" fill="#FFF8E2" />
        </svg>
      ),
    };
  }

  // Polynesian Wayfinders
  if (lesson.id === 'polynesian-wayfinders') {
    if (hasWord(c, 'bird', 'tern', 'cloud', 'atoll', 'lagoon', 'green')) {
      return {
        bgClass: 'bg-[#D6F3FF]',
        sceneLabel: 'Cloud Glow & Seabirds',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#D6F3FF" />
            {/* Coral atoll lagoon */}
            <rect y="182" width="640" height="78" fill="#2A95D1" />
            <ellipse cx="456" cy="186" rx="92" ry="18" fill="#63E6BE" />
            {/* Cloud with green lagoon reflection glow underneath */}
            <rect x="372" y="54" width="168" height="44" rx="22" fill="#FFFFFF" />
            <circle cx="426" cy="54" r="28" fill="#FFFFFF" />
            <circle cx="482" cy="50" r="32" fill="#FFFFFF" />
            <ellipse cx="456" cy="98" rx="68" ry="10" fill="#8CF2D0" />
            {/* Fairy tern seabird flying home */}
            <path d="M148 92 Q180 68 206 90 Q232 68 264 92 Q226 102 206 98 Q186 104 148 92 Z" fill="#FFFFFF" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#1E3A7A]',
      sceneLabel: 'Double-Hulled Canoe & Stars',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#1E3A7A" />
          <circle cx="146" cy="54" r="4" fill="#FFE680" />
          <circle cx="236" cy="36" r="5" fill="#FFE680" />
          <circle cx="332" cy="64" r="4" fill="#FFE680" />
          <circle cx="468" cy="46" r="5" fill="#FFE680" />
          <path d="M0 176 Q80 156 160 176 T320 176 T480 176 T640 176 L640 260 L0 260 Z" fill="#2894C9" />
          <path d="M210 186 Q320 220 430 186 Q320 198 210 186 Z" fill="#C97C3E" />
          <path d="M312 72 Q390 112 378 182 H304 Z" fill="#FFE7B3" />
        </svg>
      ),
    };
  }

  // Coming of Writing
  if (lesson.id === 'coming-of-writing') {
    if (hasWord(c, 'alphabet', 'sound', 'papyrus', 'scroll', 'phoenician')) {
      return {
        bgClass: 'bg-[#FFF3DC]',
        sceneLabel: 'Papyrus Scrolls & Alphabet',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF3DC" />
            <rect x="134" y="48" width="372" height="164" rx="18" fill="#FBEAC3" stroke="#D19D59" strokeWidth="4" />
            <rect x="108" y="38" width="36" height="184" rx="18" fill="#D59A55" />
            <rect x="496" y="38" width="36" height="184" rx="18" fill="#D59A55" />
            <text x="236" y="138" textAnchor="middle" fill="#6E4726" fontSize="42" fontWeight="700" fontFamily="Fredoka, sans-serif">
              A B Γ
            </text>
            <text x="392" y="142" textAnchor="middle" fill="#C8512C" fontSize="22" fontWeight="700" fontFamily="Fredoka, sans-serif">
              Sound Symbols
            </text>
          </svg>
        ),
      };
    }
  }

  // Island Lighthouse
  if (lesson.id === 'island-lighthouse' && stepIndex >= 2) {
    return {
      bgClass: 'bg-[#1D2D66]',
      sceneLabel: 'Fresnel Lens & Ocean Tide',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#1D2D66" />
          <polygon points="236,126 640,36 640,214" fill="#FFE680" opacity="0.34" />
          {/* Concentric Fresnel prism lens */}
          <ellipse cx="220" cy="126" rx="44" ry="74" fill="#9CE5FF" stroke="#FFFFFF" strokeWidth="4" />
          <ellipse cx="220" cy="126" rx="26" ry="48" fill="#D6F5FF" stroke="#F8B638" strokeWidth="3" />
          <circle cx="220" cy="126" r="14" fill="#FFE066" />
        </svg>
      ),
    };
  }

  // Haiku
  if (lesson.id === 'haiku-poetry-clouds' && stepIndex >= 1) {
    return {
      bgClass: 'bg-[#FFEAF3]',
      sceneLabel: stepIndex === 1 ? 'Similes & Cherry Blossoms' : '5-7-5 Syllable Pond',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFEAF3" />
          <rect y="168" width="640" height="92" fill="#7CCCEB" />
          <ellipse cx="320" cy="212" rx="74" ry="20" fill="#59BA7C" />
          <ellipse cx="320" cy="196" rx="24" ry="18" fill="#3FA665" />
          <ellipse cx="320" cy="216" rx="112" ry="24" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.8" />
          {[140, 210, 440, 504].map((x, i) => (
            <circle key={x} cx={x} cy={62 + (i % 2) * 32} r="9" fill="#FF8BB3" />
          ))}
        </svg>
      ),
    };
  }

  // Great Inventors
  if (lesson.id === 'great-inventors-biographies') {
    if (hasWord(c, 'maathai', 'tree', 'green belt')) {
      return {
        bgClass: 'bg-[#E5F7E8]',
        sceneLabel: 'Planting Green Forests',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#E5F7E8" />
            <rect y="186" width="640" height="74" fill="#59B87A" />
            {[140, 260, 380, 500].map((x) => (
              <g key={x}>
                <rect x={x - 10} y="114" width="20" height="78" rx="8" fill="#8C5932" />
                <circle cx={x} cy="98" r="38" fill="#3FA665" />
              </g>
            ))}
          </svg>
        ),
      };
    }
    if (hasWord(c, 'primary source', 'journal', 'diary')) {
      return {
        bgClass: 'bg-[#FFF5DF]',
        sceneLabel: 'Primary Source Journals',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF5DF" />
            <rect x="130" y="42" width="186" height="176" rx="18" fill="#FFFFFF" stroke="#D19D59" strokeWidth="4" />
            <rect x="324" y="42" width="186" height="176" rx="18" fill="#FFFFFF" stroke="#D19D59" strokeWidth="4" />
            <path d="M162 84 H284 M162 114 H284 M162 144 H260 M356 84 H478 M356 114 H478" stroke="#7C65FF" strokeWidth="5" strokeLinecap="round" />
            <circle cx="416" cy="166" r="24" fill="#FFE066" />
          </svg>
        ),
      };
    }
  }

  return null;
}

/* ============================================================================
   MATH STEP TOPIC DIORAMAS
   ============================================================================ */
function renderMathStepSvg(spec: StepSceneSpec, pal: PaletteStop): RenderedStepArtwork | null {
  const { lesson, stepIndex } = spec;
  const c = buildStepCorpus(spec);

  // Elapsed time clocks
  if (lesson.id === 'elapsed-time-clocks' || hasWord(c, 'clock', 'minute hand', 'elapsed', 'am', 'pm')) {
    const hourAngles = [30, 90, 150, 270, 345];
    const minAngles = [60, 180, 30, 270, 90];
    const hAng = hourAngles[stepIndex % hourAngles.length];
    const mAng = minAngles[stepIndex % minAngles.length];
    const hx = 320 + Math.sin((hAng * Math.PI) / 180) * 42;
    const hy = 132 - Math.cos((hAng * Math.PI) / 180) * 42;
    const mx = 320 + Math.sin((mAng * Math.PI) / 180) * 58;
    const my = 132 - Math.cos((mAng * Math.PI) / 180) * 58;

    return {
      bgClass: pal.bgClass,
      sceneLabel: 'Clock & Time Span',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <path d="M72 204 Q320 26 568 204" fill="none" stroke={pal.accent} strokeWidth="4" strokeDasharray="8 8" />
          <circle cx="110" cy="162" r="22" fill="#F8B638" />
          <circle cx="530" cy="162" r="22" fill="#7C65FF" />
          <circle cx="320" cy="132" r="78" fill="#FFFFFF" stroke={pal.accent} strokeWidth="8" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const x1 = 320 + Math.sin((deg * Math.PI) / 180) * 62;
            const y1 = 132 - Math.cos((deg * Math.PI) / 180) * 62;
            const x2 = 320 + Math.sin((deg * Math.PI) / 180) * 70;
            const y2 = 132 - Math.cos((deg * Math.PI) / 180) * 70;
            return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94A3B8" strokeWidth="3" />;
          })}
          <line x1="320" y1="132" x2={hx} y2={hy} stroke="#241F3B" strokeWidth="7" strokeLinecap="round" />
          <line x1="320" y1="132" x2={mx} y2={my} stroke="#F472B6" strokeWidth="5" strokeLinecap="round" />
          <circle cx="320" cy="132" r="8" fill="#F8B638" />
        </svg>
      ),
    };
  }

  // Fractions & Montessori insets
  if (hasWord(c, 'fraction', 'quarter', 'thirds', 'halves', 'number line', 'skittle') && !hasWord(c, 'decimal')) {
    const shadedSlices = [1, 2, 3, 2, 4][stepIndex % 5];
    const totalSlices = [4, 4, 8, 3, 6][stepIndex % 5];
    return {
      bgClass: pal.bgClass,
      sceneLabel: stepIndex === 1 ? 'Equivalent Fraction Insets' : 'Montessori Fraction Circles',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <circle cx="196" cy="130" r="74" fill="#FFFFFF" stroke="#56A8F5" strokeWidth="5" />
          {Array.from({ length: totalSlices }).map((_, i) => {
            const a1 = (i / totalSlices) * Math.PI * 2 - Math.PI / 2;
            const a2 = ((i + 1) / totalSlices) * Math.PI * 2 - Math.PI / 2;
            const x1 = 196 + Math.cos(a1) * 74;
            const y1 = 130 + Math.sin(a1) * 74;
            const x2 = 196 + Math.cos(a2) * 74;
            const y2 = 130 + Math.sin(a2) * 74;
            const filled = i < shadedSlices;
            return (
              <path
                key={i}
                d={`M196 130 L${x1} ${y1} A74 74 0 0 1 ${x2} ${y2} Z`}
                fill={filled ? '#EF5B6C' : '#F6FAFF'}
                stroke="#2D7DD2"
                strokeWidth="3"
              />
            );
          })}
          {/* Fraction Number Line on Right */}
          <line x1="320" y1="142" x2="572" y2="142" stroke="#241F3B" strokeWidth="5" strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((tick) => {
            const tx = 320 + tick * 63;
            return (
              <g key={tick}>
                <line x1={tx} y1="126" x2={tx} y2="158" stroke="#7C65FF" strokeWidth="4" />
                <circle cx={tx} cy="142" r="8" fill={tick === 2 ? '#EF5B6C' : '#7C65FF'} />
              </g>
            );
          })}
          <text x="320" y="190" textAnchor="middle" fill="#241F3B" fontSize="18" fontWeight="700" fontFamily="Fredoka, sans-serif">0</text>
          <text x="572" y="190" textAnchor="middle" fill="#241F3B" fontSize="18" fontWeight="700" fontFamily="Fredoka, sans-serif">1</text>
        </svg>
      ),
    };
  }

  // Coins & Rulers / Measurement
  if (lesson.id === 'money-measurement-basics' || hasWord(c, 'centimeter', 'meter', 'liter', 'milliliter', 'gram', 'change', 'sketchbook')) {
    if (hasWord(c, 'liter', 'milliliter', 'water')) {
      return {
        bgClass: 'bg-[#EAF6FF]',
        sceneLabel: 'Liquid Volume & Liters',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#EAF6FF" />
            {[196, 384].map((x, idx) => (
              <g key={x}>
                <rect x={x} y="48" width="90" height="168" rx="18" fill="#FFFFFF" stroke="#56A8F5" strokeWidth="4" />
                <rect x={x + 6} y={idx === 0 ? 104 : 84} width="78" height={idx === 0 ? 106 : 126} rx="12" fill="#42B5EE" />
                <line x1={x + 14} y1="90" x2={x + 36} y2="90" stroke="#1E6CB8" strokeWidth="3" />
                <line x1={x + 14} y1="130" x2={x + 36} y2="130" stroke="#1E6CB8" strokeWidth="3" />
                <line x1={x + 14} y1="170" x2={x + 36} y2="170" stroke="#1E6CB8" strokeWidth="3" />
              </g>
            ))}
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFF8E6]',
      sceneLabel: hasWord(c, 'coin', 'change', '$') ? 'Coins & Value' : 'Metric Rulers & Mass',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF8E6" />
          <rect x="82" y="146" width="476" height="58" rx="16" fill="#F8B638" stroke="#D9961A" strokeWidth="3" />
          {[120, 160, 200, 240, 280, 320, 360, 400, 440, 480, 520].map((x, idx) => (
            <line key={x} x1={x} y1="146" x2={x} y2={idx % 2 === 0 ? 174 : 162} stroke="#8F570A" strokeWidth="3.5" />
          ))}
          <circle cx="196" cy="82" r="30" fill="#FFD447" stroke="#D9961A" strokeWidth="4" />
          <circle cx="290" cy="82" r="24" fill="#DCE5F2" stroke="#9AA8BD" strokeWidth="4" />
          <circle cx="378" cy="82" r="28" fill="#E69A64" stroke="#B86B35" strokeWidth="4" />
          <circle cx="464" cy="82" r="22" fill="#4AC97E" stroke="#2D9E5B" strokeWidth="4" />
        </svg>
      ),
    };
  }

  // Angles & Protractors
  if (hasWord(c, 'angle', 'protractor', 'obtuse', 'acute', 'straight', 'right angle')) {
    const rayAngles = [38, 90, 125, 180, 52];
    const deg = rayAngles[stepIndex % rayAngles.length];
    const rad = (deg * Math.PI) / 180;
    const rx = 320 + Math.cos(rad) * 130;
    const ry = 196 - Math.sin(rad) * 130;
    return {
      bgClass: pal.bgClass,
      sceneLabel: 'Angles & Protractor Arc',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <path d="M180 196 A140 140 0 0 1 460 196 Z" fill="#FFFFFF" stroke="#F8B638" strokeWidth="5" />
          <line x1="320" y1="196" x2="450" y2="196" stroke="#3B97EE" strokeWidth="7" strokeLinecap="round" />
          <line x1="320" y1="196" x2={rx} y2={ry} stroke="#7C65FF" strokeWidth="7" strokeLinecap="round" />
          <circle cx="320" cy="196" r="10" fill="#241F3B" />
        </svg>
      ),
    };
  }

  // Symmetry & Reflections
  if (hasWord(c, 'symmetry', 'mirror', 'fold', 'reflection')) {
    return {
      bgClass: 'bg-[#FFF2F8]',
      sceneLabel: 'Mirror Lines of Symmetry',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF2F8" />
          <path d="M320 46 C240 46 184 96 196 154 C208 196 266 214 320 198 Z" fill="#F472B6" />
          <path d="M320 46 C400 46 456 96 444 154 C432 196 374 214 320 198 Z" fill="#F995C8" />
          <line x1="320" y1="24" x2="320" y2="234" stroke="#7C65FF" strokeWidth="5" strokeDasharray="8 6" />
        </svg>
      ),
    };
  }

  // 3D Solids & Nets
  if (lesson.id === 'g3-3d-solids-faces' || lesson.id === 'circles-solids-nets' || hasWord(c, 'sphere', 'cube', 'cone', 'pyramid', 'prism', 'cylinder')) {
    return {
      bgClass: pal.bgClass,
      sceneLabel: '3D Geometric Solids',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <circle cx="144" cy="134" r="54" fill="#56A8F5" />
          <polygon points="320,60 388,96 388,172 320,206 252,172 252,96" fill="#7C65FF" />
          <polygon points="320,60 388,96 320,132 252,96" fill="#A999FF" />
          <polygon points="498,56 558,184 438,184" fill="#F8B638" />
          <ellipse cx="498" cy="184" rx="60" ry="16" fill="#E09B1F" />
        </svg>
      ),
    };
  }

  // Balance Scales & Equations
  if (lesson.id === 'balance-equations' || hasWord(c, 'balance', 'equation', 'weigh')) {
    return {
      bgClass: pal.bgClass,
      sceneLabel: 'Balanced Equation Scale',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <rect x="260" y="210" width="120" height="20" rx="10" fill="#D99B26" />
          <rect x="311" y="72" width="18" height="142" rx="9" fill="#F8B638" />
          <rect x="148" y="84" width="344" height="14" rx="7" fill="#7C65FF" />
          <path d="M126 162 Q176 186 226 162 Z" fill="#F8B638" />
          <rect x="150" y="114" width="52" height="48" rx="14" fill="#7C65FF" />
          <text x="176" y="146" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="24" fontFamily="Fredoka, sans-serif">?</text>
          <path d="M414 162 Q464 186 514 162 Z" fill="#F8B638" />
          <rect x="428" y="124" width="32" height="38" rx="10" fill="#4DC4B2" />
          <rect x="466" y="124" width="32" height="38" rx="10" fill="#F472B6" />
        </svg>
      ),
    };
  }

  // Golden Beads Place Value — distinct visual per step
  if (lesson.id === 'place-value-beads') {
    if (stepIndex === 0) {
      return null; // Handled by flagship Montessori Golden Beads diorama with clean topic label below
    }
    if (hasWord(c, 'round', 'nearest')) {
      return {
        bgClass: 'bg-[#EEF6FF]',
        sceneLabel: 'Rounding on the Number Line',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#EEF6FF" />
            <path d="M120 176 Q320 60 520 176" fill="none" stroke="#B7D7FB" strokeWidth="5" strokeDasharray="8 8" />
            <line x1="90" y1="176" x2="550" y2="176" stroke="#2D7DD2" strokeWidth="6" strokeLinecap="round" />
            {[120, 320, 520].map((tx, idx) => (
              <g key={tx}>
                <line x1={tx} y1="158" x2={tx} y2="194" stroke="#2D7DD2" strokeWidth="5" />
                <circle cx={tx} cy="176" r="10" fill={idx === 2 ? '#4AC97E' : '#FFFFFF'} stroke="#2D7DD2" strokeWidth="4" />
              </g>
            ))}
            <text x="120" y="222" textAnchor="middle" fill="#3B5B84" fontSize="20" fontWeight="700" fontFamily="Fredoka, sans-serif">400</text>
            <text x="320" y="222" textAnchor="middle" fill="#64748B" fontSize="18" fontWeight="700" fontFamily="Fredoka, sans-serif">450</text>
            <text x="520" y="222" textAnchor="middle" fill="#2D9E5B" fontSize="22" fontWeight="700" fontFamily="Fredoka, sans-serif">500</text>
            <circle cx="386" cy="128" r="22" fill="#F8B638" stroke="#FFFFFF" strokeWidth="4" />
            <path d="M408 118 Q468 100 508 152" fill="none" stroke="#EC734F" strokeWidth="5" strokeLinecap="round" />
            <polygon points="500,156 518,162 514,142" fill="#EC734F" />
          </svg>
        ),
      };
    }
    if (hasWord(c, 'thousands place', 'which digit')) {
      return {
        bgClass: 'bg-[#F3EFFF]',
        sceneLabel: 'Thousands Cube & Place Columns',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#F3EFFF" />
            {[
              { x: 90, label: 'Th', color: '#4AC97E' },
              { x: 215, label: 'H', color: '#EF5B6C' },
              { x: 340, label: 'T', color: '#3B97EE' },
              { x: 465, label: 'O', color: '#4AC97E' },
            ].map((col, idx) => (
              <g key={col.label}>
                <rect x={col.x} y="42" width="102" height="176" rx="22" fill="#FFFFFF" stroke="#D8CEFA" strokeWidth="3.5" />
                <rect x={col.x + 14} y="56" width="74" height="36" rx="12" fill={col.color} />
                <text x={col.x + 51} y="81" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="700" fontFamily="Fredoka, sans-serif">
                  {col.label}
                </text>
                {idx === 0 && <rect x={col.x + 25} y="114" width="52" height="52" rx="10" fill="#F8B638" stroke="#D99418" strokeWidth="3" />}
                {idx === 1 && <rect x={col.x + 29} y="118" width="44" height="44" rx="8" fill="#FFD166" stroke="#D99418" strokeWidth="2.5" />}
                {idx === 2 && <rect x={col.x + 43} y="112" width="16" height="62" rx="8" fill="#F8B638" />}
                {idx === 3 && <circle cx={col.x + 51} cy="142" r="13" fill="#F8B638" />}
              </g>
            ))}
          </svg>
        ),
      };
    }
    if (hasWord(c, 'expanded form', '2,609')) {
      return {
        bgClass: 'bg-[#FFF3EB]',
        sceneLabel: 'Expanded Form Place Cards',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF3EB" />
            <rect x="76" y="72" width="170" height="116" rx="22" fill="#4AC97E" />
            <text x="161" y="142" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="700" fontFamily="Fredoka, sans-serif">Th</text>
            <text x="272" y="142" textAnchor="middle" fill="#7C65FF" fontSize="34" fontWeight="700" fontFamily="Fredoka, sans-serif">+</text>
            <rect x="300" y="72" width="136" height="116" rx="22" fill="#EF5B6C" />
            <text x="368" y="142" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="700" fontFamily="Fredoka, sans-serif">H</text>
            <text x="460" y="142" textAnchor="middle" fill="#7C65FF" fontSize="34" fontWeight="700" fontFamily="Fredoka, sans-serif">+</text>
            <rect x="484" y="72" width="90" height="116" rx="22" fill="#3B97EE" />
            <text x="529" y="142" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="700" fontFamily="Fredoka, sans-serif">O</text>
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFF6E8]',
      sceneLabel: 'Trading Ten Bars for One Hundred',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF6E8" />
          <rect x="64" y="42" width="512" height="176" rx="26" fill="#F8E7CA" stroke="#DCC296" strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => (
            <rect key={col} x={98 + col * 16} y="66" width="11" height="128" rx="5.5" fill="#F8B638" stroke="#D99418" strokeWidth="1.5" />
          ))}
          <path d="M276 130 H374" stroke="#7C65FF" strokeWidth="7" strokeLinecap="round" />
          <polygon points="370,116 398,130 370,144" fill="#7C65FF" />
          <rect x="424" y="68" width="122" height="122" rx="16" fill="#F8B638" stroke="#D99418" strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((col) => (
              <circle key={`${r}-${col}`} cx={454 + col * 30} cy={98 + r * 30} r="6.5" fill="#FFF2B2" />
            ))
          )}
        </svg>
      ),
    };
  }

  return null;
}

/* ============================================================================
   SCIENCE STEP TOPIC DIORAMAS
   ============================================================================ */
function renderScienceStepSvg(spec: StepSceneSpec, pal: PaletteStop): RenderedStepArtwork | null {
  const { lesson, stepIndex } = spec;
  const c = buildStepCorpus(spec);

  // Solar System
  if (lesson.id === 'space-explorer') {
    if (stepIndex !== 0 && hasWord(c, 'ring', 'saturn', 'gas giant', 'ice')) {
      return {
        bgClass: 'bg-[#192352]',
        sceneLabel: stepIndex === 1 ? 'Gas Giants & Ice Rings' : 'Saturn’s Icy Ring Bands',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#192352" />
            {[
              [96, 48],
              [184, 210],
              [520, 56],
              [560, 198],
              [420, 38],
            ].map(([sx, sy], i) => (
              <circle key={i} cx={sx} cy={sy} r="3" fill="#FFF7CC" />
            ))}
            {/* Ringed Saturn & Swirling Jupiter */}
            <ellipse cx="320" cy="130" rx="142" ry="34" fill="none" stroke="#FFE08A" strokeWidth="14" transform="rotate(-14 320 130)" opacity="0.85" />
            <circle cx="320" cy="130" r="62" fill="#F5B95B" />
            <path d="M262 114 H378 M268 144 H372" stroke="#D98B38" strokeWidth="9" strokeLinecap="round" opacity="0.7" />
            <ellipse cx="320" cy="130" rx="112" ry="26" fill="none" stroke="#9CE5FF" strokeWidth="6" transform="rotate(-14 320 130)" opacity="0.75" />
          </svg>
        ),
      };
    }
    if (stepIndex !== 0 && hasWord(c, 'rocky', 'inner', 'gravity', 'orbit')) {
      return {
        bgClass: 'bg-[#171E48]',
        sceneLabel: hasWord(c, 'rocky', 'inner') ? 'Four Inner Rocky Worlds' : 'Gravity & Planetary Orbits',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#171E48" />
            <circle cx="94" cy="130" r="56" fill="#FFCA3A" />
            <circle cx="94" cy="130" r="72" fill="#FFE066" opacity="0.22" />
            {[164, 248, 344, 444].map((r) => (
              <ellipse key={r} cx="94" cy="130" rx={r} ry={r * 0.42} fill="none" stroke="#6D8AE8" strokeWidth="2.5" strokeDasharray="6 6" />
            ))}
            <circle cx="258" cy="130" r="10" fill="#B5B8C9" />
            <circle cx="342" cy="130" r="15" fill="#F2B866" />
            <circle cx="438" cy="130" r="17" fill="#46A2EB" />
            <circle cx="538" cy="130" r="13" fill="#EC6345" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#171F4A]',
      sceneLabel: 'Eight Planets in Orbit',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#171F4A" />
          <circle cx="80" cy="130" r="46" fill="#FFD166" />
          {[
            { x: 162, r: 9, c: '#B8B8C8' },
            { x: 214, r: 13, c: '#F5B864' },
            { x: 274, r: 15, c: '#46A2EB' },
            { x: 332, r: 12, c: '#EC6345' },
            { x: 406, r: 28, c: '#E69F5C' },
            { x: 486, r: 22, c: '#F5C469' },
            { x: 548, r: 16, c: '#7BE0E8' },
            { x: 598, r: 15, c: '#4F7BE8' },
          ].map((p, i) => (
            <circle key={i} cx={p.x} cy="130" r={p.r} fill={p.c} />
          ))}
        </svg>
      ),
    };
  }

  // Botany: Roots, Stems & Leaves
  if (lesson.id === 'botany-roots-leaves') {
    if (hasWord(c, 'leaf', 'leaves', 'photosynthesis', 'chlorophyll', 'solar', 'sunlight')) {
      return {
        bgClass: 'bg-[#E3F8EA]',
        sceneLabel: 'Leaf Solar Kitchen',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#E3F8EA" />
            <circle cx="110" cy="56" r="32" fill="#FFD966" />
            <line x1="146" y1="78" x2="246" y2="118" stroke="#F8B638" strokeWidth="6" strokeDasharray="8 6" />
            {/* Giant Green Leaf showing veins */}
            <path d="M210 184 Q246 70 436 74 Q414 198 210 184 Z" fill="#46B86C" stroke="#2D8C4E" strokeWidth="4" />
            <path d="M210 184 L416 84 M278 152 L292 114 M332 126 L348 94" stroke="#A6F0BC" strokeWidth="4" strokeLinecap="round" />
            <circle cx="496" cy="174" r="10" fill="#42B5EE" />
            <circle cx="524" cy="148" r="10" fill="#42B5EE" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#EEF8EB]',
      sceneLabel: 'Underground Roots & Soil',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="130" fill="#EEF8EB" />
          <rect y="130" width="640" height="130" fill="#8C5E38" />
          {/* Carrot Taproot + Fibrous Roots */}
          <polygon points="210,130 250,130 230,236" fill="#F27935" />
          <path d="M230 130 Q204 82 184 74 M230 130 Q246 74 268 70" stroke="#46B86C" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M430 130 Q402 182 372 224 M430 130 V228 M430 130 Q458 182 488 224" stroke="#F5DFB0" strokeWidth="6" strokeLinecap="round" fill="none" />
          <rect x="424" y="64" width="12" height="68" rx="6" fill="#46B86C" />
        </svg>
      ),
    };
  }

  // Volcanoes & Plate Tectonics
  if (lesson.id === 'volcanoes-plate-tectonics') {
    if (hasWord(c, 'plate', 'tectonic', 'earthquake', 'transform', 'fault', 'continent')) {
      return {
        bgClass: 'bg-[#FFF3DC]',
        sceneLabel: 'Shifting Tectonic Plates',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF3DC" />
            {/* Moving crust plates above glowing magma mantle */}
            <rect y="168" width="640" height="92" fill="#EB633B" />
            <rect x="64" y="88" width="234" height="84" rx="14" fill="#9E7354" stroke="#6E4726" strokeWidth="4" />
            <rect x="342" y="88" width="234" height="84" rx="14" fill="#B58562" stroke="#6E4726" strokeWidth="4" />
            {/* Arrows pushing plates */}
            <path d="M134 54 H238" stroke="#3B97EE" strokeWidth="7" strokeLinecap="round" />
            <polygon points="234,42 258,54 234,66" fill="#3B97EE" />
            <path d="M506 54 H402" stroke="#EC734F" strokeWidth="7" strokeLinecap="round" />
            <polygon points="406,42 382,54 406,66" fill="#EC734F" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFEED8]',
      sceneLabel: 'Volcano Magma Cross-Section',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFEED8" />
          <polygon points="150,224 294,78 346,78 490,224" fill="#7D5A44" />
          <path d="M308 224 V78 H332 V224 Z" fill="#F25C3B" />
          <ellipse cx="320" cy="224" rx="76" ry="26" fill="#F25C3B" />
          <circle cx="320" cy="48" r="24" fill="#FF9E64" opacity="0.7" />
          <circle cx="290" cy="36" r="16" fill="#B8BFC9" opacity="0.75" />
          <circle cx="352" cy="34" r="18" fill="#B8BFC9" opacity="0.75" />
        </svg>
      ),
    };
  }

  // Sound & Light Waves (differentiate sound vibrations vs glass prism spectrum!)
  if (lesson.id === 'sound-light-waves' && hasWord(c, 'sound', 'vibrat', 'pitch', 'frequency', 'wave') && !hasWord(c, 'prism', 'rainbow')) {
    return {
      bgClass: 'bg-[#EAF3FF]',
      sceneLabel: 'Vibrating Sound Waves',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EAF3FF" />
          <path d="M60 130 Q120 34 180 130 T300 130 T420 130 T540 130" fill="none" stroke="#7C65FF" strokeWidth="8" strokeLinecap="round" />
          <path d="M60 130 Q100 78 140 130 T220 130 T300 130 T380 130 T460 130 T540 130" fill="none" stroke="#4DC4B2" strokeWidth="5" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  // States of Matter
  if (lesson.id === 'states-of-matter-lab' && stepIndex >= 1) {
    return {
      bgClass: pal.bgClass,
      sceneLabel: 'Particle Spacing & Phase Changes',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          {/* 3 Jars showing Solid tight grid, Liquid sliding, Gas bouncing */}
          <rect x="74" y="64" width="136" height="136" rx="22" fill="#FFFFFF" stroke="#56A8F5" strokeWidth="4" />
          {[0, 1, 2].map((r) => [0, 1, 2].map((col) => <circle key={`s-${r}-${col}`} cx={112 + col * 30} cy={102 + r * 30} r="10" fill="#56A8F5" />))}
          <rect x="252" y="64" width="136" height="136" rx="22" fill="#FFFFFF" stroke="#4DC4B2" strokeWidth="4" />
          {[
            [284, 168],
            [316, 152],
            [350, 170],
            [298, 130],
            [336, 134],
          ].map(([cx, cy], i) => <circle key={`l-${i}`} cx={cx} cy={cy} r="10" fill="#4DC4B2" />)}
          <rect x="430" y="64" width="136" height="136" rx="22" fill="#FFFFFF" stroke="#F472B6" strokeWidth="4" />
          {[
            [464, 92],
            [528, 108],
            [486, 154],
            [536, 174],
          ].map(([cx, cy], i) => <circle key={`g-${i}`} cx={cx} cy={cy} r="10" fill="#F472B6" />)}
        </svg>
      ),
    };
  }

  return null;
}

/* ============================================================================
   ARTS STEP TOPIC DIORAMAS
   ============================================================================ */
function renderArtsStepSvg(spec: StepSceneSpec, pal: PaletteStop): RenderedStepArtwork | null {
  const { lesson, stepIndex } = spec;
  const c = buildStepCorpus(spec);

  // Geometric Mosaics & Tessellations
  if (lesson.id === 'geometric-mosaics') {
    if (stepIndex === 1) {
      return {
        bgClass: 'bg-[#FFF2F8]',
        sceneLabel: 'Mirror & Radial Symmetry',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF2F8" />
            <circle cx="320" cy="130" r="90" fill="#FFFFFF" stroke="#F472B6" strokeWidth="4" />
            {[0, 60, 120, 180, 240, 300].map((deg, idx) => (
              <polygon
                key={deg}
                points="320,130 296,74 320,46 344,74"
                fill={idx % 2 === 0 ? '#7C65FF' : '#4DC4B2'}
                transform={`rotate(${deg} 320 130)`}
              />
            ))}
            <line x1="320" y1="22" x2="320" y2="238" stroke="#F472B6" strokeWidth="4" strokeDasharray="8 6" />
            <line x1="210" y1="130" x2="430" y2="130" stroke="#F472B6" strokeWidth="4" strokeDasharray="8 6" />
          </svg>
        ),
      };
    }
    if (stepIndex >= 1 && hasWord(c, 'tesserae', 'ceramic', 'glass')) {
      return {
        bgClass: 'bg-[#FFF7E6]',
        sceneLabel: 'Glazed Ceramic Tesserae',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF7E6" />
            {[0, 1, 2, 3].map((row) =>
              [0, 1, 2, 3, 4, 5, 6, 7].map((col) => {
                const colors = ['#3B97EE', '#EC734F', '#F8B638', '#4DC4B2', '#7C65FF'];
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={96 + col * 58}
                    y={34 + row * 50}
                    width="48"
                    height="40"
                    rx="8"
                    fill={colors[(row * 2 + col) % colors.length]}
                    stroke="#FFFFFF"
                    strokeWidth="3"
                  />
                );
              })
            )}
          </svg>
        ),
      };
    }
    if (stepIndex >= 1 && hasWord(c, 'three regular shapes', 'all by themselves', 'flat floor')) {
      return {
        bgClass: 'bg-[#ECF8F2]',
        sceneLabel: 'Triangles, Squares & Hexagons',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#ECF8F2" />
            <polygon points="150,64 218,186 82,186" fill="#EC734F" stroke="#FFFFFF" strokeWidth="4" />
            <rect x="264" y="72" width="112" height="112" rx="14" fill="#3B97EE" stroke="#FFFFFF" strokeWidth="4" />
            <polygon points="490,62 552,96 552,164 490,198 428,164 428,96" fill="#4DC4B2" stroke="#FFFFFF" strokeWidth="4" />
          </svg>
        ),
      };
    }
    if (hasWord(c, 'tessellat', 'no gap', 'overlap', 'pattern') && stepIndex >= 1) {
      return {
        bgClass: 'bg-[#EAF7FF]',
        sceneLabel: 'Interlocking Tile Tessellation',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#EAF7FF" />
            {[0, 1, 2].map((row) =>
              [0, 1, 2, 3, 4, 5].map((col) => {
                const x = 80 + col * 80;
                const y = 34 + row * 66;
                const colors = ['#56A8F5', '#F8B638', '#4DC4B2', '#F472B6'];
                return (
                  <polygon
                    key={`${row}-${col}`}
                    points={`${x + 40},${y} ${x + 80},${y + 33} ${x + 40},${y + 66} ${x},${y + 33}`}
                    fill={colors[(row + col) % colors.length]}
                    stroke="#FFFFFF"
                    strokeWidth="3"
                  />
                );
              })
            )}
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFF3EC]',
      sceneLabel: 'Radial Star Tile Mosaic',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF3EC" />
          <circle cx="320" cy="130" r="88" fill="#FFFFFF" stroke="#F4C28E" strokeWidth="4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
            <polygon
              key={deg}
              points="320,130 302,68 320,44 338,68"
              fill={i % 2 === 0 ? '#3B97EE' : '#EC734F'}
              transform={`rotate(${deg} 320 130)`}
            />
          ))}
          <circle cx="320" cy="130" r="22" fill="#F8B638" />
        </svg>
      ),
    };
  }

  // Clay Pottery Craft
  if (lesson.id === 'clay-pottery-craft') {
    return {
      bgClass: 'bg-[#FFF2E6]',
      sceneLabel: stepIndex === 0 ? 'Rolling & Stacking Clay Coils' : 'Terracotta Coil Vessel & Kiln',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF2E6" />
          <rect x="206" y="204" width="228" height="24" rx="12" fill="#C9A88A" />
          {/* Coiled Terracotta Amphora */}
          {[0, 1, 2, 3, 4, 5].map((ring) => {
            const w = 104 + Math.sin((ring / 5) * Math.PI) * 58;
            return (
              <rect
                key={ring}
                x={320 - w / 2}
                y={176 - ring * 22}
                width={w}
                height="24"
                rx="12"
                fill={ring % 2 === 0 ? '#D97248' : '#C96038'}
                stroke="#A84A27"
                strokeWidth="2.5"
              />
            );
          })}
          <ellipse cx="320" cy="64" rx="54" ry="12" fill="#8C391B" />
        </svg>
      ),
    };
  }

  // Color Magic: warm vs cool or tints/shades
  if (lesson.id === 'color-magic' && hasWord(c, 'tint', 'shade', 'white', 'black', 'contrast')) {
    return {
      bgClass: pal.bgClass,
      sceneLabel: 'Tints, Shades & Value Scale',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF6F0" />
          {['#FCE0EA', '#F8A9C7', '#E85B9E', '#B32F6E', '#751845'].map((cHex, i) => (
            <rect key={cHex} x={92 + i * 94} y="66" width="80" height="128" rx="20" fill={cHex} />
          ))}
        </svg>
      ),
    };
  }

  return null;
}

/* ============================================================================
   UNIVERSAL STEP-AWARE FALLBACK / COMPOSER FOR ALL REMAINING LESSONS
   ============================================================================ */
function renderTopicMotifForUniversalStep(spec: StepSceneSpec, pal: PaletteStop): RenderedStepArtwork {
  const { lesson, stepIndex } = spec;
  const c = buildStepCorpus(spec);

  // If question has structured visualItems, illustrate the exact visual theme!
  if (spec.visualItems?.type === 'pattern' && spec.visualItems.sequence) {
    return {
      bgClass: pal.bgClass,
      sceneLabel: 'Sequence Pattern Bench',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          {spec.visualItems.sequence.slice(0, 5).map((item, idx) => (
            <g key={idx}>
              <rect
                x={82 + idx * 98}
                y={84}
                width="80"
                height="92"
                rx="20"
                fill={item === '?' ? '#FFFFFF' : ['#7C65FF', '#3B97EE', '#4DC4B2', '#F8B638', '#F472B6'][idx % 5]}
                stroke={item === '?' ? '#7C65FF' : 'none'}
                strokeWidth="4"
                strokeDasharray={item === '?' ? '8 6' : undefined}
              />
              <text
                x={122 + idx * 98}
                y={142}
                textAnchor="middle"
                fill={item === '?' ? '#7C65FF' : '#FFFFFF'}
                fontSize="28"
                fontWeight="700"
                fontFamily="Fredoka, sans-serif"
              >
                {item}
              </text>
            </g>
          ))}
        </svg>
      ),
    };
  }

  // Camera framing / lighting variation + lesson-specific iconographic scene
  const stageBadge =
    stepIndex === 0
      ? 'Chapter 1 Scene'
      : stepIndex === 1
        ? 'Chapter 2 Scene'
        : `Visual Study ${stepIndex - 1}`;

  // Topic-keyword visual props for remaining steps
  const isGeometry = hasWord(c, 'triangle', 'polygon', 'quadrilateral', 'perimeter', 'area', 'volume', 'rhombus', 'trapezoid', 'parallel', 'perpendicular');
  const isArithmetic = hasWord(c, 'division', 'remainder', 'factor', 'prime', 'multiple', 'ratio', 'percent', 'exponent', 'pemdas', 'parenthes', 'decimal', 'round', 'estimate', 'addition', 'subtraction');
  const isBioEcology = hasWord(c, 'pollinat', 'bee', 'flower', 'heart', 'lung', 'blood', 'ecosystem', 'weather', 'wind', 'climate', 'arctic', 'reef', 'savanna');
  const isEnergyForce = hasWord(c, 'magnet', 'circuit', 'bulb', 'battery', 'solar', 'wind turbine', 'pulley', 'lever', 'ramp');
  const isArtsCraft = hasWord(c, 'weaving', 'kente', 'origami', 'watercolor', 'arch', 'dome', 'calligraphy', 'puppet', 'stop-motion', 'xylophone', 'printmaking', 'perspective', 'botanical');

  if (isGeometry) {
    const shift = stepIndex * 18;
    return {
      bgClass: pal.bgClass,
      sceneLabel: `Geometry Grid · ${stageBadge}`,
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <g stroke={pal.ground} strokeWidth="2">
            {[80, 160, 240, 320, 400, 480, 560].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="260" />)}
            {[65, 130, 195].map((y) => <line key={y} x1="0" y1={y} x2="640" y2={y} />)}
          </g>
          <polygon points={`${110 + shift},186 176,66 ${242 + shift},186`} fill={pal.secondary} stroke="#FFFFFF" strokeWidth="4" />
          <rect x="290" y="72" width="118" height="118" rx="18" fill={pal.accent} stroke="#FFFFFF" strokeWidth="4" />
          <polygon points="484,68 552,102 552,168 484,202 436,168 436,102" fill="#4DC4B2" stroke="#FFFFFF" strokeWidth="4" />
        </svg>
      ),
    };
  }

  if (isArithmetic) {
    const tiles =
      stepIndex === 0
        ? ['100', '10', '1', '÷']
        : stepIndex === 1
          ? ['×', '÷', '+', '−']
          : stepIndex === 2
            ? ['A', 'B', 'C', '=']
            : stepIndex === 3
              ? ['0.1', '0.5', '1.0', '%']
              : ['2²', '3²', '10', '★'];
    return {
      bgClass: pal.bgClass,
      sceneLabel: `Number Studio · ${stageBadge}`,
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <rect x="64" y="42" width="512" height="176" rx="28" fill="#FFFFFF" stroke={pal.ground} strokeWidth="4" />
          {tiles.map((lbl, idx) => (
            <g key={idx}>
              <rect
                x={92 + idx * 118}
                y={78}
                width="98"
                height="104"
                rx="22"
                fill={['#7C65FF', '#3B97EE', '#4DC4B2', '#F8B638'][idx]}
              />
              <text
                x={141 + idx * 118}
                y={142}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="30"
                fontWeight="700"
                fontFamily="Fredoka, sans-serif"
              >
                {lbl}
              </text>
            </g>
          ))}
        </svg>
      ),
    };
  }

  if (isBioEcology) {
    if (hasWord(c, 'heart', 'lung', 'blood', 'pulse', 'oxygen')) {
      return {
        bgClass: 'bg-[#FFF0F5]',
        sceneLabel: 'Heart, Lungs & Circulation',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF0F5" />
            <ellipse cx="236" cy="126" rx="54" ry="74" fill="#FFA6BE" />
            <ellipse cx="404" cy="126" rx="54" ry="74" fill="#FFA6BE" />
            <path d="M320 168 C284 142 280 108 300 96 C312 88 320 102 320 108 C320 102 328 88 340 96 C360 108 356 142 320 168 Z" fill="#EF476F" />
            <polyline points="44,208 176,208 206,166 236,232 268,208 596,208" fill="none" stroke="#7C65FF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      };
    }
    if (hasWord(c, 'weather', 'wind', 'climate', 'thermometer', 'rain')) {
      return {
        bgClass: 'bg-[#DDF2FF]',
        sceneLabel: 'Weather Instruments & Wind',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#DDF2FF" />
            <circle cx="516" cy="62" r="32" fill="#FFD966" />
            <path d="M0 198 Q200 168 420 198 T640 184 L640 260 L0 260 Z" fill="#6AC980" />
            <rect x="314" y="88" width="12" height="118" rx="6" fill="#5D5880" />
            <path d="M242 106 H392 L408 116 L392 126 H242 L254 116 Z" fill="#F472B6" />
            {/* Thermometer */}
            <rect x="136" y="74" width="24" height="106" rx="12" fill="#FFFFFF" stroke="#56A8F5" strokeWidth="3" />
            <rect x="144" y={102 + (stepIndex % 3) * 14} width="8" height="72" rx="4" fill="#EF5B6C" />
            <circle cx="148" cy="184" r="18" fill="#EF5B6C" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#FFF7E2]',
      sceneLabel: `Living Nature · ${stageBadge}`,
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF7E2" />
          <circle cx={stepIndex % 2 === 0 ? 520 : 120} cy="62" r="30" fill="#FFE066" />
          <path d="M0 194 Q200 162 420 194 T640 180 L640 260 L0 260 Z" fill="#70CC82" />
          {[164, 320, 476].map((x, idx) => (
            <g key={x}>
              <line x1={x} y1="138" x2={x} y2="210" stroke="#459E5B" strokeWidth="8" strokeLinecap="round" />
              <circle cx={x} cy="126" r="28" fill={['#F472B6', '#F8B638', '#9883FF'][(idx + stepIndex) % 3]} />
              <circle cx={x} cy="126" r="11" fill="#FFF3B0" />
            </g>
          ))}
          {/* Pollinator bee */}
          <ellipse cx={220 + stepIndex * 45} cy="78" rx="18" ry="12" fill="#FFD447" />
          <ellipse cx={220 + stepIndex * 45} cy="64" rx="10" ry="7" fill="#FFFFFF" opacity="0.85" />
        </svg>
      ),
    };
  }

  if (isEnergyForce) {
    if (hasWord(c, 'magnet', 'pole', 'field', 'compass')) {
      return {
        bgClass: 'bg-[#EEF4FF]',
        sceneLabel: 'Magnetic Poles & Field Loops',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#EEF4FF" />
            <g fill="none" stroke="#9B8CFF" strokeWidth="2.5" strokeDasharray="6 6">
              <ellipse cx="320" cy="130" rx="186" ry="94" />
              <ellipse cx="320" cy="130" rx="134" ry="66" />
            </g>
            <path d="M250 184 L250 112 A70 70 0 0 1 390 112 L390 184" fill="none" stroke="#EF5B6C" strokeWidth="30" />
            <rect x="235" y="166" width="30" height="28" rx="6" fill="#D9E2EC" />
            <rect x="375" y="166" width="30" height="28" rx="6" fill="#56A8F5" />
          </svg>
        ),
      };
    }
    if (hasWord(c, 'solar', 'wind turbine', 'renewable', 'turbine')) {
      return {
        bgClass: 'bg-[#E2F6FF]',
        sceneLabel: 'Solar & Wind Clean Power',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#E2F6FF" />
            <circle cx="108" cy="60" r="32" fill="#FFD966" />
            <path d="M0 192 Q180 148 370 186 T640 170 L640 260 L0 260 Z" fill="#67CB80" />
            {[220, 470].map((x) => (
              <g key={x}>
                <rect x={x - 4} y="92" width="8" height="106" rx="4" fill="#FFFFFF" />
                <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round">
                  <line x1={x} y1="94" x2={x} y2="44" />
                  <line x1={x} y1="94" x2={x + 42} y2="118" />
                  <line x1={x} y1="94" x2={x - 42} y2="118" />
                </g>
                <circle cx={x} cy="94" r="7" fill="#56A8F5" />
              </g>
            ))}
            <polygon points="282,216 312,166 410,166 382,216" fill="#2A6FC9" stroke="#FFFFFF" strokeWidth="3" />
          </svg>
        ),
      };
    }
    return {
      bgClass: 'bg-[#1E2346]',
      sceneLabel: 'Energy Flow & Motion',
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#1E2346" />
          <rect x="134" y="64" width="372" height="132" rx="28" fill="none" stroke="#F5A642" strokeWidth="7" />
          <rect x="108" y="100" width="52" height="60" rx="10" fill="#4DC4B2" />
          <circle cx="496" cy="130" r="44" fill="#FFE680" opacity="0.28" />
          <circle cx="496" cy="126" r="26" fill="#FFE066" />
        </svg>
      ),
    };
  }

  if (isArtsCraft) {
    if (hasWord(c, 'arch', 'dome', 'keystone', 'bridge')) {
      return {
        bgClass: 'bg-[#EAF2FF]',
        sceneLabel: 'Stone Arches & Keystones',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#EAF2FF" />
            <path d="M210 130 A110 100 0 0 1 430 130 Z" fill="#F29F67" />
            <rect x="116" y="130" width="408" height="114" rx="12" fill="#F7DEC4" stroke="#D9B38C" strokeWidth="3" />
            {[166, 290, 414].map((x) => (
              <path key={x} d={`M${x} 244 V186 A30 30 0 0 1 ${x + 60} 186 V244 Z`} fill="#56A8F5" />
            ))}
          </svg>
        ),
      };
    }
    if (hasWord(c, 'weaving', 'kente', 'loom', 'warp', 'weft')) {
      return {
        bgClass: 'bg-[#FFF4DE]',
        sceneLabel: 'Loom Weaving & Kente Patterns',
        svg: (
          <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
            <rect width="640" height="260" fill="#FFF4DE" />
            {[0, 1, 2, 3, 4].map((row) => (
              <g key={row} transform={`translate(0, ${row * 52})`}>
                <rect width="640" height="52" fill={['#F5B638', '#2E9B62', '#D94B4B', '#2C498C', '#F5B638'][row]} />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((col) => (
                  <rect
                    key={col}
                    x={col * 80 + ((row + stepIndex) % 2 === 0 ? 12 : 34)}
                    y="10"
                    width="36"
                    height="32"
                    rx="4"
                    fill={['#241F3B', '#FFE066', '#FFFFFF', '#4DC4B2'][(row + col) % 4]}
                  />
                ))}
              </g>
            ))}
          </svg>
        ),
      };
    }
    return {
      bgClass: pal.bgClass,
      sceneLabel: `Atelier Craft · ${stageBadge}`,
      svg: (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill={pal.skyTop} />
          <rect x="96" y="42" width="448" height="176" rx="28" fill="#FFFFFF" stroke={pal.ground} strokeWidth="4" />
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={196 + i * 124}
              cy={130}
              r={44 - ((stepIndex + i) % 2) * 10}
              fill={[pal.accent, pal.secondary, '#4DC4B2'][(i + stepIndex) % 3]}
            />
          ))}
        </svg>
      ),
    };
  }

  // Fallback harmonic scene per step with bespoke lesson scene preserved where matched
  return {
    bgClass: pal.bgClass,
    sceneLabel: stageBadge,
    svg: (
      <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={`step-bg-${lesson.id}-${stepIndex}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.skyTop} />
            <stop offset="100%" stopColor={pal.skyBottom} />
          </linearGradient>
        </defs>
        <rect width="640" height="260" fill={`url(#step-bg-${lesson.id}-${stepIndex})`} />
        <path d="M0 190 Q200 156 420 186 T640 172 L640 260 L0 260 Z" fill={pal.ground} />
        <circle cx={140 + stepIndex * 85} cy="72" r="32" fill={pal.accent} opacity="0.88" />
        <rect x="220" y="96" width="200" height="104" rx="26" fill="#FFFFFF" opacity="0.92" />
        <circle cx="320" cy="148" r="32" fill={pal.secondary} />
      </svg>
    ),
  };
}

/**
 * Resolves a distinct, step-specific custom SVG illustration for any step (0..4)
 * across all 72 Gnosis lessons, paired cleanly with the step's topic title.
 */
export function resolveStepTopicArtwork(
  spec: StepSceneSpec,
  legacySvgRenderer: (lesson: LessonItem, stepIndex: number) => ReactNode
): RenderedStepArtwork {
  const { lesson, stepIndex } = spec;
  const pal = STEP_LIGHTING_THEMES[lesson.subject][stepIndex % 5];

  if (lesson.subject === 'stories') {
    const custom = renderStoriesStepSvg(spec);
    if (custom) return custom;
  } else if (lesson.subject === 'math') {
    const custom = renderMathStepSvg(spec, pal);
    if (custom) return custom;
  } else if (lesson.subject === 'science') {
    const custom = renderScienceStepSvg(spec, pal);
    if (custom) return custom;
  } else if (lesson.subject === 'arts') {
    const custom = renderArtsStepSvg(spec, pal);
    if (custom) return custom;
  }

  // On Step 0 (Chapter 1) for lessons with dedicated non-photo bespoke SVG worlds, showcase their flagship diorama
  const photoBackdropLessons = new Set([
    'jungle-adventure',
    'dino-world',
    'space-explorer',
    'fractions-skittles',
    'botany-roots-leaves',
    'volcanoes-plate-tectonics',
    'geometric-mosaics',
    'clay-pottery-craft',
  ]);
  if (stepIndex === 0 && !photoBackdropLessons.has(lesson.id)) {
    const cleanStepLabel =
      spec.stepKind === 'quiz'
        ? 'Interactive Visual Model'
        : (spec.stepTitle ?? 'Chapter 1 Scene');
    return {
      bgClass: pal.bgClass,
      sceneLabel: cleanStepLabel,
      svg: legacySvgRenderer(lesson, stepIndex),
    };
  }

  return renderTopicMotifForUniversalStep(spec, pal);
}
