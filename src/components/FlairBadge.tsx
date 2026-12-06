import { usePreferences } from '../context/PreferencesContext';
import type { BadgeTier, FlairBadgeDTO } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';
import { Tooltip } from './Tooltip';

const FLAIR_TIER_CLASSES: Record<BadgeTier, string> = {
  bronze: 'bg-[#cd7f32]/15 border-[#cd7f32]/40 text-[#e6a468]',
  silver: 'bg-[#94a3b8]/15 border-[#94a3b8]/45 text-[#cbd5e1]',
  gold: 'bg-[#e09f5a]/15 border-[#e09f5a]/50 text-[#f3c969]',
  diamond: 'bg-[#38bdf8]/15 border-[#38bdf8]/55 text-[#7dd3fc] shadow-[0_0_10px_rgba(56,189,248,0.25)]',
  secret: 'bg-[#a855f7]/15 border-[#a855f7]/50 text-[#d8b4fe] shadow-[0_0_10px_rgba(168,85,247,0.25)]',
  default: 'bg-[#5fb38e]/15 border-[#5fb38e]/40 text-[#7cc9a7]',
};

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
  const boxClass = size === 'xs' ? 'w-4 h-4 rounded-md' : 'w-5 h-5 rounded-lg';
  const iconClass = size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <Tooltip content={`${title} (${tierLabel})`} position="top">
      <span
        aria-label={title}
        className={`inline-flex items-center justify-center border shrink-0 align-middle ${boxClass} ${
          FLAIR_TIER_CLASSES[flair.tier] || FLAIR_TIER_CLASSES.default
        }`}
      >
        <BadgeSvgIcon icon={flair.icon} className={iconClass} />
      </span>
    </Tooltip>
  );
}
