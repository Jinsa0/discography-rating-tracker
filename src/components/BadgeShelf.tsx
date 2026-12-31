import { useEffect, useState } from 'react';
import {
  Check,
  Info,
  Loader2,
  SlidersHorizontal,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api';
import { usePreferences } from '../context/PreferencesContext';
import type { MyBadgesResponse, UnlockedBadge } from '../types';
import { BadgeInspectModal } from './BadgeInspectModal';
import {
  BadgeMedallionFrame,
  BadgeTierProgressBar,
  getTierVisual,
} from './BadgeTierFrame';

interface PublicBadgeShelfProps {
  badges: UnlockedBadge[];
}

/**
 * Public medallion showcase on UserProfilePage.
 * Strict secrecy: renders nothing when there are 0 showcase badges.
 */
export function PublicBadgeShelf({ badges }: PublicBadgeShelfProps) {
  const { lang, theme, t } = usePreferences();
  const [inspectingBadge, setInspectingBadge] = useState<UnlockedBadge | null>(null);

  if (!badges || badges.length === 0) return null;

  return (
    <section className="rounded-2xl bg-[#13151c] border border-white/[0.08] p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Trophy className="w-4 h-4 text-[#e09f5a]" />
        <h2 className="font-display text-sm sm:text-base font-bold text-[#f3efe6]">
          {t.badgesShelfTitle}
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-6">
        {badges.map((badge) => {
          const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
          const visual = getTierVisual(badge.tier, theme);
          const tierTxt = lang === 'uk' ? visual.labelUk : visual.labelEn;

          return (
            <button
              key={badge.key}
              type="button"
              onClick={() => setInspectingBadge(badge)}
              className="badge-medallion-item group w-full flex flex-col items-center text-center gap-2.5 cursor-pointer bg-transparent border-0 p-1 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e09f5a]/60"
            >
              <BadgeMedallionFrame icon={badge.icon} tier={badge.tier} size="showcase" />
              <div className="min-w-0 w-full space-y-0.5 pt-0.5">
                <div className="text-xs font-semibold text-[#f3efe6] truncate group-hover:text-[#e09f5a] transition-colors">
                  {title}
                </div>
                <div className="text-[11px] text-[#9ca3af] font-mono-num truncate">
                  {tierTxt}
                  {typeof badge.rarityPercent === 'number' ? ` · ${badge.rarityPercent}%` : ''}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <BadgeInspectModal
        badge={inspectingBadge}
        isOwner={false}
        onClose={() => setInspectingBadge(null)}
      />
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
 * Own profile medallion showcase + decluttered click-to-select configurator + 3D inspector.
 * Flair & Showcase can both be managed cleanly inside BadgeInspectModal without button clutter.
 */
export function OwnerBadgeShelf({
  data,
  onUpdated,
  externalConfigOpen,
  onExternalConfigChange,
  hideHeaderButton = false,
}: OwnerBadgeShelfProps) {
  const { lang, theme, t } = usePreferences();
  const [internalConfig, setInternalConfig] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [showBadgesDraft, setShowBadgesDraft] = useState(true);
  const [saving, setSaving] = useState(false);
  const [flairBusy, setFlairBusy] = useState<string | null>(null);
  const [modalShowcaseBusy, setModalShowcaseBusy] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [inspectingKey, setInspectingKey] = useState<string | null>(null);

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

  const inspectingBadge =
    inspectingKey !== null
      ? inventory.find((b) => b.key === inspectingKey) ||
        data.showcase.find((b) => b.key === inspectingKey) ||
        null
      : null;

  const openConfig = () => {
    setSelectedKeys(data.showcaseKeys);
    setShowBadgesDraft(data.showBadges);
    setConfiguring(true);
  };

  const toggleDraftBadge = (key: string) => {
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

  const handleModalToggleShowcase = async (key: string) => {
    if (configuring) {
      toggleDraftBadge(key);
      return;
    }
    const isCurrentlyIn = data.showcaseKeys.includes(key);
    if (!isCurrentlyIn && data.showcaseKeys.length >= data.maxShowcase) return;
    const nextKeys = isCurrentlyIn
      ? data.showcaseKeys.filter((k) => k !== key)
      : [...data.showcaseKeys, key];

    setModalShowcaseBusy(true);
    try {
      const updated = await api.updateBadgeShowcase(nextKeys, data.showBadges);
      onUpdated(updated);
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setModalShowcaseBusy(false);
    }
  };

  const activeShowcaseKeys = configuring ? selectedKeys : data.showcaseKeys;

  return (
    <section className="rounded-2xl bg-[#13151c] border border-white/[0.08] p-4 sm:p-6 space-y-5">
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-6">
            {data.showcase.map((badge) => {
              const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
              const isFlair = data.flairKey === badge.key;
              const visual = getTierVisual(badge.tier, theme);
              const tierTxt = lang === 'uk' ? visual.labelUk : visual.labelEn;

              return (
                <button
                  key={badge.key}
                  type="button"
                  onClick={() => setInspectingKey(badge.key)}
                  className="badge-medallion-item group w-full flex flex-col items-center text-center gap-2.5 cursor-pointer bg-transparent border-0 p-1 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e09f5a]/60"
                >
                  <BadgeMedallionFrame
                    icon={badge.icon}
                    tier={badge.tier}
                    size="showcase"
                    isFlair={isFlair}
                    muted={!data.showBadges}
                  />
                  <div className="min-w-0 w-full space-y-0.5 pt-0.5">
                    <div className="text-xs font-semibold text-[#f3efe6] truncate group-hover:text-[#e09f5a] transition-colors">
                      {title}
                    </div>
                    <div className="text-[11px] text-[#9ca3af] font-mono-num truncate">
                      {tierTxt}
                      {typeof badge.rarityPercent === 'number' ? ` · ${badge.rarityPercent}%` : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[#9ca3af]">
            {lang === 'uk'
              ? 'Відкривайте досягнення за оцінки, дуелі та активність — у меню профілю можна налаштувати вітрину.'
              : 'Unlock badges by rating tracks, winning duels, and engaging — configure your showcase from the profile menu.'}
          </p>
        )
      ) : (
        <div className="space-y-4 pt-2 border-t border-white/[0.06]">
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
            <div className="flex items-center gap-3 text-xs text-[#9ca3af]">
              <span className="hidden sm:inline">
                {lang === 'uk'
                  ? 'Клік по картці — вітрина · i — деталі й Flair'
                  : 'Click card for showcase · i for details & Flair'}
              </span>
              <span className="font-mono-num font-semibold text-[#f3efe6]">
                {t.badgesSelectedCount(selectedKeys.length, data.maxShowcase)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {inventory.map((badge) => {
              const title = lang === 'uk' ? badge.titleUk : badge.titleEn;
              const reason = lang === 'uk' ? badge.reasonUk : badge.reasonEn;
              const isUnlocked = badge.unlocked !== false;
              const selected = isUnlocked && selectedKeys.includes(badge.key);
              const isFlair = isUnlocked && data.flairKey === badge.key;
              const limitBlocked = !selected && selectedKeys.length >= data.maxShowcase;
              const canToggle = isUnlocked && !limitBlocked;
              const visual = getTierVisual(badge.tier, theme);
              const tierTxt = isUnlocked
                ? lang === 'uk'
                  ? visual.labelUk
                  : visual.labelEn
                : lang === 'uk'
                  ? 'Закрито'
                  : 'Locked';

              return (
                <div
                  key={badge.key}
                  role={isUnlocked ? 'button' : undefined}
                  tabIndex={isUnlocked ? 0 : undefined}
                  aria-pressed={isUnlocked ? selected : undefined}
                  onClick={() => {
                    if (canToggle) toggleDraftBadge(badge.key);
                  }}
                  onKeyDown={(e) => {
                    if (canToggle && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      toggleDraftBadge(badge.key);
                    }
                  }}
                  className={`relative rounded-2xl p-3.5 border transition-all flex flex-col justify-between gap-2.5 ${
                    !isUnlocked
                      ? 'bg-[#0b0c10]/55 border-white/[0.07] text-[#9ca3af]'
                      : selected
                        ? 'bg-[#0b0c10]/90 border-[#e09f5a]/65 text-[#f3efe6] cursor-pointer shadow-[0_0_0_1px_rgba(224,159,90,0.18)]'
                        : limitBlocked
                          ? 'bg-[#0b0c10]/65 border-white/[0.07] text-[#f3efe6] opacity-60 cursor-not-allowed'
                          : 'bg-[#0b0c10]/70 hover:bg-[#0b0c10]/85 border-white/[0.08] hover:border-white/[0.16] text-[#f3efe6] cursor-pointer'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectingKey(badge.key);
                      }}
                      title={lang === 'uk' ? 'Оглянути бейдж і Flair' : 'Inspect badge & Flair'}
                      className="badge-medallion-item shrink-0 bg-transparent border-0 p-0 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e09f5a]/60"
                    >
                      <BadgeMedallionFrame
                        icon={badge.icon}
                        tier={badge.tier}
                        size="inv"
                        locked={!isUnlocked}
                        isFlair={isFlair}
                        floating={false}
                      />
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold leading-snug break-words">{title}</div>
                        <div className="flex items-center gap-1 shrink-0">
                          {selected && (
                            <span
                              aria-label={lang === 'uk' ? 'На вітрині' : 'In showcase'}
                              className="w-5 h-5 rounded-full bg-[#e09f5a] text-[#0b0c10] inline-flex items-center justify-center"
                            >
                              <Check className="w-3 h-3 stroke-[2.5]" />
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectingKey(badge.key);
                            }}
                            aria-label={lang === 'uk' ? 'Деталі бейджа' : 'Badge details'}
                            title={lang === 'uk' ? 'Деталі та Flair' : 'Details & Flair'}
                            className="w-5 h-5 rounded-full text-[#9ca3af] hover:text-[#f3efe6] hover:bg-white/[0.08] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[10.5px] font-mono-num text-[#9ca3af]">
                        <span style={{ color: isUnlocked ? visual.color : undefined }}>{tierTxt}</span>
                        {typeof badge.rarityPercent === 'number' && (
                          <span className="inline-flex items-center gap-0.5 opacity-80">
                            · <Users className="w-2.5 h-2.5" /> {badge.rarityPercent}%
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-[#9ca3af] leading-snug">{reason}</div>
                      <div className="pt-0.5">
                        <BadgeTierProgressBar badge={badge} />
                      </div>
                    </div>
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

      <BadgeInspectModal
        badge={inspectingBadge}
        isOwner
        isFlair={Boolean(inspectingBadge && data.flairKey === inspectingBadge.key)}
        flairBusy={Boolean(inspectingBadge && flairBusy === inspectingBadge.key)}
        onToggleFlair={handleToggleFlair}
        isInShowcase={Boolean(inspectingBadge && activeShowcaseKeys.includes(inspectingBadge.key))}
        showcaseBusy={modalShowcaseBusy}
        showcaseLimitReached={activeShowcaseKeys.length >= data.maxShowcase}
        onToggleShowcase={handleModalToggleShowcase}
        onClose={() => setInspectingKey(null)}
      />
    </section>
  );
}
