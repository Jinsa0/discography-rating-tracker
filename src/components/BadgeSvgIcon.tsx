import { useEffect, useState } from 'react';
import type { UnlockedBadge } from '../types';

export type CustomBadgeIconKey =
  | 'track_rater'
  | 'album_collector'
  | 'artist_explorer'
  | 'perfectionist_100'
  | 'album_closer'
  | 'discography_master'
  | 'music_critic'
  | 'duelist'
  | 'curator'
  | 'social_circle'
  | 'commentator'
  | 'bot_linked'
  | 'night_owl'
  | 'early_bird'
  | 'harsh_judge'
  | 'superfan';

const CUSTOM_BADGE_KEYS = new Set<string>([
  'track_rater',
  'album_collector',
  'artist_explorer',
  'perfectionist_100',
  'album_closer',
  'discography_master',
  'music_critic',
  'duelist',
  'curator',
  'social_circle',
  'commentator',
  'bot_linked',
  'night_owl',
  'early_bird',
  'harsh_judge',
  'superfan',
]);

// Cache missing image keys per session so fallback to SVG is instant without repeated 404s
const MISSING_IMAGE_CACHE = new Set<string>();

export function BadgeSvgIcon({
  icon,
  className = 'w-4 h-4',
}: {
  icon: UnlockedBadge['icon'];
  className?: string;
}) {
  const canTryImage = CUSTOM_BADGE_KEYS.has(icon) && !MISSING_IMAGE_CACHE.has(icon);
  const [imgFailed, setImgFailed] = useState(!canTryImage);

  useEffect(() => {
    setImgFailed(!CUSTOM_BADGE_KEYS.has(icon) || MISSING_IMAGE_CACHE.has(icon));
  }, [icon]);

  if (!imgFailed && CUSTOM_BADGE_KEYS.has(icon)) {
    return (
      <img
        src={`/badges/${icon}.jpg`}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        onError={() => {
          MISSING_IMAGE_CACHE.add(icon);
          setImgFailed(true);
        }}
        className={`${className} rounded-[22%] object-cover select-none`}
      />
    );
  }

  switch (icon) {
    // 4. Стобальник (Perfectionist 100): Цифра 100 у золотому вінку
    case 'perfectionist_100':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={`${className} rounded-[22%]`} aria-hidden="true">
          <defs>
            <radialGradient id="p100-bg" cx="50%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#2b2214" />
              <stop offset="65%" stopColor="#141318" />
              <stop offset="100%" stopColor="#0f1117" />
            </radialGradient>
            <linearGradient id="p100-gold" x1="10%" y1="5%" x2="90%" y2="95%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#e09f5a" />
              <stop offset="100%" stopColor="#9a5514" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#p100-bg)" />
          <rect x="2.5" y="2.5" width="59" height="59" rx="12" stroke="url(#p100-gold)" strokeWidth="1.5" opacity="0.45" />
          {/* Top crown star */}
          <path
            d="M32 7.5l1.3 2.9 3.1.4-2.3 2.1.6 3.1L32 14.4 29.3 16l.6-3.1-2.3-2.1 3.1-.4L32 7.5z"
            fill="url(#p100-gold)"
          />
          {/* Left laurel branch & leaves (cleanly outside center text) */}
          <path d="M21 51c-7.5-4.5-11.5-12.5-11.5-21 0-5.5 2-10.5 5.5-14" stroke="url(#p100-gold)" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="12.5" cy="21" rx="2.2" ry="4.2" transform="rotate(-35 12.5 21)" fill="url(#p100-gold)" />
          <ellipse cx="9.8" cy="29.5" rx="2.2" ry="4.4" transform="rotate(-15 9.8 29.5)" fill="url(#p100-gold)" />
          <ellipse cx="10.8" cy="38.5" rx="2.2" ry="4.4" transform="rotate(15 10.8 38.5)" fill="url(#p100-gold)" />
          <ellipse cx="15.2" cy="46.2" rx="2.2" ry="4.2" transform="rotate(42 15.2 46.2)" fill="url(#p100-gold)" />
          {/* Right laurel branch & leaves */}
          <path d="M43 51c7.5-4.5 11.5-12.5 11.5-21 0-5.5-2-10.5-5.5-14" stroke="url(#p100-gold)" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="51.5" cy="21" rx="2.2" ry="4.2" transform="rotate(35 51.5 21)" fill="url(#p100-gold)" />
          <ellipse cx="54.2" cy="29.5" rx="2.2" ry="4.4" transform="rotate(15 54.2 29.5)" fill="url(#p100-gold)" />
          <ellipse cx="53.2" cy="38.5" rx="2.2" ry="4.4" transform="rotate(-15 53.2 38.5)" fill="url(#p100-gold)" />
          <ellipse cx="48.8" cy="46.2" rx="2.2" ry="4.2" transform="rotate(-42 48.8 46.2)" fill="url(#p100-gold)" />
          {/* Bottom ribbon tie */}
          <path d="M24 53.5h16" stroke="url(#p100-gold)" strokeWidth="2.6" strokeLinecap="round" />
          {/* Clean centered 100 */}
          <text
            x="32"
            y="38.5"
            textAnchor="middle"
            fill="url(#p100-gold)"
            fontSize="16.5"
            fontWeight="900"
            letterSpacing="-0.5"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            100
          </text>
        </svg>
      );

    // 7. Критик (Music Critic): Перо поверх нотного аркуша
    case 'music_critic':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={`${className} rounded-[22%]`} aria-hidden="true">
          <defs>
            <radialGradient id="mc-bg" cx="45%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#25212a" />
              <stop offset="100%" stopColor="#0f1117" />
            </radialGradient>
            <linearGradient id="mc-sheet" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f8f4ec" />
              <stop offset="100%" stopColor="#d6cfc2" />
            </linearGradient>
            <linearGradient id="mc-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#e09f5a" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#mc-bg)" />
          <rect x="2.5" y="2.5" width="59" height="59" rx="12" stroke="#e09f5a" strokeWidth="1.4" opacity="0.4" />
          {/* Music score sheet on left */}
          <rect x="11" y="13" width="29" height="38" rx="4" fill="url(#mc-sheet)" />
          {/* Staff lines */}
          <path d="M16 22h19M16 28h19M16 34h14M16 40h11" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          {/* Crisp small note on sheet */}
          <path d="M23 32V20l7-2v9" stroke="#1e293b" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="21.2" cy="32.5" r="2.5" fill="#1e293b" />
          <circle cx="28.2" cy="27.5" r="2.5" fill="#1e293b" />
          {/* Sculpted golden fountain quill cleanly positioned on right-bottom */}
          <path
            d="M53 12c-5 0-11 4.2-15.5 11.2L30 35l-2.5 9.5 9.5-2.5 11.8-7.5C54.5 30 56 22 53 12z"
            fill="#0f1117"
            stroke="#0f1117"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M53 12c-5 0-11 4.2-15.5 11.2L30 35l-2.5 9.5 9.5-2.5 11.8-7.5C54.5 30 56 22 53 12z"
            fill="url(#mc-gold)"
          />
          <path d="M31 41l16-18" stroke="#fef9c3" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <circle cx="34.5" cy="37.5" r="1.5" fill="#0f1117" />
        </svg>
      );

    // 15. Суворий суддя (Harsh Judge, secret): Молоток судді + тріснута нота
    case 'harsh_judge':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={`${className} rounded-[22%]`} aria-hidden="true">
          <defs>
            <radialGradient id="hj-bg" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#2e1518" />
              <stop offset="100%" stopColor="#0f1117" />
            </radialGradient>
            <linearGradient id="hj-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#e09f5a" />
              <stop offset="100%" stopColor="#7c2d12" />
            </linearGradient>
            <linearGradient id="hj-red" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="50%" stopColor="#d95d4e" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#hj-bg)" />
          <rect x="2.5" y="2.5" width="59" height="59" rx="12" stroke="#d95d4e" strokeWidth="1.4" opacity="0.45" />
          {/* Judge's gavel on left side */}
          <g transform="rotate(-42 22 25)">
            <rect x="13" y="16" width="18" height="11" rx="2.8" fill="url(#hj-gold)" />
            <rect x="11" y="15" width="4" height="13" rx="1.6" fill="#fde68a" />
            <rect x="29" y="15" width="4" height="13" rx="1.6" fill="#fde68a" />
            <rect x="20" y="27" width="4.4" height="22" rx="2.2" fill="url(#hj-gold)" />
          </g>
          {/* Cracked glowing crimson music note cleanly separated on right side */}
          <path d="M46 15v13" stroke="url(#hj-red)" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M46 15l8-2.5v5.5l-8 2.5" fill="url(#hj-red)" />
          {/* Lower half of note slightly shifted down-left for crisp crack */}
          <path d="M44.5 34v8" stroke="url(#hj-red)" strokeWidth="3.6" strokeLinecap="round" />
          <ellipse cx="40.5" cy="43.5" rx="6" ry="4.5" transform="rotate(-16 40.5 43.5)" fill="url(#hj-red)" />
          {/* Sharp lightning crack line between top & bottom */}
          <path d="M40 31.5l4-2 2.5 2.5 4-2" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    // 16. Суперфанат (Superfan, secret): Нескінченність ∞ поверх платівки
    case 'superfan':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={`${className} rounded-[22%]`} aria-hidden="true">
          <defs>
            <radialGradient id="sf-bg" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#132d24" />
              <stop offset="100%" stopColor="#0f1117" />
            </radialGradient>
            <linearGradient id="sf-vinyl" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2a2f3d" />
              <stop offset="50%" stopColor="#11131a" />
              <stop offset="100%" stopColor="#1f2430" />
            </linearGradient>
            <linearGradient id="sf-inf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="48%" stopColor="#5fb38e" />
              <stop offset="100%" stopColor="#e09f5a" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill="url(#sf-bg)" />
          <rect x="2.5" y="2.5" width="59" height="59" rx="12" stroke="#5fb38e" strokeWidth="1.4" opacity="0.45" />
          {/* Detailed vinyl record */}
          <circle cx="32" cy="32" r="22.5" fill="url(#sf-vinyl)" stroke="#4b5563" strokeWidth="1.4" />
          <circle cx="32" cy="32" r="18" stroke="#374151" strokeWidth="1" opacity="0.7" />
          <circle cx="32" cy="32" r="14" stroke="#374151" strokeWidth="1" opacity="0.55" />
          <circle cx="32" cy="32" r="6.5" fill="#e09f5a" opacity="0.28" />
          <circle cx="32" cy="32" r="2" fill="#0f1117" />
          {/* Dark separation halo + luminous infinity ribbon */}
          <path
            d="M21.5 39.5c-4.4 0-7.5-3.2-7.5-7.5s3.1-7.5 7.5-7.5c5.2 0 8.8 7.5 10.5 7.5s5.3-7.5 10.5-7.5c4.4 0 7.5 3.2 7.5 7.5s-3.1 7.5-7.5 7.5c-5.2 0-8.8-7.5-10.5-7.5s-5.3 7.5-10.5 7.5z"
            stroke="#0f1117"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21.5 39.5c-4.4 0-7.5-3.2-7.5-7.5s3.1-7.5 7.5-7.5c5.2 0 8.8 7.5 10.5 7.5s5.3-7.5 10.5-7.5c4.4 0 7.5 3.2 7.5 7.5s-3.1 7.5-7.5 7.5c-5.2 0-8.8-7.5-10.5-7.5s-5.3 7.5-10.5 7.5z"
            stroke="url(#sf-inf)"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={`${className} rounded-[22%]`} aria-hidden="true">
          <rect width="64" height="64" rx="14" fill="#0f1117" />
          <circle cx="32" cy="32" r="20" stroke="#e09f5a" strokeWidth="2.5" opacity="0.7" />
          <circle cx="32" cy="32" r="6" fill="#e09f5a" />
        </svg>
      );
  }
}
