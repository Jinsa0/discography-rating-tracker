import { Send } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { BadgeTier, FlairBadgeDTO } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';
import { Tooltip } from './Tooltip';

const FLAIR_TIER_CLASSES: Record<BadgeTier, string> = {
  bronze: 'border-[#cd7f32]/60 shadow-[0_0_6px_rgba(205,127,50,0.22)]',
  silver: 'border-[#cbd5e1]/65 shadow-[0_0_8px_rgba(148,163,184,0.28)]',
  gold: 'border-[#e09f5a]/80 shadow-[0_0_10px_rgba(224,159,90,0.38)]',
  diamond: 'border-[#38bdf8]/85 shadow-[0_0_12px_rgba(56,189,248,0.45)]',
  secret: 'border-[#a855f7]/80 shadow-[0_0_12px_rgba(168,85,247,0.42)]',
  default: 'border-[#5fb38e]/65 shadow-[0_0_6px_rgba(95,179,142,0.25)]',
};

export function TelegramStatusBadge({
  linked,
  size = 'sm',
}: {
  linked?: boolean;
  size?: 'xs' | 'sm';
}) {
  const { lang } = usePreferences();
  if (!linked) return null;

  const label = lang === 'uk' ? 'Telegram підключено' : 'Telegram linked';
  const boxClass = size === 'xs' ? 'w-[18px] h-[18px] rounded-md' : 'w-5 h-5 rounded-lg';
  const iconClass = size === 'xs' ? 'w-2.5 h-2.5' : 'w-3 h-3';

  return (
    <Tooltip content={label} position="top">
      <span
        aria-label={label}
        className={`inline-flex items-center justify-center border border-[#38bdf8]/45 bg-[#38bdf8]/15 text-[#38bdf8] shrink-0 align-middle ${boxClass}`}
      >
        <Send className={iconClass} />
      </span>
    </Tooltip>
  );
}

export function FlairBadge({
  flair,
  size = 'sm',
}: {
  flair?: FlairBadgeDTO | null;
  size?: 'xs' | 'sm';
}) {
  const { lang } = usePreferences();
  if (!flair) return null;

  const title = lang === 'uk' ? flair.titleUk : flair.titleEn;
  const tierLabel = flair.tier.charAt(0).toUpperCase() + flair.tier.slice(1);
  const boxClass = size === 'xs' ? 'w-[18px] h-[18px]' : 'w-5 h-5';

  return (
    <Tooltip content={`${title} (${tierLabel})`} position="top">
      <span
        aria-label={title}
        style={{ backgroundColor: '#0b0c10' }}
        className={`inline-flex items-center justify-center rounded-full border p-0 overflow-hidden shrink-0 align-middle ${boxClass} ${
          FLAIR_TIER_CLASSES[flair.tier] || FLAIR_TIER_CLASSES.default
        }`}
      >
        <BadgeSvgIcon icon={flair.icon} className="w-full h-full" />
      </span>
    </Tooltip>
  );
}

export function UserNameBadges({
  telegramLinked,
  flair,
  size = 'sm',
}: {
  telegramLinked?: boolean;
  flair?: FlairBadgeDTO | null;
  size?: 'xs' | 'sm';
}) {
  if (!telegramLinked && !flair) return null;
  return (
    <span className="inline-flex items-center gap-1 shrink-0 align-middle">
      <TelegramStatusBadge linked={telegramLinked} size={size} />
      <FlairBadge flair={flair} size={size} />
    </span>
  );
}
