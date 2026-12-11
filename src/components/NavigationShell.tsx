import {
  ChevronUp,
  Gamepad2,
  GraduationCap,
  Home,
  Star,
  User,
} from 'lucide-react';
import { getBuddyPreset, GNOSIS_IMAGES } from '../data/lumoData';
import { CharacterLook, GradeLevel, NavTab, SponsorProgram } from '../types/lumo';
import { playPixelClick } from '../utils/pixelAudio';
import { BrandLogo } from './BrandLogo';
import { SidebarSponsorCard } from './SidebarSponsorCard';

interface NavigationShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  studentName: string;
  grade: GradeLevel;
  levelTitle: string;
  childCount: number;
  characterLook: CharacterLook;
  stretchToRow?: boolean;
  sponsors: SponsorProgram[];
  sponsorsLoading?: boolean;
  onSelectSponsor: (sponsor: SponsorProgram) => void;
  onOpenFamilySwitcher: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'learn', label: 'Learn', icon: GraduationCap },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'rewards', label: 'Rewards', icon: Star },
  { id: 'profile', label: 'Profile', icon: User },
];

function MiniClayAvatar({ look }: { look: CharacterLook }) {
  const preset = getBuddyPreset(look.outfitId, look.style);
  const src = preset.avatarImage ?? preset.image;
  const avatarIsTransparent = !preset.avatarImage && Boolean(preset.isTransparent);
  return (
    <div
      className={`w-11 h-11 rounded-[18px] overflow-hidden border-[1.5px] border-white/25 shrink-0 ${
        avatarIsTransparent
          ? 'bg-white/10 flex items-end justify-center pt-0.5'
          : 'bg-purple-soft'
      }`}
    >
      <img
        src={src}
        alt={preset.name}
        referrerPolicy="no-referrer"
        className={
          avatarIsTransparent
            ? 'w-full h-full object-contain'
            : 'w-full h-full object-cover object-top'
        }
      />
    </div>
  );
}

export function NavigationShell({
  activeTab,
  onSelectTab,
  studentName,
  grade,
  levelTitle,
  childCount,
  characterLook,
  stretchToRow = false,
  sponsors,
  sponsorsLoading = false,
  onSelectSponsor,
  onOpenFamilySwitcher,
}: NavigationShellProps) {
  const handleSelect = (tab: NavTab) => {
    playPixelClick();
    onSelectTab(tab);
  };

  return (
    <>
      {/* Desktop Sidebar (xl+) */}
      <aside
        className={`hidden xl:flex w-[240px] 2xl:w-[256px] shrink-0 bg-[#0B170D]/64 backdrop-blur-2xl border-[1.5px] border-white/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_16px_36px_rgba(0,0,0,0.36)] rounded-[32px] ml-4 mt-4 mr-0 flex-col p-5 2xl:p-6 gap-4 2xl:gap-5 overflow-y-auto self-stretch ${
          stretchToRow ? 'mb-6' : 'mb-4 min-h-[calc(100dvh-2rem)]'
        }`}
      >
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          aria-label="Lumo Home"
          className="lumo-brand-trigger group flex items-center gap-3 text-left cursor-pointer min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72] rounded-2xl"
        >
          <BrandLogo sizeClass="w-11 h-11 2xl:w-12 2xl:h-12" />
          <img
            src={GNOSIS_IMAGES.brandWordmark}
            alt="Lumo"
            draggable={false}
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-8 2xl:h-9 w-auto max-w-[132px] object-contain drop-shadow-[0_2px_10px_rgba(176,238,76,0.34)] group-hover:brightness-110 transition-all select-none"
          />
        </button>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`min-h-[44px] flex items-center gap-3.5 px-4 py-2.5 text-[15px] font-display font-semibold cursor-pointer text-left transition-all whitespace-nowrap ${
                  isActive
                    ? 'clay-btn-purple'
                    : 'rounded-full text-ink-muted hover:text-ink hover:bg-purple-soft/60'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={2.3} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Featured School Program Sponsor Carousel */}
        <SidebarSponsorCard
          sponsors={sponsors}
          loading={sponsorsLoading}
          onSelectSponsor={onSelectSponsor}
        />

        {/* Bottom Explorer & Family Switcher Card */}
        <button
          type="button"
          onClick={() => {
            playPixelClick();
            onOpenFamilySwitcher();
          }}
          aria-label={`Switch child profile — ${studentName}, Grade ${grade}`}
          title="Switch child or manage family profiles"
          className="mt-auto w-full min-h-[56px] flex items-center gap-3 p-3 clay-card-interactive cursor-pointer text-left"
        >
          <MiniClayAvatar look={characterLook} />
          <div className="min-w-0 flex-1">
            <div className="font-display text-sm font-bold text-ink truncate">{studentName}</div>
            <div className="text-xs font-semibold text-[#D9F58C] truncate">
              Grade {grade} · {childCount > 1 ? `${childCount} Kids` : levelTitle}
            </div>
          </div>
          <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
        </button>
      </aside>

      {/* Tablet & Compact Laptop Rail (md to xl: 768px–1279px) */}
      <aside
        className={`hidden md:flex xl:hidden w-[82px] shrink-0 bg-[#0B170D]/64 backdrop-blur-2xl border-r-[1.5px] border-white/18 shadow-[inset_-1px_0_0_rgba(255,255,255,0.14)] flex-col items-center py-5 gap-4 overflow-y-auto pl-[env(safe-area-inset-left)] ${
          stretchToRow ? 'self-stretch' : 'sticky top-0 h-[100dvh]'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelect('home')}
          aria-label="Lumo Home"
          className="lumo-brand-trigger w-12 h-12 rounded-full flex items-center justify-center cursor-pointer mb-1 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
        >
          <BrandLogo sizeClass="w-11 h-11" />
        </button>

        <nav aria-label="Main navigation" className="flex flex-col gap-2.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-label={item.label}
                title={item.label}
                className={`w-12 h-12 flex items-center justify-center cursor-pointer transition-all ${
                  isActive
                    ? 'clay-btn-purple'
                    : 'rounded-full text-ink-muted hover:text-ink hover:bg-purple-soft/60'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={2.3} />
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            playPixelClick();
            onOpenFamilySwitcher();
          }}
          aria-label={`Switch Child — ${studentName} (Grade ${grade})`}
          title={`Switch Child — ${studentName} (Grade ${grade})`}
          className="mt-auto cursor-pointer shrink-0"
        >
          <MiniClayAvatar look={characterLook} />
        </button>
      </aside>

      {/* Mobile Bottom Dock (< md) with safe-area padding for portrait & landscape notched devices */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#09140B]/76 backdrop-blur-2xl border-t-[1.5px] border-white/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] pl-[max(0.375rem,env(safe-area-inset-left))] pr-[max(0.375rem,env(safe-area-inset-right))] pt-1.5 pb-[calc(8px+env(safe-area-inset-bottom))] flex items-center justify-around gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex-1 min-w-0 min-h-[46px] flex flex-col items-center justify-center gap-0.5 px-1 py-1 rounded-[16px] cursor-pointer transition-all ${
                isActive
                  ? 'text-purple-dark bg-purple-soft border border-[#C6EA72]/35'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon
                className={`w-5 h-5 shrink-0 ${isActive ? 'fill-purple-clay/20' : ''}`}
                strokeWidth={isActive ? 2.5 : 2.1}
              />
              <span className="font-display text-[11px] font-semibold leading-none truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
