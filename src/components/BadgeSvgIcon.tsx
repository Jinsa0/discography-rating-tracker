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

export function BadgeSvgIcon({
  icon,
  className = 'w-full h-full',
}: {
  icon: UnlockedBadge['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'discography_master':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Bottom Mint Vinyl */}
          <ellipse cx="32" cy="50" rx="18" ry="5.5" fill="#326e53" />
          <ellipse cx="32" cy="48" rx="18" ry="5.5" fill="#5fb38e" />
          <path
            d="M18 49.2 C21 51 25.5 51.8 30 52"
            stroke="#f3efe6"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.45"
          />
          <ellipse cx="32" cy="48" rx="5.5" ry="1.8" fill="#0b0c10" />
          {/* Middle Amber Vinyl */}
          <ellipse cx="32" cy="43" rx="18" ry="5.5" fill="#0b0c10" opacity="0.45" />
          <ellipse cx="32" cy="41.8" rx="18" ry="5.5" fill="#9c6429" />
          <ellipse cx="32" cy="39.8" rx="18" ry="5.5" fill="#e09f5a" />
          <path
            d="M46 38.5 C43.5 37 39.5 36.2 35 36.1"
            stroke="#f3efe6"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.45"
          />
          <ellipse cx="32" cy="39.8" rx="5.5" ry="1.8" fill="#0b0c10" />
          {/* Top Coral Vinyl */}
          <ellipse cx="32" cy="34.8" rx="18" ry="5.5" fill="#0b0c10" opacity="0.45" />
          <ellipse cx="32" cy="33.6" rx="18" ry="5.5" fill="#8f3025" />
          <ellipse cx="32" cy="31.6" rx="18" ry="5.5" fill="#d95d4e" />
          <path
            d="M18 30.4 C21.5 28.6 26.5 27.9 31.5 28"
            stroke="#f3efe6"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.45"
          />
          <ellipse cx="32" cy="31.6" rx="5.5" ry="1.8" fill="#0b0c10" />
          <ellipse cx="32" cy="31.6" rx="2" ry="0.7" fill="#f3efe6" />
          {/* Royal Crown */}
          <path
            d="M19 28 L17 15 L25.5 21.5 L32 12 L38.5 21.5 L47 15 L45 28 Z"
            fill="#6d28d9"
            transform="translate(0,1.8)"
          />
          <path d="M19 28 L17 15 L25.5 21.5 L32 12 L38.5 21.5 L47 15 L45 28 Z" fill="#a78bfa" />
          <rect x="19" y="25.5" width="26" height="3.2" rx="1.6" fill="#f3efe6" opacity="0.9" />
          <circle cx="17" cy="14" r="2" fill="#e09f5a" />
          <circle cx="32" cy="11" r="2.4" fill="#f3efe6" />
          <circle cx="47" cy="14" r="2" fill="#e09f5a" />
        </svg>
      );

    case 'track_rater':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Headphone Band */}
          <path
            d="M14 35 C14 21 22 13 32 13 C42 13 50 21 50 35"
            stroke="#326e53"
            strokeWidth="5.5"
            strokeLinecap="round"
            transform="translate(0,2)"
          />
          <path
            d="M14 35 C14 21 22 13 32 13 C42 13 50 21 50 35"
            stroke="#5fb38e"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M22 16.5 C25.5 14.8 28.5 14.3 32 14.3"
            stroke="#f3efe6"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.5"
          />
          {/* Left Earcup */}
          <rect x="10" y="33" width="6.5" height="15" rx="3.2" fill="#326e53" />
          <rect x="10" y="31" width="6.5" height="15" rx="3.2" fill="#5fb38e" />
          <rect x="16.5" y="33" width="3.5" height="11" rx="1.7" fill="#f3efe6" opacity="0.85" />
          {/* Right Earcup */}
          <rect x="47.5" y="33" width="6.5" height="15" rx="3.2" fill="#326e53" />
          <rect x="47.5" y="31" width="6.5" height="15" rx="3.2" fill="#5fb38e" />
          <rect x="44" y="33" width="3.5" height="11" rx="1.7" fill="#f3efe6" opacity="0.85" />
          {/* Clean Beamed Music Note (Centered) */}
          <g transform="translate(-2.2,1.5)">
            <ellipse
              cx="26.5"
              cy="43.5"
              rx="4"
              ry="3"
              transform="rotate(-18 26.5 43.5)"
              fill="#9c6429"
            />
            <ellipse
              cx="38.5"
              cy="40.5"
              rx="4"
              ry="3"
              transform="rotate(-18 38.5 40.5)"
              fill="#9c6429"
            />
            <path
              d="M29.8 42.5 V26.5 L41.8 23.5 V39.5"
              stroke="#9c6429"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g transform="translate(-2.2,0)">
            <ellipse
              cx="26.5"
              cy="43.5"
              rx="4"
              ry="3"
              transform="rotate(-18 26.5 43.5)"
              fill="#e09f5a"
            />
            <ellipse
              cx="38.5"
              cy="40.5"
              rx="4"
              ry="3"
              transform="rotate(-18 38.5 40.5)"
              fill="#e09f5a"
            />
            <path
              d="M29.8 42.5 V26.5 L41.8 23.5 V39.5"
              stroke="#e09f5a"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M29.8 26.5 L41.8 23.5 V26.8 L29.8 29.8 Z" fill="#e09f5a" />
          </g>
        </svg>
      );

    case 'album_collector':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="12" y="45" width="40" height="5" rx="2.5" fill="#526075" />
          <rect x="12" y="43" width="40" height="5" rx="2.5" fill="#f3efe6" opacity="0.85" />
          <rect x="15" y="21" width="8" height="22" rx="2" fill="#326e53" />
          <rect x="15" y="19" width="8" height="22" rx="2" fill="#5fb38e" />
          <rect x="25" y="16" width="9" height="27" rx="2" fill="#9c6429" />
          <rect x="25" y="14" width="9" height="27" rx="2" fill="#e09f5a" />
          <rect x="36" y="22" width="8" height="21" rx="2" fill="#8f3025" />
          <rect x="36" y="20" width="8" height="21" rx="2" fill="#d95d4e" />
          <rect x="46" y="18" width="5" height="25" rx="2" fill="#a78bfa" />
        </svg>
      );

    case 'artist_explorer':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Mic Capsule */}
          <rect
            x="24"
            y="13.5"
            width="16"
            height="24"
            rx="8"
            fill="#8f3025"
            transform="translate(0,2)"
          />
          <rect x="24" y="13.5" width="16" height="24" rx="8" fill="#d95d4e" />
          {/* Grille Lines */}
          <path
            d="M27.5 19.5 H36.5 M26.5 23.5 H37.5 M27.5 27.5 H36.5"
            stroke="#f3efe6"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.65"
          />
          <rect x="24" y="30.5" width="16" height="2.2" fill="#8f3025" opacity="0.5" />
          {/* Side Mounts & U-Bracket */}
          <circle cx="19" cy="29.5" r="2.2" fill="#e09f5a" />
          <circle cx="45" cy="29.5" r="2.2" fill="#e09f5a" />
          <path
            d="M19 30 A13 13 0 0 0 45 30"
            stroke="#e09f5a"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Stem & Weighted Base */}
          <path
            d="M32 43 V50"
            stroke="#f3efe6"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M21 51 C21 48.5 25.5 48 32 48 C38.5 48 43 48.5 43 51 C43 52.5 38.5 53 32 53 C25.5 53 21 52.5 21 51 Z"
            fill="#526075"
          />
          <path
            d="M21 50 C21 48 25.5 47.5 32 47.5 C38.5 47.5 43 48 43 50 C43 51.3 38.5 51.8 32 51.8 C25.5 51.8 21 51.3 21 50 Z"
            fill="#f3efe6"
            opacity="0.9"
          />
        </svg>
      );

    case 'perfectionist_100':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Left Laurel Branch */}
          <path
            d="M25 49 C15 44 12 31 18 19"
            stroke="#9c6429"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse
            cx="14.5"
            cy="23"
            rx="4.5"
            ry="2.2"
            transform="rotate(-55 14.5 23)"
            fill="#e09f5a"
          />
          <ellipse
            cx="12.8"
            cy="31"
            rx="4.8"
            ry="2.2"
            transform="rotate(-75 12.8 31)"
            fill="#e09f5a"
          />
          <ellipse
            cx="14.5"
            cy="39"
            rx="4.8"
            ry="2.2"
            transform="rotate(-110 14.5 39)"
            fill="#e09f5a"
          />
          <ellipse
            cx="20"
            cy="45.5"
            rx="4.5"
            ry="2.2"
            transform="rotate(-145 20 45.5)"
            fill="#e09f5a"
          />
          <ellipse
            cx="20"
            cy="17.5"
            rx="4"
            ry="2"
            transform="rotate(-30 20 17.5)"
            fill="#f3efe6"
            opacity="0.85"
          />
          {/* Right Laurel Branch */}
          <path
            d="M39 49 C49 44 52 31 46 19"
            stroke="#9c6429"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse
            cx="49.5"
            cy="23"
            rx="4.5"
            ry="2.2"
            transform="rotate(55 49.5 23)"
            fill="#e09f5a"
          />
          <ellipse
            cx="51.2"
            cy="31"
            rx="4.8"
            ry="2.2"
            transform="rotate(75 51.2 31)"
            fill="#e09f5a"
          />
          <ellipse
            cx="49.5"
            cy="39"
            rx="4.8"
            ry="2.2"
            transform="rotate(110 49.5 39)"
            fill="#e09f5a"
          />
          <ellipse
            cx="44"
            cy="45.5"
            rx="4.5"
            ry="2.2"
            transform="rotate(145 44 45.5)"
            fill="#e09f5a"
          />
          <ellipse
            cx="44"
            cy="17.5"
            rx="4"
            ry="2"
            transform="rotate(30 44 17.5)"
            fill="#f3efe6"
            opacity="0.85"
          />
          {/* Ribbon Tie */}
          <circle cx="32" cy="49.5" r="2.6" fill="#d95d4e" />
          {/* Bold 100 */}
          <text
            x="32"
            y="37.5"
            textAnchor="middle"
            fill="#9c6429"
            fontSize="16.5"
            fontWeight="900"
            fontFamily="system-ui"
            transform="translate(0,1.5)"
          >
            100
          </text>
          <text
            x="32"
            y="37.5"
            textAnchor="middle"
            fill="#f3efe6"
            fontSize="16.5"
            fontWeight="900"
            fontFamily="system-ui"
          >
            100
          </text>
        </svg>
      );

    case 'album_closer':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Jewel Case / CD Packaging */}
          <rect x="13" y="15.5" width="35" height="35" rx="4" fill="#9c6429" />
          <rect x="13" y="13.5" width="35" height="35" rx="4" fill="#e09f5a" />
          {/* Left Plastic Spine (CD Case Hinge) */}
          <path
            d="M13 17.5 C13 15.3 14.8 13.5 17 13.5 H19.5 V48.5 H17 C14.8 48.5 13 46.7 13 44.5 Z"
            fill="#0b0c10"
            opacity="0.32"
          />
          <path d="M19.5 13.5 V48.5" stroke="#f3efe6" strokeWidth="1.2" opacity="0.5" />
          {/* Inner Cover Artwork (Minimalist Disc) */}
          <circle cx="33.5" cy="31" r="9.5" fill="#0b0c10" opacity="0.22" />
          <circle cx="33.5" cy="31" r="3.2" fill="#f3efe6" opacity="0.8" />
          {/* Checkmark Seal */}
          <circle cx="46" cy="45.5" r="9" fill="#326e53" />
          <circle cx="46" cy="44" r="9" fill="#5fb38e" />
          <path
            d="M42.2 44 L44.8 46.7 L50.2 41"
            stroke="#0b0c10"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'music_critic':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Sheet */}
          <rect x="14" y="16" width="27" height="34" rx="4" fill="#334155" />
          <rect x="14" y="14" width="27" height="34" rx="4" fill="#f3efe6" opacity="0.92" />
          <path
            d="M19 22 H34 M19 28 H36 M19 34 H30 M19 40 H26"
            stroke="#0b0c10"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.4"
          />
          {/* Detailed Pencil (rotated) */}
          <g transform="rotate(32 44 34)">
            <rect x="40" y="19" width="7" height="22" rx="1" fill="#e09f5a" />
            <rect x="44.5" y="19" width="2.5" height="22" fill="#9c6429" opacity="0.5" />
            <rect x="40" y="16" width="7" height="3.2" fill="#cbd5e1" />
            <path
              d="M40 13.5 C40 12.1 41.1 11 42.5 11 H44.5 C45.9 11 47 12.1 47 13.5 V16 H40 Z"
              fill="#d95d4e"
            />
            <polygon points="40,41 47,41 43.5,48.5" fill="#f3efe6" />
            <polygon points="42.1,45.5 44.9,45.5 43.5,48.5" fill="#0b0c10" />
          </g>
        </svg>
      );

    case 'duelist':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Left Vinyl */}
          <circle cx="21.5" cy="34" r="13.5" fill="#8f3025" />
          <circle cx="21.5" cy="32" r="13.5" fill="#18181b" stroke="#d95d4e" strokeWidth="2" />
          <circle cx="21.5" cy="32" r="9.5" stroke="#d95d4e" strokeWidth="1" opacity="0.45" />
          <circle cx="21.5" cy="32" r="4.5" fill="#d95d4e" />
          <circle cx="21.5" cy="32" r="1.5" fill="#0b0c10" />
          {/* Right Vinyl */}
          <circle cx="42.5" cy="34" r="13.5" fill="#326e53" />
          <circle cx="42.5" cy="32" r="13.5" fill="#18181b" stroke="#5fb38e" strokeWidth="2" />
          <circle cx="42.5" cy="32" r="9.5" stroke="#5fb38e" strokeWidth="1" opacity="0.45" />
          <circle cx="42.5" cy="32" r="4.5" fill="#5fb38e" />
          <circle cx="42.5" cy="32" r="1.5" fill="#0b0c10" />
          {/* Sharp Clash Lightning Bolt */}
          <path
            d="M35 14 L26 32 H32.5 L29 50 L38.5 31 H32 Z"
            fill="#9c6429"
            transform="translate(0,1.5)"
          />
          <path
            d="M35 14 L26 32 H32.5 L29 50 L38.5 31 H32 Z"
            fill="#e09f5a"
            stroke="#f3efe6"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'curator':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Back Folder + Colored Tabs */}
          <rect x="28" y="15" width="8.5" height="12" rx="2.2" fill="#d95d4e" />
          <rect x="38.5" y="15" width="8.5" height="12" rx="2.2" fill="#e09f5a" />
          <path
            d="M13 24 C13 21.8 14.8 20 17 20 H27 L31 24 H47 C49.2 24 51 25.8 51 28 V44 C51 46.2 49.2 48 47 48 H17 C14.8 48 13 46.2 13 44 Z"
            fill="#326e53"
            transform="translate(0,2)"
          />
          <path
            d="M13 24 C13 21.8 14.8 20 17 20 H27 L31 24 H47 C49.2 24 51 25.8 51 28 V44 C51 46.2 49.2 48 47 48 H17 C14.8 48 13 46.2 13 44 Z"
            fill="#5fb38e"
          />
          {/* Front Flap Detail + Label */}
          <path d="M13 29.5 H51" stroke="#326e53" strokeWidth="1.6" opacity="0.5" />
          <rect x="19" y="34.5" width="15" height="6.5" rx="2" fill="#f3efe6" opacity="0.88" />
          <path
            d="M22 37.8 H31"
            stroke="#0b0c10"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>
      );

    case 'social_circle':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="26" r="7" fill="#5fb38e" />
          <path d="M13 46 C13 39 18 36 24 36 C30 36 35 39 35 46 Z" fill="#5fb38e" />
          <circle cx="40" cy="28" r="6.5" fill="#e09f5a" />
          <path d="M30 46 C30 40 34.5 37 40 37 C45.5 37 50 40 50 46 Z" fill="#e09f5a" />
        </svg>
      );

    case 'commentator':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Back Amber Bubble */}
          <path
            d="M13 21 C13 17.7 15.7 15 19 15 H36 C39.3 15 42 17.7 42 21 V29 C42 32.3 39.3 35 36 35 H21 L15 39 V34.2 C13.8 33.1 13 31.2 13 29 Z"
            fill="#9c6429"
            transform="translate(0,2)"
          />
          <path
            d="M13 21 C13 17.7 15.7 15 19 15 H36 C39.3 15 42 17.7 42 21 V29 C42 32.3 39.3 35 36 35 H21 L15 39 V34.2 C13.8 33.1 13 31.2 13 29 Z"
            fill="#e09f5a"
          />
          <path
            d="M19 22.5 H35 M19 27.5 H29"
            stroke="#0b0c10"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.5"
          />
          {/* Front Mint Bubble */}
          <path
            d="M22 33 C22 29.7 24.7 27 28 27 H45 C48.3 27 51 29.7 51 33 V41 C51 43.2 50.2 45.1 49 46.2 V51 L43 47 H28 C24.7 47 22 44.3 22 41 Z"
            fill="#326e53"
            transform="translate(0,2)"
          />
          <path
            d="M22 33 C22 29.7 24.7 27 28 27 H45 C48.3 27 51 29.7 51 33 V41 C51 43.2 50.2 45.1 49 46.2 V51 L43 47 H28 C24.7 47 22 44.3 22 41 Z"
            fill="#5fb38e"
          />
          <path
            d="M28 34.5 H44 M28 39.5 H38"
            stroke="#0b0c10"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      );

    case 'bot_linked':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="20" fill="#1e293b" />
          <circle cx="32" cy="32" r="20" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="14.5" stroke="#38bdf8" strokeWidth="0.9" opacity="0.3" />
          {/* Telegram Plane with Inner Fold */}
          <path
            d="M17 31.5 L44.5 20.5 L39.5 44 L30.5 37 L26.5 41.5 L27.2 34.5 Z"
            fill="#0284c7"
            transform="translate(0,1.8)"
          />
          <path d="M17 31.5 L44.5 20.5 L39.5 44 L30.5 37 L26.5 41.5 L27.2 34.5 Z" fill="#38bdf8" />
          <path d="M44.5 20.5 L27.2 34.5 L30.5 37 Z" fill="#0369a1" />
          <path
            d="M44.5 20.5 L27.2 34.5"
            stroke="#f3efe6"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      );

    case 'night_owl':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Crescent Moon */}
          <path
            d="M35 15 A17 17 0 1 0 46 43 A13.5 13.5 0 1 1 35 15 Z"
            fill="#6d28d9"
            transform="translate(0,2)"
          />
          <path d="M35 15 A17 17 0 1 0 46 43 A13.5 13.5 0 1 1 35 15 Z" fill="#a78bfa" />
          {/* Sleek Music Note inside crescent */}
          <g transform="translate(0,1.5)">
            <ellipse
              cx="38"
              cy="36"
              rx="4"
              ry="3"
              transform="rotate(-18 38 36)"
              fill="#9c6429"
            />
            <path
              d="M41.2 35 V21.5 C44.5 22 47 24 47.5 26.5"
              stroke="#9c6429"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <ellipse cx="38" cy="36" rx="4" ry="3" transform="rotate(-18 38 36)" fill="#e09f5a" />
          <path
            d="M41.2 35 V21.5 C44.5 22 47 24 47.5 26.5"
            stroke="#e09f5a"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'early_bird':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Sun Rays */}
          <path
            d="M32 10 V15 M32 49 V54 M10 32 H15 M49 32 H54 M16.5 16.5 L20 20 M44 44 L47.5 47.5 M47.5 16.5 L44 20 M20 44 L16.5 47.5"
            stroke="#d95d4e"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Sun Disc */}
          <circle cx="32" cy="34" r="14" fill="#9c6429" />
          <circle cx="32" cy="32" r="14" fill="#e09f5a" />
          {/* Sleek Note centered inside Sun */}
          <ellipse cx="30" cy="36.5" rx="3.4" ry="2.5" transform="rotate(-18 30 36.5)" fill="#0b0c10" />
          <path
            d="M32.8 35.8 V24.5 C35.5 25 37.5 26.8 38 29"
            stroke="#0b0c10"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'harsh_judge':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Cracked Vinyl Record (bottom) */}
          <ellipse cx="28" cy="46.5" rx="16.5" ry="5.5" fill="#326e53" />
          <ellipse cx="28" cy="44.5" rx="16.5" ry="5.5" fill="#5fb38e" />
          <ellipse cx="28" cy="44.5" rx="5.5" ry="1.8" fill="#0b0c10" />
          {/* Jagged Crack splitting the vinyl */}
          <path
            d="M23 40 L27 43.5 L24.5 46 L29.5 50.5"
            stroke="#0b0c10"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Flying Shard + Impact Sparks */}
          <polygon points="14,35 18,33 17,37" fill="#5fb38e" />
          <path
            d="M22 36 L19 32 M31 35 L34 32"
            stroke="#f3efe6"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Judge Gavel striking down */}
          <path d="M37 25 L50 42" stroke="#e09f5a" strokeWidth="4" strokeLinecap="round" />
          <rect
            x="25"
            y="15"
            width="20"
            height="10"
            rx="3"
            fill="#8f3025"
            transform="rotate(-32 35 20) translate(0,2)"
          />
          <rect
            x="25"
            y="15"
            width="20"
            height="10"
            rx="3"
            fill="#d95d4e"
            transform="rotate(-32 35 20)"
          />
        </svg>
      );

    case 'superfan':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Vinyl Record with Grooves & Sheen */}
          <circle cx="32" cy="34" r="20" fill="#0b0c10" />
          <circle cx="32" cy="32" r="20" fill="#18181b" stroke="#5fb38e" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="15.5" stroke="#f3efe6" strokeWidth="1" opacity="0.22" />
          <circle cx="32" cy="32" r="11.5" stroke="#f3efe6" strokeWidth="1" opacity="0.22" />
          <path
            d="M18 22 A17 17 0 0 1 28 15"
            stroke="#f3efe6"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.35"
          />
          <circle cx="32" cy="32" r="6.5" fill="#326e53" />
          <circle cx="32" cy="32" r="2" fill="#0b0c10" />
          {/* Bold Layered Infinity */}
          <path
            d="M19 32 C19 25.5 27 25.5 32 32 C37 38.5 45 38.5 45 32 C45 25.5 37 25.5 32 32 C27 38.5 19 38.5 19 32 Z"
            stroke="#6d28d9"
            strokeWidth="4.2"
            strokeLinecap="round"
            transform="translate(0,2)"
          />
          <path
            d="M19 32 C19 25.5 27 25.5 32 32 C37 38.5 45 38.5 45 32 C45 25.5 37 25.5 32 32 C27 38.5 19 38.5 19 32 Z"
            stroke="#a78bfa"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M19 32 C19 25.5 27 25.5 32 32 C37 38.5 45 38.5 45 32 C45 25.5 37 25.5 32 32 C27 38.5 19 38.5 19 32 Z"
            stroke="#f3efe6"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="20" stroke="#e09f5a" strokeWidth="2.5" opacity="0.7" />
          <circle cx="32" cy="32" r="6" fill="#e09f5a" />
        </svg>
      );
  }
}
