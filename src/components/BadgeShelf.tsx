import { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api';
import { usePreferences } from '../context/PreferencesContext';
import type { BadgeTier, MyBadgesResponse, UnlockedBadge } from '../types';
import {
  BadgeCardOrnaments,
  BadgeMedallionFrame,
  BadgeTierProgressBar,
} from './BadgeTierFrame';
import { Tooltip } from './Tooltip';

export const TIER_STYLES: Record<BadgeTier, string> = {
  bronze: 'bg-[#cd7f32]/12 border-[#cd7f32]/40 text-[#e6a468]',
  silver: 'bg-[#94a3b8]/12 border-[#cbd5e1]/45 text-[#e2e8f0]',
  gold: 'bg-[#e09f5a]/14 border-[#e09f5a]/55 text-[#f3c969] shadow-[0_0_16px_rgba(224,159,90,0.2)]',
  diamond:
    'bg-[#38bdf8]/14 border-[#7dd3fc]/60 text-[#bae6fd] shadow-[0_0_18px_rgba(56,189,248,0.28)]',
  secret:
    'bg-[#a855f7]/14 border-[#c084fc]/55 text-[#e9d5ff] shadow-[0_0_18px_rgba(168,85,247,0.28)]',
  default: 'bg-[#38bdf8]/10 border-[#38bdf8]/40 text-[#7dd3fc]',
};

function getTierLabel(tier: BadgeTier, lang: 'uk' | 'en'): string {
  switch (tier) {
    case 'bronze':
      return lang === 'uk' ? 'Бронза I' : 'Bronze I';
    case 'silver':
      return lang === 'uk' ? 'Срібло II' : 'Silver II';
    case 'gold':
      return lang === 'uk' ? 'Золото III' : 'Gold III';
    case 'diamond':
      return 'MAX · Diamond IV';
    case 'secret':
      return 'SECRET';
    case 'default':
    default:
      return 'Telegram';
  }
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
    <section className="rounded-2xl bg-[#13151c] border border-white/[0.08] p-4 sm:p-5 space-y-3.5">
      <div className="flex items-center gap-2">
        <Trophy className="w-4 h-4 text-[#e09f5a]" />
        <h2 className="font-display text-sm sm:text-base font-bold text-[#f3efe6]">
          {t.badgesShelfTitle}
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3">
        {badges.map((badge) => {
          const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
          const reason = lang === 'uk' ? badge.reasonUk : badge.reasonEn;
          const tierTxt = getTierLabel(badge.tier, lang);
          return (
            <Tooltip key={badge.key} content={reason}>
              <div
                className={`relative rounded-2xl border p-3 flex flex-col items-center text-center gap-2 select-none overflow-hidden ${
                  TIER_STYLES[badge.tier]
                }`}
              >
                <BadgeCardOrnaments tier={badge.tier} />
                <BadgeMedallionFrame icon={badge.icon} tier={badge.tier} size="md" />
                <div className="min-w-0 w-full space-y-0.5 relative z-10">
                  <div className="text-xs font-bold leading-snug break-words">{title}</div>
                  <div className="text-[10px] opacity-80 flex items-center justify-center gap-1 flex-wrap">
                    <span>{tierTxt}</span>
                    {typeof badge.rarityPercent === 'number' && (
                      <span className="font-mono-num opacity-85">· {badge.rarityPercent}%</span>
                    )}
                  </div>
                </div>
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
 * Own profile shelf + Badges 2.1 medallion showcase, 4-segment progress, rarity, and flair configurator.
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
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3">
            {data.showcase.map((badge) => {
              const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
              const reason = lang === 'uk' ? badge.reasonUk : badge.reasonEn;
              const isFlair = data.flairKey === badge.key;
              return (
                <Tooltip key={badge.key} content={reason}>
                  <div
                    className={`relative rounded-2xl border p-3 flex flex-col items-center text-center gap-2 select-none overflow-hidden ${
                      data.showBadges
                        ? TIER_STYLES[badge.tier]
                        : 'bg-white/[0.04] border-white/10 text-[#9ca3af] opacity-70'
                    }`}
                  >
                    <BadgeCardOrnaments tier={badge.tier} locked={!data.showBadges} />
                    {isFlair && (
                      <span
                        title={lang === 'uk' ? 'Головний бейдж (Flair)' : 'Active Flair'}
                        className="absolute top-2 right-2 z-10 w-5 h-5 rounded-full bg-[#e09f5a]/20 border border-[#e09f5a]/50 text-[#e09f5a] flex items-center justify-center"
                      >
                        <Sparkles className="w-3 h-3" />
                      </span>
                    )}
                    <BadgeMedallionFrame icon={badge.icon} tier={badge.tier} size="md" />
                    <div className="min-w-0 w-full space-y-0.5 relative z-10">
                      <div className="text-xs font-bold leading-snug break-words">{title}</div>
                      <div className="text-[10px] opacity-80 flex items-center justify-center gap-1 flex-wrap">
                        <span>{getTierLabel(badge.tier, lang)}</span>
                        {typeof badge.rarityPercent === 'number' && (
                          <span className="font-mono-num opacity-85">· {badge.rarityPercent}%</span>
                        )}
                      </div>
                    </div>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                  className={`relative rounded-2xl p-3.5 border transition-all flex flex-col justify-between gap-2.5 overflow-hidden ${
                    !isUnlocked
                      ? 'bg-[#0b0c10]/55 border-white/[0.07] text-[#9ca3af]'
                      : selected
                        ? `${TIER_STYLES[badge.tier]} ring-1 ring-white/25`
                        : 'bg-[#0b0c10]/70 border-white/[0.08] text-[#d1d5db]'
                  }`}
                >
                  <BadgeCardOrnaments tier={badge.tier} locked={!isUnlocked} />

                  <div className="relative z-10 flex items-start gap-3">
                    <BadgeMedallionFrame
                      icon={badge.icon}
                      tier={badge.tier}
                      size="inv"
                      locked={!isUnlocked}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-start justify-between gap-1.5">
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
                      <BadgeTierProgressBar badge={badge} />
                    </div>
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06]">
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
