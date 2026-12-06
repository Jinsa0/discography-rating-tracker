import { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  Lock,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api';
import { usePreferences } from '../context/PreferencesContext';
import type { BadgeTier, MyBadgesResponse, UnlockedBadge } from '../types';
import { BadgeSvgIcon } from './BadgeSvgIcon';
import { Tooltip } from './Tooltip';

function BadgeIcon({ icon, className }: { icon: UnlockedBadge['icon']; className?: string }) {
  return <BadgeSvgIcon icon={icon} className={className} />;
}

export const TIER_STYLES: Record<BadgeTier, string> = {
  bronze: 'bg-[#cd7f32]/15 border-[#cd7f32]/40 text-[#e6a468]',
  silver: 'bg-[#94a3b8]/15 border-[#94a3b8]/45 text-[#cbd5e1]',
  gold: 'bg-[#e09f5a]/15 border-[#e09f5a]/50 text-[#f3c969] shadow-[0_0_12px_rgba(224,159,90,0.18)]',
  diamond:
    'bg-[#38bdf8]/15 border-[#38bdf8]/55 text-[#7dd3fc] shadow-[0_0_14px_rgba(56,189,248,0.28)]',
  secret:
    'bg-[#a855f7]/15 border-[#a855f7]/50 text-[#d8b4fe] shadow-[0_0_14px_rgba(168,85,247,0.26)]',
  default: 'bg-[#5fb38e]/15 border-[#5fb38e]/40 text-[#7cc9a7]',
};

const TIER_BAR_COLOR: Record<BadgeTier, string> = {
  bronze: 'bg-[#cd7f32]',
  silver: 'bg-[#94a3b8]',
  gold: 'bg-[#e09f5a]',
  diamond: 'bg-[#38bdf8]',
  secret: 'bg-[#a855f7]',
  default: 'bg-[#5fb38e]',
};

function getTierLabel(tier: BadgeTier, lang: 'uk' | 'en'): string {
  switch (tier) {
    case 'bronze':
      return lang === 'uk' ? 'Бронза' : 'Bronze';
    case 'silver':
      return lang === 'uk' ? 'Срібло' : 'Silver';
    case 'gold':
      return lang === 'uk' ? 'Золото' : 'Gold';
    case 'diamond':
      return lang === 'uk' ? 'Діамант' : 'Diamond';
    case 'secret':
      return lang === 'uk' ? 'Секретний' : 'Secret';
    case 'default':
    default:
      return lang === 'uk' ? 'Базовий' : 'Default';
  }
}

function BadgeProgressBar({ badge }: { badge: UnlockedBadge }) {
  if (
    badge.progressCurrent === undefined ||
    badge.progressTarget === undefined ||
    badge.progressTarget === null ||
    badge.progressTarget <= 0
  ) {
    return null;
  }
  const pct = Math.min(100, Math.round((badge.progressCurrent / badge.progressTarget) * 100));
  return (
    <div className="mt-1.5 space-y-0.5">
      <div className="flex items-center justify-between text-[10px] font-mono-num opacity-80">
        <span>
          {badge.progressCurrent} / {badge.progressTarget}
        </span>
        {badge.nextTier && <span className="uppercase">{badge.nextTier}</span>}
      </div>
      <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${TIER_BAR_COLOR[badge.tier]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

interface PublicBadgeShelfProps {
  badges: UnlockedBadge[];
}

/**
 * Public showcase shelf on UserProfilePage.
 * Strict secrecy: renders nothing when there are 0 showcase badges.
 */
export function PublicBadgeShelf({ badges }: PublicBadgeShelfProps) {
  const { lang, t } = usePreferences();
  if (!badges || badges.length === 0) return null;

  return (
    <section className="rounded-2xl bg-[#13151c] border border-white/[0.08] p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2">
        <Trophy className="w-4 h-4 text-[#e09f5a]" />
        <h2 className="font-display text-sm sm:text-base font-bold text-[#f3efe6]">
          {t.badgesShelfTitle}
        </h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {badges.map((badge) => {
          const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
          const reason = lang === 'uk' ? badge.reasonUk : badge.reasonEn;
          const tierTxt = getTierLabel(badge.tier, lang);
          const rarityTxt =
            typeof badge.rarityPercent === 'number'
              ? ` · ${badge.rarityPercent}% ${lang === 'uk' ? 'гравців' : 'users'}`
              : '';
          return (
            <Tooltip key={badge.key} content={`${reason} (${tierTxt}${rarityTxt})`}>
              <div
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 select-none ${
                  TIER_STYLES[badge.tier]
                }`}
              >
                <BadgeIcon icon={badge.icon} className="w-3.5 h-3.5 shrink-0" />
                <span>{title}</span>
                <span className="text-[10px] opacity-75 font-normal">{tierTxt}</span>
                {typeof badge.rarityPercent === 'number' && (
                  <span className="text-[10px] font-mono-num opacity-70 inline-flex items-center gap-0.5">
                    · {badge.rarityPercent}%
                  </span>
                )}
              </div>
            </Tooltip>
          );
        })}
      </div>
    </section>
  );
}

interface OwnerBadgeShelfProps {
  data: MyBadgesResponse | null;
  onUpdated: (next: MyBadgesResponse) => void;
  externalConfigOpen?: boolean;
  onExternalConfigChange?: (open: boolean) => void;
  hideHeaderButton?: boolean;
}

/**
 * Own profile shelf + Badges 2.0 progress, showcase, rarity, and flair configurator.
 */
export function OwnerBadgeShelf({
  data,
  onUpdated,
  externalConfigOpen,
  onExternalConfigChange,
  hideHeaderButton = false,
}: OwnerBadgeShelfProps) {
  const { lang, t } = usePreferences();
  const [internalConfig, setInternalConfig] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [showBadgesDraft, setShowBadgesDraft] = useState(true);
  const [saving, setSaving] = useState(false);
  const [flairBusy, setFlairBusy] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const configuring = externalConfigOpen !== undefined ? externalConfigOpen : internalConfig;
  const setConfiguring = (next: boolean) => {
    if (onExternalConfigChange) {
      onExternalConfigChange(next);
    } else {
      setInternalConfig(next);
    }
  };

  useEffect(() => {
    if (externalConfigOpen && data) {
      setSelectedKeys(data.showcaseKeys);
      setShowBadgesDraft(data.showBadges);
    }
  }, [externalConfigOpen, data]);

  if (!data) return null;
  const inventory = data.allBadges && data.allBadges.length > 0 ? data.allBadges : data.unlocked;
  if (!data.hasAny && inventory.length === 0) return null;

  const openConfig = () => {
    setSelectedKeys(data.showcaseKeys);
    setShowBadgesDraft(data.showBadges);
    setConfiguring(true);
  };

  const toggleBadge = (key: string) => {
    setSelectedKeys((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= data.maxShowcase) return prev;
      return [...prev, key];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.updateBadgeShowcase(selectedKeys, showBadgesDraft);
      onUpdated(updated);
      setConfiguring(false);
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlair = async (key: string) => {
    setFlairBusy(key);
    try {
      const nextKey = data.flairKey === key ? null : key;
      const updated = await api.setFlairBadge(nextKey);
      onUpdated(updated);
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setFlairBusy(null);
    }
  };

  return (
    <section className="rounded-2xl bg-[#13151c] border border-white/[0.08] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-4 h-4 text-[#e09f5a] shrink-0" />
          <h2 className="font-display text-sm sm:text-base font-bold text-[#f3efe6] truncate">
            {t.badgesShelfTitle}
          </h2>
          <span className="text-[11px] font-mono-num text-[#9ca3af]">
            ({data.unlocked.length}/{inventory.length})
          </span>
          {savedToast && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5fb38e]/15 border border-[#5fb38e]/30 text-[11px] font-medium text-[#7cc9a7]">
              <Check className="w-3 h-3" />
              {t.badgesSavedMsg}
            </span>
          )}
        </div>
        {!hideHeaderButton && (
          <button
            type="button"
            onClick={() => (configuring ? setConfiguring(false) : openConfig())}
            className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-[#f3efe6] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {configuring ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>{t.close}</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#e09f5a]" />
                <span>{t.badgesConfigureBtn}</span>
              </>
            )}
          </button>
        )}
      </div>

      {!configuring ? (
        data.showcase.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {data.showcase.map((badge) => {
              const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
              const reason = lang === 'uk' ? badge.reasonUk : badge.reasonEn;
              const isFlair = data.flairKey === badge.key;
              return (
                <Tooltip key={badge.key} content={reason}>
                  <div
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 select-none ${
                      data.showBadges
                        ? TIER_STYLES[badge.tier]
                        : 'bg-white/[0.04] border-white/10 text-[#9ca3af] opacity-70'
                    }`}
                  >
                    <BadgeIcon icon={badge.icon} className="w-3.5 h-3.5 shrink-0" />
                    <span>{title}</span>
                    <span className="text-[10px] opacity-75 font-normal">
                      {getTierLabel(badge.tier, lang)}
                    </span>
                    {typeof badge.rarityPercent === 'number' && (
                      <span className="text-[10px] font-mono-num opacity-70">
                        · {badge.rarityPercent}%
                      </span>
                    )}
                    {isFlair && (
                      <Sparkles className="w-3 h-3 text-[#e09f5a] shrink-0" />
                    )}
                  </div>
                </Tooltip>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[#9ca3af]">
            {lang === 'uk'
              ? 'Відкривайте досягнення за оцінки, дуелі та активність — натисніть «Налаштувати», щоб побачити прогрес.'
              : 'Unlock badges by rating tracks, winning duels, and engaging — click Configure to inspect your progress.'}
          </p>
        )
      ) : (
        <div className="space-y-4 pt-1 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#f3efe6] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showBadgesDraft}
                onChange={(e) => setShowBadgesDraft(e.target.checked)}
                className="w-4 h-4 accent-[#e09f5a] rounded"
              />
              <span>{t.badgesShowOnProfileToggle}</span>
            </label>
            <span className="text-xs font-mono-num text-[#9ca3af]">
              {t.badgesSelectedCount(selectedKeys.length, data.maxShowcase)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {inventory.map((badge) => {
              const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
              const reason = lang === 'uk' ? badge.reasonUk : badge.reasonEn;
              const isUnlocked = badge.unlocked !== false;
              const selected = isUnlocked && selectedKeys.includes(badge.key);
              const isFlair = isUnlocked && data.flairKey === badge.key;
              const disabledShowcase =
                !isUnlocked || (!selected && selectedKeys.length >= data.maxShowcase);

              return (
                <div
                  key={badge.key}
                  className={`rounded-xl p-3 border transition-all flex flex-col justify-between gap-2 ${
                    !isUnlocked
                      ? 'bg-[#0b0c10]/45 border-white/[0.06] text-[#9ca3af] opacity-75'
                      : selected
                        ? `${TIER_STYLES[badge.tier]} ring-1 ring-white/25`
                        : 'bg-[#0b0c10]/70 border-white/[0.08] text-[#d1d5db]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      {isUnlocked ? (
                        <BadgeIcon icon={badge.icon} className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4 opacity-60" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold leading-snug break-words">{title}</span>
                        <span className="text-[10px] font-semibold opacity-80 shrink-0">
                          {isUnlocked
                            ? getTierLabel(badge.tier, lang)
                            : lang === 'uk'
                              ? 'Закрито'
                              : 'Locked'}
                        </span>
                      </div>
                      <div className="text-[11px] opacity-80 leading-snug">{reason}</div>
                      <BadgeProgressBar badge={badge} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                    {typeof badge.rarityPercent === 'number' ? (
                      <span className="text-[10px] font-mono-num opacity-75 inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        <span>{badge.rarityPercent}%</span>
                      </span>
                    ) : (
                      <span />
                    )}

                    {isUnlocked && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={flairBusy === badge.key}
                          onClick={() => void handleToggleFlair(badge.key)}
                          title={
                            lang === 'uk'
                              ? 'Показувати біля нікнейма (Flair)'
                              : 'Show next to nickname (Flair)'
                          }
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            isFlair
                              ? 'bg-[#e09f5a] text-[#0b0c10] border-[#e09f5a]'
                              : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/15 text-current'
                          }`}
                        >
                          {flairBusy === badge.key ? (
                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-2.5 h-2.5" />
                          )}
                          <span>Flair</span>
                        </button>

                        <button
                          type="button"
                          disabled={disabledShowcase}
                          onClick={() => toggleBadge(badge.key)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                            selected
                              ? 'bg-white/20 border-white/40 text-current'
                              : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/15 text-current'
                          }`}
                        >
                          {selected && <Check className="w-2.5 h-2.5" />}
                          <span>{lang === 'uk' ? 'Вітрина' : 'Showcase'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfiguring(false)}
              className="px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#d1d5db] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="px-4 py-1.5 rounded-xl bg-[#e09f5a] hover:bg-[#d18f49] text-xs font-semibold text-[#0b0c10] inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{t.badgesSaveBtn}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
