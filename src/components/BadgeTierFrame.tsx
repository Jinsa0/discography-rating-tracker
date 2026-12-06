import type { CSSProperties } from 'react';
import { Lock } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { BadgeTier, UnlockedBadge } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';

export interface TierVisual {
  color: string;
  border: string;
  glow: string;
  hoverGlow: string;
  pillBg: string;
  labelUk: string;
  labelEn: string;
  completedSegments: number;
}

export function getTierVisual(tier: BadgeTier): TierVisual {
  switch (tier) {
    case 'bronze':
      return {
        color: '#cd7f32',
        border: 'rgba(205, 127, 50, 0.55)',
        glow: 'rgba(205, 127, 50, 0.22)',
        hoverGlow: 'rgba(205, 127, 50, 0.48)',
        pillBg: 'rgba(205, 127, 50, 0.16)',
        labelUk: 'Бронза I',
        labelEn: 'Bronze I',
        completedSegments: 1,
      };
    case 'silver':
      return {
        color: '#cbd5e1',
        border: 'rgba(203, 213, 225, 0.58)',
        glow: 'rgba(148, 163, 184, 0.24)',
        hoverGlow: 'rgba(203, 213, 225, 0.45)',
        pillBg: 'rgba(148, 163, 184, 0.18)',
        labelUk: 'Срібло II',
        labelEn: 'Silver II',
        completedSegments: 2,
      };
    case 'gold':
      return {
        color: '#e09f5a',
        border: 'rgba(224, 159, 90, 0.68)',
        glow: 'rgba(224, 159, 90, 0.28)',
        hoverGlow: 'rgba(224, 159, 90, 0.55)',
        pillBg: 'rgba(224, 159, 90, 0.18)',
        labelUk: 'Золото III',
        labelEn: 'Gold III',
        completedSegments: 3,
      };
    case 'diamond':
      return {
        color: '#7dd3fc',
        border: 'rgba(56, 189, 248, 0.72)',
        glow: 'rgba(56, 189, 248, 0.3)',
        hoverGlow: 'rgba(56, 189, 248, 0.58)',
        pillBg: 'rgba(56, 189, 248, 0.18)',
        labelUk: 'Діамант IV',
        labelEn: 'Diamond IV',
        completedSegments: 4,
      };
    case 'secret':
      return {
        color: '#a78bfa',
        border: 'rgba(167, 139, 250, 0.65)',
        glow: 'rgba(167, 139, 250, 0.26)',
        hoverGlow: 'rgba(167, 139, 250, 0.56)',
        pillBg: 'rgba(167, 139, 250, 0.18)',
        labelUk: 'SECRET',
        labelEn: 'SECRET',
        completedSegments: 4,
      };
    case 'default':
    default:
      return {
        color: '#38bdf8',
        border: 'rgba(56, 189, 248, 0.55)',
        glow: 'rgba(56, 189, 248, 0.22)',
        hoverGlow: 'rgba(56, 189, 248, 0.46)',
        pillBg: 'rgba(56, 189, 248, 0.16)',
        labelUk: 'DEFAULT',
        labelEn: 'DEFAULT',
        completedSegments: 4,
      };
  }
}

const MEDALLION_SIZE_CLASSES = {
  showcase: 'w-[72px] h-[72px] sm:w-20 sm:h-20 p-1.5',
  inv: 'w-14 h-14 p-1',
  modal: 'w-32 h-32 p-2.5',
} as const;

