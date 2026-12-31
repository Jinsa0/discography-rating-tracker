import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, LayoutGrid, Loader2, Lock, Sparkles, X } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { UnlockedBadge } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';
import {
  BadgeStampBackdrop,
  BadgeTierProgressBar,
  getTierVisual,
} from './BadgeTierFrame';

interface BadgeInspectModalProps {
  badge: UnlockedBadge | null;
  isOwner?: boolean;
  isFlair?: boolean;
  flairBusy?: boolean;
  onToggleFlair?: (key: string) => void | Promise<void>;
  isInShowcase?: boolean;
  showcaseBusy?: boolean;
  showcaseLimitReached?: boolean;
  onToggleShowcase?: (key: string) => void | Promise<void>;
  onClose: () => void;
}

export function BadgeInspectModal({
  badge,
  isOwner = false,
  isFlair = false,
  flairBusy = false,
  onToggleFlair,
  isInShowcase = false,
  showcaseBusy = false,
  showcaseLimitReached = false,
  onToggleShowcase,
  onClose,
}: BadgeInspectModalProps) {
  const { lang, theme } = usePreferences();
  const isLight = theme === 'light';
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
  const visual = getTierVisual(badge.tier, theme);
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
    ? isLight
      ? '#57534e'
      : '#9ca3af'
    : visual.color;

  const lockedRim = isLight
    ? 'linear-gradient(135deg, #d6d3cd 0%, #b8b3a8 100%)'
    : 'linear-gradient(135deg, rgba(148,163,184,0.28) 0%, rgba(71,85,105,0.16) 100%)';
  const lockedSurface = isLight
    ? 'radial-gradient(circle at 35% 30%, #f1eee8 0%, #e4dfd5 100%)'
    : 'radial-gradient(circle at 35% 30%, #171a22 0%, #0e1016 100%)';
  const lockedGroove = isLight ? 'rgba(24, 24, 27, 0.16)' : 'rgba(148, 163, 184, 0.16)';
  const lockedGlyph = isLight ? 'rgba(87, 83, 78, 0.42)' : 'rgba(156, 163, 175, 0.34)';

  const hasSheen = isUnlocked && (badge.tier === 'diamond' || badge.tier === 'secret');
  const isVinylMaster = badge.icon === 'discography_master';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rotateX = ((0.5 - y) * 18).toFixed(2);
    const rotateY = ((x - 0.5) * 18).toFixed(2);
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

  const showOwnerActions = isOwner && isUnlocked && (onToggleFlair || onToggleShowcase);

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

        {/* 132px 3D-Tilt Metallic Stamp Stage */}
        <div className="flex flex-col items-center text-center pt-2">
          <div className="relative inline-flex items-center justify-center">
            <div
              ref={stageRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{
                background: isUnlocked ? visual.rimGradient : lockedRim,
                boxShadow: isUnlocked ? `0 20px 44px -14px ${visual.glow}` : 'none',
                transform: tiltTransform,
                ['--mx' as string]: glarePos.mx,
                ['--my' as string]: glarePos.my,
              }}
              className="badge-tilt-stage relative w-[132px] h-[132px] rounded-full p-[2.5px] cursor-grab active:cursor-grabbing select-none"
            >
              {isVinylMaster ? (
                <div
                  style={{
                    background: !isUnlocked
                      ? lockedSurface
                      : 'conic-gradient(from 38deg, #101219, #242938, #0e1017, #2b233a, #101219)',
                  }}
                  className="relative w-full h-full rounded-full flex items-center justify-center overflow-hidden"
                >
                  <svg
                    viewBox="0 0 100 100"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                  >
                    <circle cx="50" cy="50" r="45" stroke="rgba(255,255,255,0.13)" strokeWidth="0.7" />
                    <circle cx="50" cy="50" r="40" stroke="rgba(255,255,255,0.1)" strokeWidth="0.6" />
                    <circle cx="50" cy="50" r="35" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
                    <circle cx="50" cy="50" r="30" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
                  </svg>
                  <div
                    style={{
                      background: !isUnlocked ? 'rgba(148,163,184,0.2)' : visual.rimGradient,
                      color: !isUnlocked ? lockedGlyph : '#0b0c10',
                    }}
                    className="w-16 h-16 relative z-10 rounded-full flex items-center justify-center shadow-[0_3px_14px_rgba(0,0,0,0.55)]"
                  >
                    <BadgeSvgIcon icon="discography_master" strokeWidth={1.85} className="w-8 h-8" />
                  </div>
                  {hasSheen && (
                    <div
                      aria-hidden="true"
                      className="badge-metal-sheen pointer-events-none absolute inset-0"
                    />
                  )}
                  <div className="badge-tilt-glare" aria-hidden="true" />
                </div>
              ) : (
                <div
                  style={{
                    background: isUnlocked ? visual.surfaceGradient : lockedSurface,
                    color: isUnlocked ? visual.glyph : lockedGlyph,
                    boxShadow: isLight
                      ? 'inset 0 2px 3px rgba(255,255,255,0.85), inset 0 -4px 8px rgba(24,24,27,0.08)'
                      : 'inset 0 1px 2px rgba(255,255,255,0.14), inset 0 -6px 14px rgba(0,0,0,0.6)',
                  }}
                  className="relative w-full h-full rounded-full flex items-center justify-center overflow-hidden"
                >
                  <BadgeStampBackdrop
                    grooveColor={isUnlocked ? visual.grooveColor : lockedGroove}
                    tier={badge.tier}
                    locked={!isUnlocked}
                    showPips
                  />
                  {hasSheen && (
                    <div
                      aria-hidden="true"
                      className="badge-metal-sheen pointer-events-none absolute inset-0"
                    />
                  )}
                  <div className="badge-tilt-glare" aria-hidden="true" />
                  <BadgeSvgIcon
                    icon={badge.icon}
                    strokeWidth={1.45}
                    className="w-14 h-14 relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                  />
                </div>
              )}
            </div>

            {!isUnlocked && (
              <span
                aria-hidden="true"
                style={{
                  backgroundColor: isLight ? '#ffffff' : '#13151c',
                  borderColor: isLight ? 'rgba(24,24,27,0.18)' : 'rgba(255,255,255,0.2)',
                }}
                className="pointer-events-none absolute bottom-1 right-1 w-7 h-7 rounded-full border text-[#9ca3af] flex items-center justify-center shadow-lg"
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

        {/* Clean single-place owner actions */}
        {showOwnerActions ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {onToggleFlair && (
              <button
                type="button"
                disabled={flairBusy}
                onClick={() => void onToggleFlair(badge.key)}
                className={`flex-1 py-2.5 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 ${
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
                      ? 'Прибрати Flair'
                      : 'Remove Flair'
                    : lang === 'uk'
                      ? 'Поставити як Flair'
                      : 'Set as Flair'}
                </span>
              </button>
            )}

            {onToggleShowcase && (
              <button
                type="button"
                disabled={showcaseBusy || (!isInShowcase && showcaseLimitReached)}
                onClick={() => void onToggleShowcase(badge.key)}
                className={`flex-1 py-2.5 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  isInShowcase
                    ? 'bg-[#5fb38e]/15 hover:bg-[#5fb38e]/25 border-[#5fb38e]/45 text-[#5fb38e]'
                    : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/12 text-[#f3efe6]'
                }`}
              >
                {showcaseBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : isInShowcase ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <LayoutGrid className="w-3.5 h-3.5" />
                )}
                <span>
                  {isInShowcase
                    ? lang === 'uk'
                      ? 'На вітрині'
                      : 'In Showcase'
                    : lang === 'uk'
                      ? 'На вітрину'
                      : 'Add to Showcase'}
                </span>
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-medium border border-white/10 text-[#f3efe6] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {lang === 'uk' ? 'Закрити' : 'Close'}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
