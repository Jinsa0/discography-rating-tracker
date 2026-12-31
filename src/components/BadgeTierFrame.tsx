import type { CSSProperties } from 'react';
import { Lock } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { BadgeTier, UnlockedBadge } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';

export interface TierVisual {
  color: string;
  glyph: string;
  border: string;
  rimGradient: string;
  surfaceGradient: string;
  grooveColor: string;
  glow: string;
  hoverGlow: string;
  pillBg: string;
  labelUk: string;
  labelEn: string;
  completedSegments: number;
}

function polygonPoints(sides: number, radius: number, offsetDeg = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((i * (360 / sides) + offsetDeg) * Math.PI) / 180;
    pts.push(`${(50 + radius * Math.cos(rad)).toFixed(1)},${(50 + radius * Math.sin(rad)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const GOLD_TICKS = Array.from({ length: 32 }, (_, i) => i * (360 / 32)).filter(
  (deg) => !(deg > 160 && deg < 200)
);
const DIAMOND_OUTER_OCT = polygonPoints(8, 44.5, -22.5);
const DIAMOND_INNER_OCT = polygonPoints(8, 39, -22.5);
const SECRET_OCT_A = polygonPoints(8, 45.5, 0);
const SECRET_OCT_B = polygonPoints(8, 45.5, 22.5);
const SECRET_INNER_OCT = polygonPoints(8, 37.5, 11.25);

export function getTierVisual(
  tier: BadgeTier,
  theme: 'dark' | 'light' = 'dark'
): TierVisual {
  const isLight = theme === 'light';

  switch (tier) {
    case 'bronze':
      return isLight
        ? {
            color: '#9a5514',
            glyph: '#854614',
            border: 'rgba(168, 100, 50, 0.55)',
            rimGradient: 'linear-gradient(135deg, #dfab7e 0%, #a86432 52%, #6e3d19 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #fbf4ec 0%, #eddcc9 68%, #dfc6ac 100%)',
            grooveColor: 'rgba(133, 70, 20, 0.2)',
            glow: 'rgba(168, 100, 50, 0.2)',
            hoverGlow: 'rgba(168, 100, 50, 0.36)',
            pillBg: 'rgba(168, 100, 50, 0.12)',
            labelUk: 'Бронза I',
            labelEn: 'Bronze I',
            completedSegments: 1,
          }
        : {
            color: '#d4956a',
            glyph: '#dca177',
            border: 'rgba(205, 133, 79, 0.45)',
            rimGradient: 'linear-gradient(135deg, #e5b089 0%, #a66437 52%, #4a2b16 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #261c16 0%, #16110e 65%, #0d0a09 100%)',
            grooveColor: 'rgba(220, 161, 119, 0.2)',
            glow: 'rgba(184, 115, 68, 0.22)',
            hoverGlow: 'rgba(212, 149, 106, 0.4)',
            pillBg: 'rgba(205, 133, 79, 0.14)',
            labelUk: 'Бронза I',
            labelEn: 'Bronze I',
            completedSegments: 1,
          };

    case 'silver':
      return isLight
        ? {
            color: '#475569',
            glyph: '#334155',
            border: 'rgba(100, 116, 139, 0.5)',
            rimGradient: 'linear-gradient(135deg, #f8fafc 0%, #94a3b8 52%, #475569 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #f8fafc 0%, #e4eaf1 68%, #cfd9e4 100%)',
            grooveColor: 'rgba(51, 65, 85, 0.2)',
            glow: 'rgba(100, 116, 139, 0.18)',
            hoverGlow: 'rgba(100, 116, 139, 0.34)',
            pillBg: 'rgba(100, 116, 139, 0.12)',
            labelUk: 'Срібло II',
            labelEn: 'Silver II',
            completedSegments: 2,
          }
        : {
            color: '#cbd5e1',
            glyph: '#e2e8f0',
            border: 'rgba(203, 213, 225, 0.45)',
            rimGradient: 'linear-gradient(135deg, #f1f5f9 0%, #94a3b8 52%, #334155 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #222631 0%, #14171f 65%, #0c0e13 100%)',
            grooveColor: 'rgba(226, 232, 240, 0.2)',
            glow: 'rgba(148, 163, 184, 0.22)',
            hoverGlow: 'rgba(203, 213, 225, 0.38)',
            pillBg: 'rgba(148, 163, 184, 0.15)',
            labelUk: 'Срібло II',
            labelEn: 'Silver II',
            completedSegments: 2,
          };

    case 'gold':
      return isLight
        ? {
            color: '#9a5b13',
            glyph: '#8a4f0e',
            border: 'rgba(181, 118, 34, 0.55)',
            rimGradient: 'linear-gradient(135deg, #f7d99c 0%, #c6862a 52%, #7d4e12 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #fdf8ee 0%, #f1e3c7 68%, #e4cfa7 100%)',
            grooveColor: 'rgba(138, 79, 14, 0.22)',
            glow: 'rgba(181, 118, 34, 0.24)',
            hoverGlow: 'rgba(181, 118, 34, 0.4)',
            pillBg: 'rgba(181, 118, 34, 0.13)',
            labelUk: 'Золото III',
            labelEn: 'Gold III',
            completedSegments: 3,
          }
        : {
            color: '#e5b26a',
            glyph: '#f0c47e',
            border: 'rgba(224, 159, 90, 0.52)',
            rimGradient: 'linear-gradient(135deg, #fae0a8 0%, #cc8a3c 52%, #593813 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #272015 0%, #17130d 65%, #0e0b08 100%)',
            grooveColor: 'rgba(240, 196, 126, 0.22)',
            glow: 'rgba(224, 159, 90, 0.26)',
            hoverGlow: 'rgba(224, 159, 90, 0.44)',
            pillBg: 'rgba(224, 159, 90, 0.15)',
            labelUk: 'Золото III',
            labelEn: 'Gold III',
            completedSegments: 3,
          };

    case 'diamond':
      return isLight
        ? {
            color: '#0369a1',
            glyph: '#075985',
            border: 'rgba(2, 132, 199, 0.52)',
            rimGradient: 'linear-gradient(135deg, #e0f2fe 0%, #38bdf8 48%, #0369a1 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #f5fbff 0%, #dceefb 68%, #c2e2f8 100%)',
            grooveColor: 'rgba(7, 89, 133, 0.24)',
            glow: 'rgba(2, 132, 199, 0.24)',
            hoverGlow: 'rgba(2, 132, 199, 0.4)',
            pillBg: 'rgba(2, 132, 199, 0.12)',
            labelUk: 'Діамант IV',
            labelEn: 'Diamond IV',
            completedSegments: 4,
          }
        : {
            color: '#93d5fa',
            glyph: '#bae6fd',
            border: 'rgba(125, 211, 252, 0.55)',
            rimGradient: 'linear-gradient(135deg, #e0f2fe 0%, #58b8eb 48%, #164e63 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #162533 0%, #0e1721 65%, #090e15 100%)',
            grooveColor: 'rgba(186, 230, 253, 0.24)',
            glow: 'rgba(56, 189, 248, 0.28)',
            hoverGlow: 'rgba(125, 211, 252, 0.46)',
            pillBg: 'rgba(56, 189, 248, 0.15)',
            labelUk: 'Діамант IV',
            labelEn: 'Diamond IV',
            completedSegments: 4,
          };

    case 'secret':
      return isLight
        ? {
            color: '#6d28d9',
            glyph: '#5b21b6',
            border: 'rgba(124, 58, 237, 0.5)',
            rimGradient: 'linear-gradient(135deg, #ede9fe 0%, #8b5cf6 50%, #4c1d95 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #f8f5ff 0%, #e7def9 68%, #d5c7f3 100%)',
            grooveColor: 'rgba(91, 33, 182, 0.24)',
            glow: 'rgba(124, 58, 237, 0.26)',
            hoverGlow: 'rgba(124, 58, 237, 0.42)',
            pillBg: 'rgba(124, 58, 237, 0.12)',
            labelUk: 'SECRET',
            labelEn: 'SECRET',
            completedSegments: 4,
          }
        : {
            color: '#c4b5fd',
            glyph: '#e4dcff',
            border: 'rgba(196, 181, 253, 0.52)',
            rimGradient: 'linear-gradient(135deg, #f3e8ff 0%, #a78bfa 46%, #4c1d95 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #261c38 0%, #151021 64%, #0b0812 100%)',
            grooveColor: 'rgba(221, 214, 254, 0.24)',
            glow: 'rgba(167, 139, 250, 0.32)',
            hoverGlow: 'rgba(196, 181, 253, 0.48)',
            pillBg: 'rgba(167, 139, 250, 0.15)',
            labelUk: 'SECRET',
            labelEn: 'SECRET',
            completedSegments: 4,
          };

    case 'default':
    default:
      return isLight
        ? {
            color: '#0284c7',
            glyph: '#0369a1',
            border: 'rgba(14, 165, 233, 0.48)',
            rimGradient: 'linear-gradient(135deg, #bae6fd 0%, #0ea5e9 52%, #075985 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #f3faff 0%, #dceefb 68%, #c7e3f7 100%)',
            grooveColor: 'rgba(3, 105, 161, 0.22)',
            glow: 'rgba(14, 165, 233, 0.18)',
            hoverGlow: 'rgba(14, 165, 233, 0.34)',
            pillBg: 'rgba(14, 165, 233, 0.12)',
            labelUk: 'DEFAULT',
            labelEn: 'DEFAULT',
            completedSegments: 4,
          }
        : {
            color: '#7dd3fc',
            glyph: '#93d5fa',
            border: 'rgba(56, 189, 248, 0.45)',
            rimGradient: 'linear-gradient(135deg, #bae6fd 0%, #38bdf8 52%, #134e6f 100%)',
            surfaceGradient: 'radial-gradient(circle at 32% 28%, #15212c 0%, #0f161f 65%, #0a0e14 100%)',
            grooveColor: 'rgba(147, 213, 250, 0.2)',
            glow: 'rgba(56, 189, 248, 0.2)',
            hoverGlow: 'rgba(56, 189, 248, 0.38)',
            pillBg: 'rgba(56, 189, 248, 0.14)',
            labelUk: 'DEFAULT',
            labelEn: 'DEFAULT',
            completedSegments: 4,
          };
  }
}

export function BadgeStampBackdrop({
  grooveColor,
  tier,
  locked = false,
  showPips = true,
}: {
  grooveColor: string;
  tier: BadgeTier;
  locked?: boolean;
  showPips?: boolean;
}) {
  if (locked) {
    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <circle
          cx="50"
          cy="50"
          r="44.5"
          stroke={grooveColor}
          strokeWidth="1"
          strokeDasharray="3.5 3.5"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    >
      {tier === 'bronze' && (
        <>
          <circle cx="50" cy="50" r="44.5" stroke={grooveColor} strokeWidth="0.95" />
          {showPips && <circle cx="50" cy="91.5" r="1.65" fill="currentColor" opacity="0.85" />}
        </>
      )}

      {tier === 'silver' && (
        <>
          <circle cx="50" cy="50" r="45.5" stroke={grooveColor} strokeWidth="0.9" />
          <circle cx="50" cy="50" r="40.5" stroke={grooveColor} strokeWidth="0.7" opacity="0.85" />
          <line x1="50" y1="4.5" x2="50" y2="9.5" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
          <line x1="95.5" y1="50" x2="90.5" y2="50" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
          <line x1="4.5" y1="50" x2="9.5" y2="50" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
          {showPips && (
            <>
              <circle cx="47.2" cy="91.5" r="1.6" fill="currentColor" opacity="0.88" />
              <circle cx="52.8" cy="91.5" r="1.6" fill="currentColor" opacity="0.88" />
            </>
          )}
        </>
      )}

      {tier === 'gold' && (
        <>
          <circle cx="50" cy="50" r="45.5" stroke={grooveColor} strokeWidth="0.9" />
          <circle cx="50" cy="50" r="39" stroke={grooveColor} strokeWidth="0.7" opacity="0.8" />
          <circle cx="50" cy="50" r="34.5" stroke={grooveColor} strokeWidth="0.55" opacity="0.6" />
          <path
            d="M21 35 A33 33 0 0 1 35 21"
            stroke={grooveColor}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {GOLD_TICKS.map((deg) => (
            <line
              key={deg}
              x1="50"
              y1="5.2"
              x2="50"
              y2="8.4"
              stroke={grooveColor}
              strokeWidth={deg % 90 === 0 ? '1.2' : '0.75'}
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          {showPips && (
            <>
              <circle cx="44.5" cy="91.5" r="1.55" fill="currentColor" opacity="0.9" />
              <circle cx="50" cy="91.5" r="1.55" fill="currentColor" opacity="0.9" />
              <circle cx="55.5" cy="91.5" r="1.55" fill="currentColor" opacity="0.9" />
            </>
          )}
        </>
      )}

      {tier === 'diamond' && (
        <>
          <polygon points={DIAMOND_OUTER_OCT} stroke="currentColor" strokeWidth="0.9" opacity="0.45" />
          <polygon points={DIAMOND_INNER_OCT} stroke={grooveColor} strokeWidth="0.7" />
          <circle cx="50" cy="50" r="33.5" stroke={grooveColor} strokeWidth="0.55" opacity="0.65" />
          <polygon points="50,3.2 52.3,6 50,8.8 47.7,6" fill="currentColor" opacity="0.85" />
          <polygon points="96.8,50 94,52.3 91.2,50 94,47.7" fill="currentColor" opacity="0.75" />
          <polygon points="3.2,50 6,52.3 8.8,50 6,47.7" fill="currentColor" opacity="0.75" />
          {showPips && (
            <>
              <circle cx="42" cy="91.8" r="1.5" fill="currentColor" opacity="0.92" />
              <circle cx="47.3" cy="91.8" r="1.5" fill="currentColor" opacity="0.92" />
              <circle cx="52.7" cy="91.8" r="1.5" fill="currentColor" opacity="0.92" />
              <circle cx="58" cy="91.8" r="1.5" fill="currentColor" opacity="0.92" />
            </>
          )}
        </>
      )}

      {tier === 'secret' && (
        <>
          {/* S1: Double Octagram (two 8-gons rotated by 22.5°) + 4 cardinal diamond gems */}
          <polygon points={SECRET_OCT_A} stroke="currentColor" strokeWidth="0.95" opacity="0.52" />
          <polygon points={SECRET_OCT_B} stroke="currentColor" strokeWidth="0.85" opacity="0.34" />
          <polygon points={SECRET_INNER_OCT} stroke={grooveColor} strokeWidth="0.65" opacity="0.8" />
          <polygon points="50,2.5 52.3,5.5 50,8.5 47.7,5.5" fill="currentColor" opacity="0.9" />
          <polygon points="97.5,50 94.5,52.3 91.5,50 94.5,47.7" fill="currentColor" opacity="0.8" />
          <polygon points="2.5,50 5.5,52.3 8.5,50 5.5,47.7" fill="currentColor" opacity="0.8" />
          {showPips && (
            <polygon points="50,91.5 52.3,94.5 50,97.5 47.7,94.5" fill="currentColor" opacity="0.9" />
          )}
        </>
      )}

      {tier === 'default' && (
        <>
          <circle
            cx="50"
            cy="50"
            r="44.5"
            stroke={grooveColor}
            strokeWidth="1"
            strokeDasharray="14 6"
          />
          <circle cx="50" cy="50" r="39" stroke={grooveColor} strokeWidth="0.65" opacity="0.7" />
        </>
      )}
    </svg>
  );
}

const MEDALLION_SIZE_CLASSES = {
  showcase: {
    outer: 'w-[76px] h-[76px] sm:w-[84px] sm:h-[84px]',
    glyph: 'w-8 h-8 sm:w-9 sm:h-9',
    masterLabel: 'w-9 h-9 sm:w-10 sm:h-10',
    masterGlyph: 'w-5 h-5',
    stroke: 1.6,
  },
  inv: {
    outer: 'w-14 h-14',
    glyph: 'w-6 h-6',
    masterLabel: 'w-7 h-7',
    masterGlyph: 'w-3.5 h-3.5',
    stroke: 1.75,
  },
  modal: {
    outer: 'w-[132px] h-[132px]',
    glyph: 'w-14 h-14',
    masterLabel: 'w-16 h-16',
    masterGlyph: 'w-8 h-8',
    stroke: 1.45,
  },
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
  const { theme } = usePreferences();
  const isLight = theme === 'light';
  const visual = getTierVisual(tier, theme);
  const dims = MEDALLION_SIZE_CLASSES[size];

  const lockedRim = isLight
    ? 'linear-gradient(135deg, #d6d3cd 0%, #b8b3a8 100%)'
    : 'linear-gradient(135deg, rgba(148,163,184,0.28) 0%, rgba(71,85,105,0.16) 100%)';
  const lockedSurface = isLight
    ? 'radial-gradient(circle at 35% 30%, #f1eee8 0%, #e4dfd5 100%)'
    : 'radial-gradient(circle at 35% 30%, #171a22 0%, #0e1016 100%)';
  const lockedGroove = isLight ? 'rgba(24, 24, 27, 0.16)' : 'rgba(148, 163, 184, 0.16)';
  const lockedGlyph = isLight ? 'rgba(87, 83, 78, 0.42)' : 'rgba(156, 163, 175, 0.34)';

  const outerStyle: CSSProperties & { '--badge-hover-glow'?: string } = {
    background: locked ? lockedRim : visual.rimGradient,
    boxShadow: locked ? 'none' : `0 12px 26px -10px ${visual.glow}`,
    '--badge-hover-glow': locked ? 'rgba(148, 163, 184, 0.14)' : visual.hoverGlow,
  };

  const hasSheen = !locked && (tier === 'diamond' || tier === 'secret');
  const isVinylMaster = icon === 'discography_master';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <div
        style={outerStyle}
        className={`${floating ? 'badge-medallion-float ' : ''}relative rounded-full p-[1.75px] ${dims.outer} ${
          muted ? 'opacity-65' : ''
        }`}
      >
        {isVinylMaster ? (
          /* A1: Pressed Vinyl Monolith + Metallic Foil Crown Label */
          <div
            style={{
              background: locked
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
                background: locked ? 'rgba(148,163,184,0.2)' : visual.rimGradient,
                color: locked ? lockedGlyph : '#0b0c10',
              }}
              className={`${dims.masterLabel} relative z-10 rounded-full flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.55)]`}
            >
              <BadgeSvgIcon
                icon="discography_master"
                strokeWidth={1.9}
                className={dims.masterGlyph}
              />
            </div>
            {hasSheen && (
              <div
                aria-hidden="true"
                className="badge-metal-sheen pointer-events-none absolute inset-0"
              />
            )}
          </div>
        ) : (
          <div
            style={{
              background: locked ? lockedSurface : visual.surfaceGradient,
              color: locked ? lockedGlyph : visual.glyph,
              boxShadow: isLight
                ? 'inset 0 1px 2px rgba(255,255,255,0.85), inset 0 -3px 6px rgba(24,24,27,0.08)'
                : 'inset 0 1px 1px rgba(255,255,255,0.12), inset 0 -5px 12px rgba(0,0,0,0.58)',
            }}
            className="relative w-full h-full rounded-full flex items-center justify-center overflow-hidden"
          >
            <BadgeStampBackdrop
              grooveColor={locked ? lockedGroove : visual.grooveColor}
              tier={tier}
              locked={locked}
              showPips={size !== 'inv'}
            />

            {hasSheen && (
              <div
                aria-hidden="true"
                className="badge-metal-sheen pointer-events-none absolute inset-0"
              />
            )}

            <BadgeSvgIcon
              icon={icon}
              strokeWidth={dims.stroke}
              className={`${dims.glyph} relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]`}
            />
          </div>
        )}
      </div>

      {isFlair && !locked && (
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase bg-[#e09f5a] text-[#0b0c10] shadow-md whitespace-nowrap leading-none">
          Flair
        </span>
      )}

      {locked && (
        <span
          aria-hidden="true"
          style={{
            backgroundColor: isLight ? '#ffffff' : '#13151c',
            borderColor: isLight ? 'rgba(24,24,27,0.18)' : 'rgba(255,255,255,0.2)',
          }}
          className="pointer-events-none absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border text-[#9ca3af] flex items-center justify-center shadow-sm"
        >
          <Lock className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );
}

const SEGMENT_COLORS = ['#c68352', '#94a3b8', '#e09f5a', '#7dd3fc'] as const;
const SEGMENT_ROMAN = ['I', 'II', 'III', 'IV'] as const;

export function BadgeTierProgressBar({ badge }: { badge: UnlockedBadge }) {
  const { lang, theme } = usePreferences();
  const isUnlocked = badge.unlocked !== false;
  const visual = getTierVisual(badge.tier, theme);

  if (badge.tier === 'secret') {
    const done = isUnlocked ? 1 : 0;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono-num">
          <span className="text-[#9ca3af]">{lang === 'uk' ? 'Статус' : 'Status'}</span>
          <span className="font-semibold" style={{ color: isUnlocked ? visual.color : '#9ca3af' }}>
            {isUnlocked
              ? lang === 'uk'
                ? 'Розблоковано'
                : 'Unlocked'
              : lang === 'uk'
                ? 'Секретний'
                : 'Secret'}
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
