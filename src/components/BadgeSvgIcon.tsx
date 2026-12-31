import {
  Disc3,
  Feather,
  Gavel,
  Headphones,
  MessagesSquare,
  MoonStar,
  Send,
  Swords,
  Tags,
  Users,
} from 'lucide-react';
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
  strokeWidth = 1.65,
  compact = false,
}: {
  icon: UnlockedBadge['icon'];
  className?: string;
  strokeWidth?: number;
  compact?: boolean;
}) {
  const sw = compact ? Math.max(strokeWidth, 2) : strokeWidth;

  switch (icon) {
    case 'discography_master':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M3.5 16.5 2.5 7.5 8 11.2 12 5 16 11.2 21.5 7.5 20.5 16.5Z" />
          <path d="M4.5 19.5h15" />
          {!compact && <circle cx="12" cy="13.2" r="1.15" fill="currentColor" stroke="none" />}
        </svg>
      );

    case 'track_rater':
      return <Headphones className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'album_collector':
      return <Disc3 className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'artist_explorer':
      // C1: Vintage studio condenser microphone
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect x="8.5" y="2.5" width="7" height="11" rx="3.5" />
          {!compact && (
            <path d="M9.5 6h5 M9 8.5h6 M9.5 11h5" strokeWidth={sw * 0.75} opacity="0.7" />
          )}
          <path d="M5.5 10.5v.5a6.5 6.5 0 0 0 13 0v-.5" />
          <path d="M12 17.5v3.5" />
          <path d="M8 21h8" />
        </svg>
      );

    case 'perfectionist_100':
      // B3: Bold geometric 100 + crisp double underline
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M2.8 9.2 5 7V15.8" strokeWidth={sw * 1.18} />
          <path d="M3 15.8h4" strokeWidth={sw * 1.18} />
          <rect x="9.1" y="7" width="5.2" height="8.8" rx="2.6" strokeWidth={sw * 1.18} />
          <rect x="16.2" y="7" width="5.2" height="8.8" rx="2.6" strokeWidth={sw * 1.18} />
          <path d="M4.5 18.8h15" strokeWidth={sw * 0.95} />
          {!compact && <path d="M7.5 21.2h9" strokeWidth={sw * 0.8} opacity="0.7" />}
        </svg>
      );

    case 'album_closer':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12.5 19.9A8 8 0 1 1 19.9 11.5" />
          {!compact && (
            <path d="M7.2 12a4.8 4.8 0 0 1 4.8-4.8" strokeWidth={sw * 0.75} opacity="0.55" />
          )}
          <circle cx="12" cy="12" r="2.1" />
          <path d="m14.8 17.6 2 2.1 4.2-4.4" />
        </svg>
      );

    case 'music_critic':
      return <Feather className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'duelist':
      return <Swords className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'curator':
      return <Tags className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'social_circle':
      return <Users className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'commentator':
      // D1: Dual overlapping speech bubbles
      return <MessagesSquare className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'bot_linked':
      // Optically centered Telegram paper plane
      return (
        <Send
          className={className}
          strokeWidth={sw}
          style={{ transform: 'translate(-1px, 1px)' }}
          aria-hidden="true"
        />
      );

    case 'night_owl':
      return <MoonStar className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'early_bird':
      // Clean sunrise over horizon without arrow
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 5v2.8" />
          <path d="m6.2 7.8 2 2" />
          <path d="m17.8 7.8-2 2" />
          <path d="M3.5 14h2.5" />
          <path d="M18 14h2.5" />
          <path d="M7.5 17.5a4.5 4.5 0 0 1 9 0" />
          <path d="M3 17.5h18" />
          {!compact && <path d="M7 20.5h10" opacity="0.55" strokeWidth={sw * 0.85} />}
        </svg>
      );

    case 'harsh_judge':
      return <Gavel className={className} strokeWidth={sw} aria-hidden="true" />;

    case 'superfan':
      // SF1: Stroke-matched heart pierced cleanly by an arrow (entry & exit flush with outer edge)
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 18.4C12 18.4 5.6 14.3 5.6 10.2A3.45 3.45 0 0 1 12 8.3a3.45 3.45 0 0 1 6.4 1.9C18.4 14.3 12 18.4 12 18.4Z" />
          <path d="M2.2 4.8h2.6V2.2" strokeWidth={sw * 0.9} />
          <path d="M2.8 2.8 7.2 7.2" />
          <path d="M16.4 16.4 21.2 21.2" />
          <path d="M17.2 21.2h4v-4" />
        </svg>
      );

    default:
      return <Disc3 className={className} strokeWidth={sw} aria-hidden="true" />;
  }
}
