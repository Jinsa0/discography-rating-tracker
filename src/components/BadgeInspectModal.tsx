import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Lock, Sparkles, X } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { UnlockedBadge } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';
import { BadgeTierProgressBar, getTierVisual } from './BadgeTierFrame';

interface BadgeInspectModalProps {
  badge: UnlockedBadge | null;
  isOwner?: boolean;
  isFlair?: boolean;
  flairBusy?: boolean;
  onToggleFlair?: (key: string) => void | Promise<void>;
  onClose: () => void;
}

const LIGHT_TIER_TEXT_COLORS: Record<UnlockedBadge['tier'], string> = {
  bronze: '#9a5514',
  silver: '#475569',
  gold: '#b45309',
  diamond: '#0369a1',
  secret: '#6d28d9',
  default: '#0284c7',
};

export function BadgeInspectModal({
  badge,
  isOwner = false,
  isFlair = false,
  flairBusy = false,
  onToggleFlair,
  onClose,
}: BadgeInspectModalProps) {
  const { lang, theme } = usePreferences();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [tiltTransform, setTiltTransform] = useState(
    'perspective(700px) rotateX(0deg) rotateY(0deg) scale(1)'
  );
  const [glarePos, setGlarePos] = useState({ mx: '50%', my: '50%' });

  useEffect(() => {
    if (!badge) return;
    setTiltTransform('perspective(700px) rotateX(0deg) rotateY(0deg) scale(1)');
    setGlarePos({ mx: '50%', my: '50%' });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [badge, onClose]);

  if (!badge) return null;

  const isUnlocked = badge.unlocked !== false;
  const visual = getTierVisual(badge.tier);
  const tierLabel = isUnlocked
    ? lang === 'uk'
      ? visual.labelUk
      : visual.labelEn
    : lang === 'uk'
      ? 'Закрито'
      : 'Locked';
  const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
  const reason = lang === 'uk' ? badge.reasonUk : badge.reasonEn;
  const tierTextColor = !isUnlocked
    ? theme === 'light'
      ? '#57534e'
      : '#9ca3af'
    : theme === 'light'
      ? LIGHT_TIER_TEXT_COLORS[badge.tier]
      : visual.color;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rotateX = ((0.5 - y) * 20).toFixed(2);
    const rotateY = ((x - 0.5) * 20).toFixed(2);
    setTiltTransform(
      `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.04)`
    );
    setGlarePos({
      mx: `${(x * 100).toFixed(1)}%`,
      my: `${(y * 100).toFixed(1)}%`,
    });
  };

  const handleMouseLeave = () => {
    setTiltTransform('perspective(700px) rotateX(0deg) rotateY(0deg) scale(1)');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="badge-modal-animate relative w-full max-w-md rounded-2xl bg-[#13151c] border border-white/[0.1] p-5 sm:p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'uk' ? 'Закрити' : 'Close'}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-[#9ca3af] hover:text-[#f3efe6] hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 128px 3D-Tilt Stage */}
        <div className="flex flex-col items-center text-center pt-2">
          <div className="relative inline-flex items-center justify-center">
            {isUnlocked && badge.tier === 'secret' && (
              <div
                aria-hidden="true"
                className="badge-secret-halo pointer-events-none absolute -inset-1.5 rounded-full opacity-70 blur-[3px]"
              />
            )}

            <div
              ref={stageRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{
                backgroundColor: '#0b0c10',
                borderColor: isUnlocked ? visual.border : 'rgba(148, 163, 184, 0.28)',
                boxShadow: isUnlocked ? `0 18px 40px -12px ${visual.glow}` : 'none',
                transform: tiltTransform,
                ['--mx' as string]: glarePos.mx,
                ['--my' as string]: glarePos.my,
              }}
              className="badge-tilt-stage relative w-32 h-32 rounded-full flex items-center justify-center border-2 p-2.5 cursor-grab active:cursor-grabbing select-none overflow-hidden"
            >
              <div className="badge-tilt-glare" aria-hidden="true" />
              <BadgeSvgIcon
                icon={badge.icon}
                className={`w-24 h-24 relative z-10 ${!isUnlocked ? 'grayscale opacity-35' : ''}`}
              />
            </div>

            {!isUnlocked && (
              <span
                aria-hidden="true"
                style={{ backgroundColor: '#13151c' }}
                className="pointer-events-none absolute bottom-1 right-1 w-7 h-7 rounded-full border border-white/25 text-[#9ca3af] flex items-center justify-center shadow-lg"
              >
                <Lock className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          <div className="mt-4 space-y-1.5">
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase"
              style={{
                backgroundColor: isUnlocked ? visual.pillBg : 'rgba(148, 163, 184, 0.14)',
                color: tierTextColor,
                border: `1px solid ${isUnlocked ? visual.border : 'rgba(148, 163, 184, 0.3)'}`,
              }}
            >
              {tierLabel}
            </span>
            <h3 className="font-display text-lg font-bold text-[#f3efe6] leading-snug">{title}</h3>
            <p className="text-xs text-[#9ca3af] max-w-xs mx-auto leading-relaxed">{reason}</p>
          </div>
        </div>

        {/* Rarity & 4-segment progress */}
        <div className="rounded-xl bg-[#0b0c10] border border-white/[0.08] p-3.5 space-y-3">
          {typeof badge.rarityPercent === 'number' && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9ca3af]">
                {lang === 'uk' ? 'Рідкість на платформі' : 'Platform rarity'}
              </span>
              <span className="font-semibold font-mono-num text-[#f3efe6]">
                {badge.rarityPercent}% {lang === 'uk' ? 'користувачів' : 'of users'}
              </span>
            </div>
          )}
          <BadgeTierProgressBar badge={badge} />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          {isOwner && isUnlocked && onToggleFlair && (
            <button
              type="button"
              disabled={flairBusy}
              onClick={() => void onToggleFlair(badge.key)}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 ${
                isFlair
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border border-[#e09f5a]/50 text-[#e09f5a]'
                  : 'bg-[#e09f5a] hover:bg-[#d18f49] text-[#0b0c10]'
              }`}
            >
              {flairBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {isFlair
                  ? lang === 'uk'
                    ? 'Активний Flair · Прибрати'
                    : 'Active Flair · Remove'
                  : lang === 'uk'
                    ? 'Поставити як Flair'
                    : 'Set as Flair'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`py-2.5 px-4 rounded-xl text-xs font-medium border border-white/10 text-[#f3efe6] hover:bg-white/[0.06] transition-colors cursor-pointer ${
              !(isOwner && isUnlocked && onToggleFlair) ? 'w-full' : ''
            }`}
          >
            {lang === 'uk' ? 'Закрити' : 'Close'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
