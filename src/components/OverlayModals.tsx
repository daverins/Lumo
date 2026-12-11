import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Gamepad2,
  GraduationCap,
  Heart,
  Home,
  Lock,
  Search,
  Star,
  User,
  Users,
  X,
} from 'lucide-react';
import { GNOSIS_IMAGES } from '../data/lumoData';
import { BadgeItem, GradeLevel, LessonItem, NavTab, NotificationItem } from '../types/lumo';
import { playPixelClick } from '../utils/pixelAudio';
import { BrandLogo } from './BrandLogo';
import {
  ClayBeaker,
  ClayBook,
  ClayCoin,
  ClayFlame,
  ClayFootprint,
  ClayNumbers123,
  ClaySmilingStar,
  ClayTrophy,
} from './ClayArtIcons';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  lessons: LessonItem[];
  lessonProgress: Record<string, number>;
  onOpenLesson: (lesson: LessonItem) => void;
}

export function SearchModal({
  isOpen,
  onClose,
  lessons,
  lessonProgress,
  onOpenLesson,
}: SearchModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = query.trim().toLowerCase();
  const matches = lessons.filter(
    (l) =>
      !trimmed ||
      l.title.toLowerCase().includes(trimmed) ||
      l.subtitle.toLowerCase().includes(trimmed) ||
      l.subject.toLowerCase().includes(trimmed)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search lessons"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="clay-card w-full max-w-[540px] max-h-[85dvh] overflow-hidden flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-ink">Search Lessons</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try Math, Shapes, Dino, Space, or Jungle..."
            className="w-full h-12 pl-11 pr-4 clay-inset text-sm font-semibold text-ink focus:bg-white/12"
          />
        </div>

        <div className="overflow-y-auto flex flex-col gap-2.5 pr-1">
          {matches.map((lesson) => {
            const done = lessonProgress[lesson.id] ?? lesson.completedSteps;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => {
                  playPixelClick();
                  onClose();
                  onOpenLesson(lesson);
                }}
                className="clay-card-interactive p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-ink truncate">
                    {lesson.title}
                  </div>
                  <div className="text-xs font-semibold text-ink-muted capitalize truncate">
                    {lesson.subject} · Grade {lesson.grade} · {lesson.subtitle}
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-purple-clay bg-purple-soft px-3 py-1 rounded-full tabular-nums shrink-0">
                  {done}/{lesson.totalSteps}
                </span>
              </button>
            );
          })}
          {matches.length === 0 && (
            <div className="clay-inset p-6 text-center text-sm font-semibold text-ink-muted">
              No lessons matched “{query}”. Try searching for Math or Space!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
}

export function NotificationsModal({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
}: NotificationsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="clay-card w-full max-w-[480px] max-h-[85dvh] overflow-hidden flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-purple-clay" strokeWidth={2.5} />
            <h2 className="font-display text-xl font-bold text-ink">Updates</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex flex-col gap-2.5 pr-1">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 rounded-2xl border ${
                n.read
                  ? 'bg-white/8 border-white/12'
                  : 'bg-purple-soft border-[#C6EA72]/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-ink">{n.title}</span>
                <span className="font-mono text-[11px] font-bold text-ink-muted">{n.timeAgo}</span>
              </div>
              <p className="text-xs font-semibold text-ink-muted mt-1">{n.message}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            playPixelClick();
            onMarkAllRead();
          }}
          className="clay-btn-purple py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" />
          <span>Mark All Read</span>
        </button>
      </div>
    </div>
  );
}

interface MobileMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  studentName: string;
  grade: GradeLevel;
  levelTitle: string;
  childCount: number;
  coins: number;
  isSupporter?: boolean;
  onOpenSupport?: () => void;
  onOpenFamilySwitcher?: () => void;
}

const MOBILE_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'learn', label: 'Learn', icon: GraduationCap },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'rewards', label: 'Rewards', icon: Star },
  { id: 'profile', label: '3D Buddy Studio', icon: User },
];

