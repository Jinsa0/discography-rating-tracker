import { Send } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { FlairBadgeDTO } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';
import { getTierVisual } from './BadgeTierFrame';
import { Tooltip } from './Tooltip';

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
  const { lang, theme } = usePreferences();
  if (!flair) return null;

  const visual = getTierVisual(flair.tier, theme);
  const title = lang === 'uk' ? flair.titleUk : flair.titleEn;
  const tierLabel = lang === 'uk' ? visual.labelUk : visual.labelEn;
  const outerClass = size === 'xs' ? 'w-[18px] h-[18px]' : 'w-5 h-5';
  const glyphClass = size === 'xs' ? 'w-[10px] h-[10px]' : 'w-[11px] h-[11px]';

  return (
    <Tooltip content={`${title} · ${tierLabel}`} position="top">
      <span
        aria-label={title}
        style={{ background: visual.rimGradient }}
        className={`inline-flex items-center justify-center rounded-full p-[1px] shrink-0 align-middle ${outerClass}`}
      >
        <span
          style={{
            background: visual.surfaceGradient,
            color: visual.glyph,
          }}
          className="w-full h-full rounded-full flex items-center justify-center"
        >
          <BadgeSvgIcon icon={flair.icon} compact strokeWidth={2.1} className={glyphClass} />
        </span>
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
