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
 * Public Apple Awards medallion showcase on UserProfilePage.
 * Strict secrecy: renders nothing when there are 0 showcase badges.
 */
export function PublicBadgeShelf({ badges }: PublicBadgeShelfProps) {
  const { lang, t } = usePreferences();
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
          const visual = getTierVisual(badge.tier);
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
 * Own profile Apple Awards medallion showcase + interactive inspector + showcase/flair configurator.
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
              const visual = getTierVisual(badge.tier);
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
              const visual = getTierVisual(badge.tier);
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
                  className={`rounded-2xl p-3.5 border transition-all flex flex-col justify-between gap-3 ${
                    !isUnlocked
                      ? 'bg-[#0b0c10]/55 border-white/[0.07] text-[#9ca3af]'
                      : selected
                        ? 'bg-[#0b0c10]/85 border-[#e09f5a]/55 text-[#f3efe6]'
                        : 'bg-[#0b0c10]/70 border-white/[0.08] text-[#f3efe6]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setInspectingKey(badge.key)}
                      title={lang === 'uk' ? 'Оглянути бейдж' : 'Inspect badge'}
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
                      <div className="flex items-start justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectingKey(badge.key)}
                          className="text-xs font-bold leading-snug break-words text-left hover:text-[#e09f5a] transition-colors cursor-pointer bg-transparent border-0 p-0"
                        >
                          {title}
                        </button>
                        <span className="text-[10px] font-semibold opacity-80 shrink-0">
                          {tierTxt}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#9ca3af] leading-snug">{reason}</div>
                      <BadgeTierProgressBar badge={badge} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                    {typeof badge.rarityPercent === 'number' ? (
                      <span className="text-[10px] font-mono-num text-[#9ca3af] inline-flex items-center gap-1">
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
                              : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/15 text-[#f3efe6]'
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
                              ? 'bg-[#5fb38e]/20 border-[#5fb38e]/45 text-[#5fb38e]'
                              : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/15 text-[#f3efe6]'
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

      <BadgeInspectModal
        badge={inspectingBadge}
        isOwner
        isFlair={Boolean(inspectingBadge && data.flairKey === inspectingBadge.key)}
        flairBusy={Boolean(inspectingBadge && flairBusy === inspectingBadge.key)}
        onToggleFlair={handleToggleFlair}
        onClose={() => setInspectingKey(null)}
      />
    </section>
  );
}