export function BadgeMedallionFrame({
  icon,
  tier,
  size = 'showcase',
  locked = false,
  isFlair = false,
  muted = false,
  floating = true,
}: {
  icon: UnlockedBadge['icon'];
  tier: BadgeTier;
  size?: 'showcase' | 'inv' | 'modal';
  locked?: boolean;
  isFlair?: boolean;
  muted?: boolean;
  floating?: boolean;
}) {
  const visual = getTierVisual(tier);
  const sizeCls = MEDALLION_SIZE_CLASSES[size];

  const ringStyle: CSSProperties & { '--badge-hover-glow'?: string } = {
    backgroundColor: '#0b0c10',
    borderColor: locked ? 'rgba(148, 163, 184, 0.24)' : visual.border,
    boxShadow: locked ? 'none' : `0 12px 26px -10px ${visual.glow}`,
    '--badge-hover-glow': locked ? 'rgba(148, 163, 184, 0.18)' : visual.hoverGlow,
  };

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      {!locked && tier === 'secret' && (
        <div
          aria-hidden="true"
          className="badge-secret-halo pointer-events-none absolute -inset-1 rounded-full opacity-55 blur-[2px] group-hover:opacity-100 transition-opacity"
        />
      )}

      <div
        style={ringStyle}
        className={`${floating ? 'badge-medallion-float ' : ''}relative rounded-full border-2 flex items-center justify-center overflow-hidden ${sizeCls} ${
          muted ? 'opacity-65' : ''
        }`}
      >
        <BadgeSvgIcon
          icon={icon}
          className={`w-full h-full ${locked ? 'grayscale opacity-35' : ''}`}
        />
      </div>

      {isFlair && !locked && (
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#e09f5a] text-[#0b0c10] shadow-md whitespace-nowrap leading-none">
          Flair
        </span>
      )}

      {locked && (
        <span
          aria-hidden="true"
          style={{ backgroundColor: '#13151c' }}
          className="pointer-events-none absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border border-white/25 text-[#9ca3af] flex items-center justify-center shadow-md"
        >
          <Lock className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );
}

const SEGMENT_COLORS = ['#cd7f32', '#cbd5e1', '#e09f5a', '#7dd3fc'] as const;
const SEGMENT_ROMAN = ['I', 'II', 'III', 'IV'] as const;

export function BadgeTierProgressBar({ badge }: { badge: UnlockedBadge }) {
  const { lang } = usePreferences();
  const isUnlocked = badge.unlocked !== false;
  const visual = getTierVisual(badge.tier);

  if (badge.tier === 'secret') {
    const done = isUnlocked ? 1 : 0;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono-num">
          <span className="text-[#9ca3af]">{lang === 'uk' ? 'Статус' : 'Status'}</span>
          <span className="font-semibold" style={{ color: isUnlocked ? visual.color : '#9ca3af' }}>
            {isUnlocked ? (lang === 'uk' ? 'Розблоковано' : 'Unlocked') : lang === 'uk' ? 'Секретний' : 'Secret'}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
          {SEGMENT_ROMAN.map((roman) => (
            <div key={roman} className="space-y-1 text-center">
              <div
                className="h-1.5 rounded-full transition-all"
                style={{
                  backgroundColor: done ? visual.color : 'rgba(148, 163, 184, 0.22)',
                }}
              />
              <div className="text-[10px] font-mono-num text-[#9ca3af] leading-none">{roman}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (badge.tier === 'default') {
    const done = isUnlocked ? 1 : 0;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono-num">
          <span className="text-[#9ca3af]">{lang === 'uk' ? 'Прогрес' : 'Progress'}</span>
          <span className="font-semibold text-[#f3efe6]">
            {done} / 1 · {isUnlocked ? (lang === 'uk' ? 'Активно' : 'Active') : 'Telegram'}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
          {SEGMENT_ROMAN.map((roman) => (
            <div key={roman} className="space-y-1 text-center">
              <div
                className="h-1.5 rounded-full transition-all"
                style={{
                  backgroundColor: done ? visual.color : 'rgba(148, 163, 184, 0.22)',
                }}
              />
              <div className="text-[10px] font-mono-num text-[#9ca3af] leading-none">{roman}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const completedCount = !isUnlocked ? 0 : visual.completedSegments;
  const current = badge.progressCurrent ?? 0;
  const target = badge.progressTarget ?? null;
  const activePct =
    target && target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-mono-num">
        <span className="text-[#9ca3af]">{lang === 'uk' ? 'Прогрес' : 'Progress'}</span>
        <span className="font-semibold text-[#f3efe6]">
          {current}
          {target ? ` / ${target}` : ''}
          {badge.nextTier ? ` · ${badge.nextTier.toUpperCase()}` : ''}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {SEGMENT_ROMAN.map((roman, idx) => {
          const fillPct = idx < completedCount ? 100 : idx === completedCount ? activePct : 0;
          return (
            <div key={roman} className="space-y-1 text-center">
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: 'rgba(148, 163, 184, 0.22)' }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${fillPct}%`,
                    backgroundColor: SEGMENT_COLORS[idx],
                  }}
                />
              </div>
              <div className="text-[10px] font-mono-num text-[#9ca3af] leading-none">{roman}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
