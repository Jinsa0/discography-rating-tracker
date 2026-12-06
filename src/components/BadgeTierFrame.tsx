import { Lock } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { BadgeTier, UnlockedBadge } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';

const MEDALLION_SIZE_CLASSES = {
  md: 'w-12 h-12 sm:w-14 sm:h-14',
  inv: 'w-[52px] h-[52px]',
} as const;

const MEDALLION_RING_CLASSES: Record<BadgeTier, string> = {
  bronze: 'border-2 border-[#cd7f32]/65 shadow-[0_0_10px_rgba(205,127,50,0.2)]',
  silver:
    'border-2 border-[#cbd5e1]/75 ring-2 ring-[#94a3b8]/25 shadow-[0_0_12px_rgba(148,163,184,0.25)]',
  gold: 'border-2 border-[#e09f5a]/85 ring-2 ring-[#f3c969]/30 shadow-[0_0_18px_rgba(224,159,90,0.38)]',
  diamond:
    'border-2 border-[#7dd3fc] ring-2 ring-[#38bdf8]/40 shadow-[0_0_20px_rgba(56,189,248,0.45)]',
  secret:
    'border-2 border-[#c084fc]/85 ring-2 ring-[#a855f7]/35 shadow-[0_0_18px_rgba(168,85,247,0.42)]',
  default: 'border-2 border-[#38bdf8]/65 shadow-[0_0_12px_rgba(56,189,248,0.25)]',
};

function TierPips({ tier }: { tier: BadgeTier }) {
  if (tier === 'secret') {
    return (
      <div className="flex items-center justify-center gap-1 mt-1" aria-hidden="true">
        <span className="px-1.5 py-0.2 rounded-full bg-[#a855f7]/25 border border-[#a855f7]/50 text-[8.5px] font-bold tracking-wider text-[#d8b4fe]">
          SECRET
        </span>
      </div>
    );
  }
  if (tier === 'default') {
    return (
      <div className="flex items-center justify-center mt-1" aria-hidden="true">
        <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
      </div>
    );
  }
  const count = tier === 'bronze' ? 1 : tier === 'silver' ? 2 : tier === 'gold' ? 3 : 4;
  const color =
    tier === 'bronze'
      ? '#cd7f32'
      : tier === 'silver'
        ? '#cbd5e1'
        : tier === 'gold'
          ? '#f3c969'
          : '#7dd3fc';

  return (
    <div className="flex items-center justify-center gap-1 mt-1" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) =>
        tier === 'gold' || tier === 'diamond' ? (
          <svg key={i} viewBox="0 0 10 10" className="w-2 h-2" fill={color}>
            <path d="M5 0.4L6.3 3.7L9.6 5L6.3 6.3L5 9.6L3.7 6.3L0.4 5L3.7 3.7Z" />
          </svg>
        ) : (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: color }}
          />
        )
      )}
    </div>
  );
}

export function BadgeMedallionFrame({
  icon,
  tier,
  size = 'md',
  locked = false,
}: {
  icon: UnlockedBadge['icon'];
  tier: BadgeTier;
  size?: 'md' | 'inv';
  locked?: boolean;
}) {
  const sizeCls = MEDALLION_SIZE_CLASSES[size];

  return (
    <div className="relative inline-flex flex-col items-center justify-center shrink-0">
      <div className="relative inline-flex items-center justify-center">
        {/* Gold flanking laurel branches */}
        {!locked && tier === 'gold' && (
          <svg
            viewBox="0 0 84 64"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-3 -inset-y-1 w-[calc(100%+24px)] h-[calc(100%+8px)]"
          >
            <path
              d="M15 50C7 42 5 26 12 13M10 41c-3-1-5-4-4-7m2-6c-2-2-3-5-1-8m5-4c0-3 2-5 5-5"
              stroke="#e09f5a"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M69 50C77 42 79 26 72 13M74 41c3-1 5-4 4-7m-2-6c2-2 3-5 1-8m-5-4c0-3-2-5-5-5"
              stroke="#e09f5a"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* Diamond faceted crystal halo */}
        {!locked && tier === 'diamond' && (
          <svg
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]"
          >
            <polygon
              points="40,2 67,13 78,40 67,67 40,78 13,67 2,40 13,13"
              stroke="#38bdf8"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
            <path
              d="M40 0l2.5 5.5L40 8l-2.5-2.5L40 0zm0 72l2.5 2.5L40 80l-2.5-5.5L40 72zM0 40l5.5-2.5L8 40l-2.5 2.5L0 40zm72 0l2.5-2.5L80 40l-5.5 2.5L72 40z"
              fill="#7dd3fc"
            />
          </svg>
        )}

        {/* Secret astral ring + sparkles */}
        {!locked && tier === 'secret' && (
          <svg
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none badge-secret-aura absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]"
          >
            <circle
              cx="40"
              cy="40"
              r="36"
              stroke="#c084fc"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <path d="M12 16l1.5 3.5L17 21l-3.5 1.5L12 26l-1.5-3.5L7 21l3.5-1.5Z" fill="#e09f5a" />
            <path d="M68 56l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4Z" fill="#d8b4fe" />
          </svg>
        )}

        <div
          style={{ backgroundColor: '#0f1117' }}
          className={`relative rounded-2xl overflow-hidden flex items-center justify-center ${sizeCls} ${
            locked ? 'border border-white/15' : MEDALLION_RING_CLASSES[tier]
          }`}
        >
          <BadgeSvgIcon
            icon={icon}
            className={`w-full h-full ${locked ? 'grayscale opacity-35' : ''}`}
          />

          {/* Silver steel diagonal sheen */}
          {!locked && tier === 'silver' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-transparent"
            />
          )}
        </div>

        {locked && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#13151c] border border-white/25 text-[#9ca3af] flex items-center justify-center shadow-md"
          >
            <Lock className="w-2.5 h-2.5" />
          </span>
        )}
      </div>

      {!locked && <TierPips tier={tier} />}
    </div>
  );
}

