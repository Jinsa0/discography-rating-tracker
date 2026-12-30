import { useEffect, useState } from 'react';
import {
  ChevronDown,
  Disc3,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api } from '../api';
import { usePreferences } from '../context/PreferencesContext';
import { CATEGORY_LABELS, RELEASE_TYPE_I18N } from '../i18n/translations';
import {
  CATEGORIES,
  CATEGORY_META,
  type Category,
  type FilterMetaResponse,
  type FilterState,
  type ReleaseType,
  type UserTag,
} from '../types';
import { Tooltip } from './Tooltip';

interface FilterBarProps {
  filters: FilterState;
  meta: FilterMetaResponse | null;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  totalResults: number;
  mode: 'songs' | 'releases';
  studioOnly?: boolean;
  onToggleStudioOnly?: () => void;
  hiddenTotal?: number;
}

export const DEFAULT_FILTERS: FilterState = {
  q: '',
  categories: [],
  releaseTypes: [],
  ratedStatus: 'all',
  minRating: 0,
  maxRating: 100,
  year: '',
  hideSecondary: false,
  tagId: null,
  sortBy: 'release_date',
  sortDir: 'desc',
};

export function FilterBar({
  filters,
  meta,
  onChange,
  onReset,
  totalResults,
  mode,
  studioOnly,
  onToggleStudioOnly,
  hiddenTotal = 0,
}: FilterBarProps) {
  const { lang, t } = usePreferences();
  const [userTags, setUserTags] = useState<UserTag[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    api
      .getTags()
      .then((res) => setUserTags(res.tags))
      .catch(() => {});
  }, []);

  const toggleCategory = (cat: Category) => {
    const exists = filters.categories.includes(cat);
    const nextCats = exists
      ? filters.categories.filter((c) => c !== cat)
      : [...filters.categories, cat];
    onChange({ ...filters, categories: nextCats });
  };

  const activeHiddenFilter = filters.hiddenFilter || 'visible';
  const hasRangeFilter = filters.minRating > 0 || filters.maxRating < 100;

  const advancedFilterCount =
    filters.categories.length +
    (filters.year ? 1 : 0) +
    (filters.releaseTypes.length > 0 ? 1 : 0) +
    (filters.tagId ? 1 : 0) +
    (filters.hideSecondary ? 1 : 0) +
    (hasRangeFilter ? 1 : 0) +
    (mode === 'releases' && activeHiddenFilter !== 'visible' ? 1 : 0);

  const hasActiveFilters =
    filters.q !== '' || filters.ratedStatus !== 'all' || advancedFilterCount > 0;

  const countsMap =
    mode === 'songs' ? meta?.songCategoryCounts : meta?.releaseCategoryCounts;

  const activeTag = filters.tagId ? userTags.find((ut) => ut.id === filters.tagId) : null;

  return (
    <section className="rounded-2xl bg-[#13151c] border border-white/[0.08] p-3 sm:p-4 space-y-3">
      {/* Primary Single Row: Search + Sort + Rated Status + Filters Toggle + Count */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#6b7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            placeholder={mode === 'songs' ? t.searchSongsPlaceholder : t.searchReleasesPlaceholder}
            className="w-full h-9 pl-9 pr-8 rounded-xl bg-[#0b0c10] border border-white/10 text-xs sm:text-sm text-[#f3efe6] placeholder:text-[#6b7280] focus:outline-none focus:border-[#e09f5a]"
          />
          {filters.q && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, q: '' })}
              aria-label={t.resetShort}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#6b7280] hover:text-[#f3efe6] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Sort by"
            value={`${filters.sortBy}:${filters.sortDir}`}
            onChange={(e) => {
              const [sortBy, sortDir] = e.target.value.split(':') as [
                FilterState['sortBy'],
                FilterState['sortDir'],
              ];
              onChange({ ...filters, sortBy, sortDir });
            }}
            className="h-9 px-2.5 rounded-xl bg-[#0b0c10] border border-white/10 text-xs text-[#f3efe6] focus:outline-none focus:border-[#e09f5a] max-w-[200px]"
          >
            <option value="release_date:desc">{t.sortDateDesc}</option>
            <option value="release_date:asc">{t.sortDateAsc}</option>
            <option value="title:asc">{t.sortTitleAsc}</option>
            <option value="title:desc">{t.sortTitleDesc}</option>
            <option value="rating:desc">{t.sortRatingDesc}</option>
            <option value="rating:asc">{t.sortRatingAsc}</option>
            <option value="created_at:desc">{t.sortAddedDesc}</option>
            <option value="created_at:asc">{t.sortAddedAsc}</option>
          </select>

          <div className="inline-flex rounded-xl bg-[#0b0c10] p-0.5 border border-white/[0.08]">
            {(
              [
                { key: 'all', label: t.statusAll },
                { key: 'rated', label: t.statusRated },
                { key: 'unrated', label: t.statusUnrated },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChange({ ...filters, ratedStatus: opt.key })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  filters.ratedStatus === opt.key
                    ? 'bg-[#d95d4e] text-white'
                    : 'text-[#9ca3af] hover:text-[#f3efe6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className={`h-9 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              filtersOpen || advancedFilterCount > 0
                ? 'bg-[#e09f5a]/15 border-[#e09f5a]/45 text-[#e09f5a]'
                : 'bg-[#0b0c10] border-white/10 text-[#d1d5db] hover:text-[#f3efe6] hover:border-white/20'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'uk' ? 'Фільтри' : 'Filters'}</span>
            {advancedFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#e09f5a] text-[#0b0c10] text-[10px] font-bold font-mono-num">
                {advancedFilterCount}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {hasActiveFilters && (
            <Tooltip content={t.resetFiltersTooltip} align="end">
              <button
                type="button"
                onClick={onReset}
                aria-label={t.resetShort}
                className="h-9 w-9 rounded-xl bg-[#0b0c10] hover:bg-white/[0.08] border border-white/10 text-[#9ca3af] hover:text-[#f3efe6] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          )}

          <span className="text-xs text-[#9ca3af] font-mono-num ml-auto lg:ml-0 shrink-0">
            <strong className="text-[#f3efe6]">{totalResults}</strong>
          </span>
        </div>
      </div>

      {/* Compact Active Filter Chips when panel is collapsed */}
      {!filtersOpen && advancedFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/[0.05]">
          {filters.categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => toggleCategory(cat)}
              className="px-2 py-0.5 rounded-full text-[11px] bg-[#e09f5a]/15 text-[#e09f5a] border border-[#e09f5a]/30 inline-flex items-center gap-1 hover:bg-[#e09f5a]/25 cursor-pointer"
            >
              <span>{CATEGORY_LABELS[lang][cat] || cat}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
          {filters.year && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, year: '' })}
              className="px-2 py-0.5 rounded-full text-[11px] bg-white/[0.06] text-[#d1d5db] border border-white/10 inline-flex items-center gap-1 hover:bg-white/10 cursor-pointer font-mono-num"
            >
              <span>{filters.year}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {filters.releaseTypes[0] && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, releaseTypes: [] })}
              className="px-2 py-0.5 rounded-full text-[11px] bg-white/[0.06] text-[#d1d5db] border border-white/10 inline-flex items-center gap-1 hover:bg-white/10 cursor-pointer"
            >
              <span>{RELEASE_TYPE_I18N[lang][filters.releaseTypes[0]] || filters.releaseTypes[0]}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {activeTag && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, tagId: null })}
              className="px-2 py-0.5 rounded-full text-[11px] bg-[#e09f5a]/15 text-[#e09f5a] border border-[#e09f5a]/30 inline-flex items-center gap-1 hover:bg-[#e09f5a]/25 cursor-pointer"
            >
              <span>#{activeTag.name}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {filters.hideSecondary && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, hideSecondary: false })}
              className="px-2 py-0.5 rounded-full text-[11px] bg-[#e09f5a]/15 text-[#e09f5a] border border-[#e09f5a]/30 inline-flex items-center gap-1 hover:bg-[#e09f5a]/25 cursor-pointer"
            >
              <span>{t.hideSecondary}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {hasRangeFilter && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, minRating: 0, maxRating: 100 })}
              className="px-2 py-0.5 rounded-full text-[11px] bg-white/[0.06] text-[#d1d5db] border border-white/10 inline-flex items-center gap-1 hover:bg-white/10 cursor-pointer font-mono-num"
            >
              <span>
                {filters.minRating}–{filters.maxRating}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}
          {mode === 'releases' && activeHiddenFilter !== 'visible' && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, hiddenFilter: 'visible' })}
              className="px-2 py-0.5 rounded-full text-[11px] bg-white/[0.06] text-[#d1d5db] border border-white/10 inline-flex items-center gap-1 hover:bg-white/10 cursor-pointer"
            >
              <span>
                {activeHiddenFilter === 'hidden'
                  ? t.filterHiddenReleases(hiddenTotal)
                  : t.filterAllReleases}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Collapsible Advanced Filters Drawer */}
      {filtersOpen && (
        <div className="pt-3 border-t border-white/[0.07] space-y-3">
          {/* Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
            <span className="text-[11px] text-[#9ca3af] mr-1 shrink-0">{t.categoriesLabel}</span>
            {CATEGORIES.filter((cat) => {
              if (!countsMap) return true;
              return (countsMap[cat] ?? 0) > 0 || filters.categories.includes(cat);
            }).map((cat) => {
              const active = filters.categories.includes(cat);
              const count = countsMap?.[cat] ?? 0;
              const metaStyle = CATEGORY_META[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    active
                      ? `${metaStyle.badgeBg} ring-1 ring-white/25`
                      : 'bg-[#0b0c10]/70 text-[#9ca3af] border-white/[0.08] hover:border-white/20 hover:text-[#f3efe6]'
                  }`}
                >
                  <span>{CATEGORY_LABELS[lang][cat] || cat}</span>
                  <span className="font-mono-num text-[10px] opacity-75">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Selects + Score Range */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Release year"
              value={filters.year}
              onChange={(e) => onChange({ ...filters, year: e.target.value })}
              className="h-8 px-2.5 rounded-lg bg-[#0b0c10] border border-white/10 text-xs text-[#f3efe6] focus:outline-none focus:border-[#e09f5a]"
            >
              <option value="">{t.allYears}</option>
              {(meta?.years || []).map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>

            <select
              aria-label="Release type"
              value={filters.releaseTypes[0] || ''}
              onChange={(e) =>
                onChange({
                  ...filters,
                  releaseTypes: e.target.value ? [e.target.value as ReleaseType] : [],
                })
              }
              className="h-8 px-2.5 rounded-lg bg-[#0b0c10] border border-white/10 text-xs text-[#f3efe6] focus:outline-none focus:border-[#e09f5a] max-w-[200px]"
            >
              <option value="">{t.allReleaseTypes}</option>
              {(meta?.releaseTypes || []).map((rt) => (
                <option key={rt.release_type} value={rt.release_type}>
                  {RELEASE_TYPE_I18N[lang][rt.release_type] || rt.release_type} ({rt.count})
                </option>
              ))}
            </select>

            {userTags.length > 0 && (
              <select
                aria-label="Filter by tag"
                value={filters.tagId ? String(filters.tagId) : ''}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    tagId: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="h-8 px-2.5 rounded-lg bg-[#0b0c10] border border-white/10 text-xs text-[#f3efe6] focus:outline-none focus:border-[#e09f5a] max-w-[170px]"
              >
                <option value="">{lang === 'uk' ? 'Усі теги' : 'All tags'}</option>
                {userTags.map((ut) => (
                  <option key={ut.id} value={String(ut.id)}>
                    #{ut.name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1.5 text-xs text-[#9ca3af]">
              <span>{t.ratingLabel}</span>
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Min rating"
                value={filters.minRating}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                  onChange({ ...filters, minRating: v });
                }}
                className="no-spinner font-mono-num w-12 h-8 px-1.5 text-center rounded-lg bg-[#0b0c10] border border-white/10 text-[#f3efe6]"
              />
              <span>–</span>
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Max rating"
                value={filters.maxRating}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                  onChange({ ...filters, maxRating: v });
                }}
                className="no-spinner font-mono-num w-12 h-8 px-1.5 text-center rounded-lg bg-[#0b0c10] border border-white/10 text-[#f3efe6]"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...filters, hideSecondary: !filters.hideSecondary })}
              aria-pressed={filters.hideSecondary}
              className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                filters.hideSecondary
                  ? 'bg-[#e09f5a]/20 text-[#e09f5a] border-[#e09f5a]/50'
                  : 'bg-[#0b0c10] text-[#9ca3af] border-white/10 hover:text-[#f3efe6]'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>{t.hideSecondary}</span>
            </button>

            {onToggleStudioOnly && (
              <button
                type="button"
                onClick={onToggleStudioOnly}
                aria-pressed={Boolean(studioOnly)}
                className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  studioOnly
                    ? 'bg-[#5fb38e]/20 text-[#7cc9a7] border-[#5fb38e]/50'
                    : 'bg-[#0b0c10] text-[#9ca3af] border-white/10 hover:text-[#f3efe6]'
                }`}
              >
                <Disc3 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.studioOnlyToggle}</span>
              </button>
            )}

            {mode === 'releases' && (
              <div className="inline-flex rounded-lg bg-[#0b0c10] p-0.5 border border-white/[0.08]">
                {(
                  [
                    {
                      key: 'visible' as const,
                      label: t.filterVisibleReleases,
                      icon: <Eye className="w-3 h-3" />,
                    },
                    {
                      key: 'hidden' as const,
                      label: t.filterHiddenReleases(hiddenTotal),
                      icon: <EyeOff className="w-3 h-3" />,
                    },
                    {
                      key: 'all' as const,
                      label: t.filterAllReleases,
                      icon: null,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onChange({ ...filters, hiddenFilter: opt.key })}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      activeHiddenFilter === opt.key
                        ? 'bg-[#e09f5a] text-[#0b0c10] font-semibold'
                        : 'text-[#9ca3af] hover:text-[#f3efe6]'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
