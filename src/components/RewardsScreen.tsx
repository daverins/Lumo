import { ChevronLeft, Lock } from 'lucide-react';
import { GNOSIS_IMAGES } from '../data/lumoData';
import { BadgeItem, GnosisProgressState } from '../types/lumo';
import { playPixelClick } from '../utils/pixelAudio';
import {
  ClayBeaker,
  ClayBook,
  ClayFlame,
  ClayFootprint,
  ClayGiftBox,
  ClayMedal,
  ClayNumbers123,
  ClaySmilingStar,
} from './ClayArtIcons';
import { ClayImage } from './ClayImage';
import { TopWidgets } from './TopWidgets';

interface RewardsScreenProps {
  state: GnosisProgressState;
  badges: BadgeItem[];
  unreadCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
  onOpenNotifications: () => void;
  onOpenAllBadges: (badgeId?: string) => void;
}

function renderClayBadgeIcon(badge: BadgeItem) {
  if (badge.iconText === '123') return <ClayNumbers123 size={46} />;
  switch (badge.iconName) {
    case 'footprint':
      return <ClayFootprint size={42} />;
    case 'science':
      return <ClayBeaker size={44} />;
    case 'book':
      return <ClayBook size={42} variant="pink" />;
    case 'flame':
      return <ClayFlame size={42} />;
    default:
      return <ClaySmilingStar size={44} />;
  }
}

function getClayBadgeTileClass(style: BadgeItem['tileStyle']) {
  switch (style) {
    case 'blue':
      return 'clay-badge-blue';
    case 'orange':
      return 'clay-badge-orange';
    case 'green':
      return 'clay-badge-green';
    case 'pink':
      return 'clay-badge-pink';
    case 'purple':
    default:
      return 'clay-badge-purple';
  }
}

