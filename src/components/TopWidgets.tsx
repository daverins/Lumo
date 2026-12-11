import { Bell, Heart, Volume2, VolumeX } from 'lucide-react';
import { playPixelClick } from '../utils/pixelAudio';
import { ClayCoin } from './ClayArtIcons';

interface TopWidgetsProps {
  coins: number;
  unreadCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenNotifications: () => void;
  onClickCoins?: () => void;
  onOpenSupport?: () => void;
  isSupporter?: boolean;
}

export function TopWidgets({
  coins,
  unreadCount,
  soundEnabled,
  onToggleSound,
  onOpenNotifications,
  onClickCoins,
  onOpenSupport,
  isSupporter = false,
}: TopWidgetsProps) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
      <button
        type="button"
        onClick={onToggleSound}
        aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
        title={soundEnabled ? 'Sound On' : 'Sound Off'}
        className="w-11 h-11 clay-btn-white flex items-center justify-center cursor-pointer shrink-0"
      >
        {soundEnabled ? (
          <Volume2 className="w-5 h-5 text-purple-clay" strokeWidth={2.3} />
        ) : (
          <VolumeX className="w-5 h-5 text-ink-subtle" strokeWidth={2.3} />
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          playPixelClick();
          onOpenNotifications();
        }}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative w-11 h-11 clay-btn-white flex items-center justify-center cursor-pointer shrink-0"
      >
        <Bell className="w-5 h-5 text-ink" strokeWidth={2.3} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-pink-clay text-white border-[1.5px] border-white font-mono text-[11px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          playPixelClick();
          onClickCoins?.();
        }}
        aria-label={`${coins} gold coins`}
        className="h-11 px-3 sm:px-4 clay-btn-white flex items-center gap-1.5 sm:gap-2 cursor-pointer shrink-0"
      >
        <ClayCoin size={22} className="shrink-0" />
        <span className="font-display text-sm sm:text-base font-bold text-ink tabular-nums">
          {coins}
        </span>
      </button>

      {onOpenSupport && (
        <button
          type="button"
          onClick={() => {
            playPixelClick();
            onOpenSupport();
          }}
          aria-label={
            isSupporter
              ? 'Lumo Supporter — View Support Receipts'
              : 'Support Lumo — Voluntary Parent Gift'
          }
          title={
            isSupporter
              ? 'Lumo Supporter · Receipts'
              : 'Support Lumo (100% Free App)'
          }
          className={`w-11 sm:w-auto h-11 sm:px-3.5 md:px-4 flex items-center justify-center gap-1.5 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer shrink-0 ${
            isSupporter ? 'clay-btn-emerald' : 'clay-btn-amber'
          }`}
        >
          <Heart className="w-4 h-4 fill-current shrink-0" strokeWidth={2.4} />
          <span className="hidden sm:inline">
            {isSupporter ? 'Lumo Supporter' : 'Support Lumo'}
          </span>
        </button>
      )}
    </div>
  );
}