export function MobileMenuDrawer({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  studentName,
  grade,
  levelTitle,
  childCount,
  coins,
  isSupporter = false,
  onOpenSupport,
  onOpenFamilySwitcher,
}: MobileMenuDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile menu"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex"
    >
      <div className="w-[min(280px,84vw)] bg-[#0B170D]/78 backdrop-blur-2xl h-full p-5 flex flex-col gap-6 rounded-r-[32px] border-r-[1.5px] border-white/20 shadow-[inset_-1px_0_0_rgba(255,255,255,0.16)] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="lumo-brand-trigger flex items-center gap-2.5 min-w-0">
            <BrandLogo sizeClass="w-11 h-11" />
            <img
              src={GNOSIS_IMAGES.brandWordmark}
              alt="Lumo"
              draggable={false}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-7 w-auto max-w-[120px] object-contain drop-shadow-[0_2px_10px_rgba(176,238,76,0.34)] select-none"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="clay-inset p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-ink truncate">{studentName}</div>
              <div className="text-xs font-semibold text-[#D9F58C] truncate">
                Grade {grade} · {levelTitle}
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-ink shrink-0">
              <ClayCoin size={20} />
              <span>{coins}</span>
            </div>
          </div>

          {onOpenFamilySwitcher && (
            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onClose();
                onOpenFamilySwitcher();
              }}
              className="clay-btn-emerald min-h-[42px] px-4 py-2 text-xs font-display font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>
                {childCount > 1 ? `Switch Child (${childCount})` : 'Add / Switch Child'}
              </span>
            </button>
          )}
        </div>

        <nav className="flex flex-col gap-2.5">
          {MOBILE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playPixelClick();
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-display font-semibold cursor-pointer ${
                  active ? 'clay-btn-purple' : 'clay-btn-white text-ink-muted'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-2 flex flex-col items-center gap-3">
          {onOpenSupport && (
            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onClose();
                onOpenSupport();
              }}
              className={`w-full min-h-[42px] px-4 py-2 text-xs font-display font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                isSupporter ? 'clay-btn-emerald' : 'clay-btn-amber'
              }`}
            >
              <Heart className="w-4 h-4 fill-current shrink-0" />
              <span>
                {isSupporter ? 'Lumo Supporter · Receipts' : 'Support Lumo'}
              </span>
            </button>
          )}
        </div>
      </div>
      <div className="flex-1" onClick={onClose} />
    </div>
  );
}

interface BadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  badges: BadgeItem[];
  unlockedIds: string[];
  selectedBadgeId: string | null;
}

function renderModalClayGlyph(badge: BadgeItem) {
  if (badge.iconText === '123') return <ClayNumbers123 size={34} />;
  switch (badge.iconName) {
    case 'footprint':
      return <ClayFootprint size={30} />;
    case 'science':
      return <ClayBeaker size={32} />;
    case 'book':
      return <ClayBook size={30} variant="pink" />;
    case 'flame':
      return <ClayFlame size={30} />;
    default:
      return <ClaySmilingStar size={32} />;
  }
}

function getModalBadgeClass(style: BadgeItem['tileStyle']) {
  switch (style) {
    case 'blue':
      return 'clay-badge-blue';
    case 'orange':
      return 'clay-badge-orange';
    case 'green':
      return 'clay-badge-green';
    case 'pink':
      return 'clay-badge-pink';
    default:
      return 'clay-badge-purple';
  }
}

export function BadgesModal({
  isOpen,
  onClose,
  badges,
  unlockedIds,
  selectedBadgeId,
}: BadgesModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All Badges"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="clay-card w-full max-w-[560px] max-h-[85dvh] overflow-hidden flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ClayTrophy size={28} />
            <h2 className="font-display text-xl font-bold text-ink">All Badges</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close badges modal"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 pr-1">
          {badges.map((badge) => {
            const unlocked = unlockedIds.includes(badge.id);
            const highlighted = selectedBadgeId === badge.id;
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-[24px] border-[1.5px] flex items-start gap-3.5 ${
                  highlighted
                    ? 'bg-purple-soft border-purple-clay'
                    : 'bg-white/8 border-white/15'
                }`}
              >
                <div
                  className={`w-14 h-14 shrink-0 flex items-center justify-center ${
                    unlocked
                      ? getModalBadgeClass(badge.tileStyle)
                      : 'rounded-[22px] bg-white/8 border-[1.5px] border-white/18 text-ink-subtle'
                  }`}
                >
                  {unlocked ? renderModalClayGlyph(badge) : <Lock className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-ink flex items-center gap-1.5">
                    <span>{badge.title}</span>
                    {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-clay shrink-0" />}
                  </div>
                  <p className="text-xs font-semibold text-ink-muted mt-0.5">{badge.description}</p>
                  <div className="font-display text-[11px] font-bold text-purple-clay mt-1.5">
                    {badge.requirementText}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