export function RewardsScreen({
  state,
  badges,
  unreadCount,
  soundEnabled,
  onToggleSound,
  onBackHome,
  onOpenNotifications,
  onOpenAllBadges,
}: RewardsScreenProps) {
  const weeklyPercent =
    state.weeklyChallengeTarget > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round((state.weeklyChallengeCompleted / state.weeklyChallengeTarget) * 100)
          )
        )
      : 0;
  const unlockedCount = state.unlockedBadgeIds.length;

  return (
    <div className="flex flex-col gap-5 sm:gap-6 xl:grow xl:min-h-[max(calc(100dvh-3rem),760px)] min-w-0">
      {/* Header matching reference Rewards top bar */}
      <header className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              playPixelClick();
              onBackHome();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-full clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 text-ink" strokeWidth={2.6} />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] leading-none">
              Rewards
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-ink-muted drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)] mt-1">
              Keep learning and earn awesome badges &amp; gifts!
            </p>
          </div>
        </div>

        <TopWidgets
          coins={state.coins}
          unreadCount={unreadCount}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenNotifications={onOpenNotifications}
        />
      </header>

      {/* Split Victory Row: Left Text Box + Right Full-Bleed Explorer Image Box (50 / 50) */}
      <section
        aria-label="Rewards celebration"
        className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch min-w-0"
      >
        {/* Left Box: Celebration Message */}
        <div className="clay-banner-lilac !rounded-[24px] sm:!rounded-[32px] px-5 py-5 sm:px-6 sm:py-6 flex flex-col justify-center min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <ClaySmilingStar size={26} />
            <span className="font-display text-sm font-bold text-purple-dark">
              {state.studentName}’s Rewards
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight [text-wrap:balance]">
            Great Job, You’re a Star!
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted mt-2 max-w-md leading-relaxed">
            Keep learning and earn awesome rewards, shiny badges, and mystery gifts.
          </p>
        </div>

        {/* Right Box: Full-Bleed Explorer Portrait with Medal Badge */}
        <div className="relative rounded-[24px] sm:rounded-[32px] border-[1.5px] border-[#C4E672]/36 bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_12px_28px_rgba(0,0,0,0.28)] overflow-hidden min-h-[200px] sm:min-h-[220px] md:min-h-[204px] md:h-full min-w-0">
          <img
            src={
              state.characterLook.style === 'boy'
                ? GNOSIS_IMAGES.gnosisBoySit
                : GNOSIS_IMAGES.gnosisGirlSit
            }
            alt={
              state.characterLook.style === 'boy'
                ? 'Lumo boy explorer celebrating rewards'
                : 'Lumo girl explorer celebrating rewards'
            }
            draggable={false}
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-[50%_26%] select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/14 via-transparent to-transparent"
          />
          <div className="absolute bottom-3 right-3 z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#0C1A0F]/68 backdrop-blur-md border border-[#C4E672]/45 shadow-[0_6px_18px_rgba(0,0,0,0.28)] flex items-center justify-center pointer-events-none">
            <ClayMedal size={36} />
          </div>
        </div>
      </section>

      {/* Your Progress 3-Column Colorful Clay Stats Cards */}
      <section>
        <h2 className="font-display text-base sm:text-lg font-bold text-ink drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] mb-2 px-1">
          Your Progress
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-[22px] border-[1.5px] border-[#74B9FF]/32 bg-[#0D1E34]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 min-w-0">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-bold text-[#96CEFF] leading-tight truncate">
                Lessons Completed
              </span>
              <span className="font-display text-xl sm:text-2xl font-bold text-ink leading-none tabular-nums">
                {state.totalLessonsCompleted}
              </span>
            </div>
            <ClayBook size={26} />
          </div>

          <div className="rounded-[22px] border-[1.5px] border-[#FFCA5E]/32 bg-[#291F09]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 min-w-0">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-bold text-[#FFE096] leading-tight truncate">
                Current Streak
              </span>
              <span className="font-display text-xl sm:text-2xl font-bold text-ink leading-none tabular-nums">
                {state.streakDays}
              </span>
            </div>
            <ClayFlame size={26} />
          </div>

          <div className="rounded-[22px] border-[1.5px] border-[#FA85C4]/32 bg-[#2B1120]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 min-w-0">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-bold text-[#FFB8DF] leading-tight truncate">
                Badges Earned
              </span>
              <span className="font-display text-xl sm:text-2xl font-bold text-ink leading-none tabular-nums">
                {unlockedCount}
              </span>
            </div>
            <ClayMedal size={26} />
          </div>
        </div>
      </section>

      {/* Main Grid: Colorful Badges Showcase + Weekly Challenge */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4 sm:gap-5 items-stretch xl:flex-1 xl:min-h-0">
        {/* Badges */}
        <section className="rounded-[28px] border-[1.5px] border-[#74B9FF]/30 bg-[#0C1B2E]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] p-4 sm:p-5 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base sm:text-lg font-bold text-ink">Badges</h2>
            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onOpenAllBadges();
              }}
              className="font-display text-xs sm:text-sm font-semibold text-[#96CEFF] hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1 content-evenly">
            {badges.map((badge) => {
              const unlocked = state.unlockedBadgeIds.includes(badge.id);
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => {
                    playPixelClick();
                    onOpenAllBadges(badge.id);
                  }}
                  className={`group flex flex-col items-center text-center gap-2 p-2 rounded-[20px] hover:bg-white/10 transition-colors cursor-pointer ${
                    unlocked ? '' : 'opacity-70'
                  }`}
                >
                  <div
                    className={`w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] flex items-center justify-center group-hover:-translate-y-0.5 transition-transform ${
                      unlocked
                        ? getClayBadgeTileClass(badge.tileStyle)
                        : 'rounded-[20px] bg-white/8 border-[1.5px] border-white/18 text-ink-subtle'
                    }`}
                  >
                    {unlocked ? (
                      <span className="scale-90 flex items-center justify-center">
                        {renderClayBadgeIcon(badge)}
                      </span>
                    ) : (
                      <Lock className="w-6 h-6" />
                    )}
                  </div>
                  <span className="font-display text-xs sm:text-sm font-bold text-ink leading-tight">
                    {badge.title}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Weekly Challenge (Green Clay Monster + Pink Gift Box) */}
        <section className="rounded-[28px] border-[1.5px] border-[#FFAD7A]/32 bg-[#2A160B]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-0">
          <div className="flex items-center justify-between shrink-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-ink">Weekly Challenge</h2>
            <ClayGiftBox size={32} />
          </div>

          <div className="relative w-full h-36 xl:h-auto xl:flex-1 xl:min-h-[132px]">
            <ClayImage
              src={GNOSIS_IMAGES.weeklyMonster}
              alt="3D clay smiling green monster standing beside a pink wrapped gift box"
              fallbackIcon="gift"
              className="w-full h-full xl:absolute xl:inset-0 object-cover"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-ink">
              <span>Complete {state.weeklyChallengeTarget} lessons this week</span>
              <span className="font-mono text-xs text-[#FFB899] font-bold tabular-nums">
                {state.weeklyChallengeCompleted} / {state.weeklyChallengeTarget}
              </span>
            </div>
            <div className="h-2.5 w-full mt-2 rounded-full bg-white/12 border border-white/18 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF8A65] transition-all duration-300"
                style={{ width: `${weeklyPercent}%` }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