export function BadgeCardOrnaments({
  tier,
  locked = false,
}: {
  tier: BadgeTier;
  locked?: boolean;
}) {
  if (locked) return null;

  if (tier === 'silver') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[#cbd5e1]/60 rounded-tl-sm" />
        <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[#cbd5e1]/60 rounded-tr-sm" />
        <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[#cbd5e1]/60 rounded-bl-sm" />
        <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[#cbd5e1]/60 rounded-br-sm" />
      </div>
    );
  }

  if (tier === 'gold') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <span className="absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#f3c969]/75 rounded-tl-md" />
        <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#f3c969]/75 rounded-tr-md" />
        <span className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#f3c969]/75 rounded-bl-md" />
        <span className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#f3c969]/75 rounded-br-md" />
      </div>
    );
  }

  if (tier === 'diamond') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <div className="absolute inset-[2px] rounded-[inherit] border border-[#7dd3fc]/35" />
        <div className="badge-diamond-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#bae6fd]/25 to-transparent" />
      </div>
    );
  }

  if (tier === 'secret') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <div className="badge-secret-aura absolute inset-0 bg-gradient-to-br from-[#a855f7]/10 via-transparent to-[#e09f5a]/10" />
      </div>
    );
  }

  return null;
}

const SEGMENT_COLORS = ['#cd7f32', '#cbd5e1', '#f3c969', '#38bdf8'] as const;
const SEGMENT_ROMAN = ['I', 'II', 'III', 'IV'] as const;

export function BadgeTierProgressBar({ badge }: { badge: UnlockedBadge }) {
  const { lang } = usePreferences();
  const isUnlocked = badge.unlocked !== false;

  if (isUnlocked && badge.tier === 'diamond') {
    return (
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="px-2 py-0.5 rounded-full bg-[#38bdf8]/20 border border-[#38bdf8]/55 text-[10px] font-bold tracking-wider text-[#7dd3fc]">
          MAX · IV
        </span>
        {typeof badge.progressCurrent === 'number' && (
          <span className="text-[10px] font-mono-num opacity-80">{badge.progressCurrent}</span>
        )}
      </div>
    );
  }

  if (badge.tier === 'secret') {
    return (
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="px-2 py-0.5 rounded-full bg-[#a855f7]/20 border border-[#a855f7]/50 text-[10px] font-bold tracking-wider text-[#d8b4fe]">
          SECRET
        </span>
      </div>
    );
  }

  if (badge.tier === 'default') {
    const done = isUnlocked ? 1 : 0;
    return (
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between text-[10px] font-mono-num opacity-80">
          <span>{done} / 1</span>
          <span>{isUnlocked ? (lang === 'uk' ? 'Активно' : 'Active') : 'Telegram'}</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#38bdf8] transition-all"
            style={{ width: `${done * 100}%` }}
          />
        </div>
      </div>
    );
  }

  const completedCount = !isUnlocked
    ? 0
    : badge.tier === 'bronze'
      ? 1
      : badge.tier === 'silver'
        ? 2
        : badge.tier === 'gold'
          ? 3
          : 4;

  const current = badge.progressCurrent ?? 0;
  const target = badge.progressTarget ?? null;
  const activePct =
    target && target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

  return (
    <div className="mt-2 space-y-1">
      <div className="flex items-center justify-between text-[10px] font-mono-num opacity-85">
        <span>
          {current}
          {target ? ` / ${target}` : ''}
        </span>
        {badge.nextTier && (
          <span className="uppercase text-[9.5px] opacity-80">{badge.nextTier}</span>
        )}
      </div>
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {SEGMENT_ROMAN.map((roman, idx) => {
          const fillPct = idx < completedCount ? 100 : idx === completedCount ? activePct : 0;
          return (
            <div key={roman} className="space-y-0.5">
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${fillPct}%`,
                    backgroundColor: SEGMENT_COLORS[idx],
                  }}
                />
              </div>
              <div className="text-[8.5px] font-mono-num text-center opacity-60 leading-none">
                {roman}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
