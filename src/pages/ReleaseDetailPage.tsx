import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Disc3,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  LayoutList,
  List,
  ListMusic,
  Loader2,
  MoreHorizontal,
  Play,
  Radio,
  Swords,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { api } from '../api';
import { useArtist } from '../context/ArtistContext';
import { usePlayer } from '../context/PlayerContext';
import { usePreferences } from '../context/PreferencesContext';
import { CATEGORY_LABELS, RELEASE_TYPE_I18N } from '../i18n/translations';
import { CATEGORY_META, type ReleaseDetail } from '../types';
import { AlbumRatingWizardModal } from '../components/AlbumRatingWizardModal';
import { RatingControl } from '../components/RatingControl';
import { TrackDuelModal } from '../components/TrackDuelModal';
import { MIN_DUEL_SONGS } from '../utils/duelSort';
import {
  SongRow,
  getSavedSongDensity,
  saveSongDensity,
  type SongDensity,
} from '../components/SongRow';
import { Tooltip } from '../components/Tooltip';
import { btnSecondary } from '../components/ui/buttonStyles';

export function ReleaseDetailPage() {
  const { idOrSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshArtists, setSelectedArtistId } = useArtist();
  const { playQueue } = usePlayer();
  const { t, lang, theme } = usePreferences();
  const [release, setRelease] = useState<ReleaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAlbumPlayer, setShowAlbumPlayer] = useState(false);
  const [bestTrackBusyId, setBestTrackBusyId] = useState<number | null>(null);
  const [hideBusy, setHideBusy] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [duelOpen, setDuelOpen] = useState(false);
  const [density, setDensity] = useState<SongDensity>(getSavedSongDensity);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [pickingBestTrack, setPickingBestTrack] = useState(false);
  const [dismissedBestSuggestion, setDismissedBestSuggestion] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);
  const tracklistRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!actionsMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setActionsMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActionsMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [actionsMenuOpen]);

  useEffect(() => {
    if (!pickingBestTrack) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickingBestTrack(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [pickingBestTrack]);

  const suggestedBestTrack = useMemo(() => {
    if (!release || release.tracks.length <= 1) return null;
    if (release.best_song_id !== null) return null;
    if (release.rated_track_count < release.tracks.length) return null;
    let best: (typeof release.tracks)[number] | null = null;
    for (const tr of release.tracks) {
      if (tr.rating === null) continue;
      if (!best || tr.rating > (best.rating ?? -1)) {
        best = tr;
      }
    }
    return best;
  }, [release]);

  const loadRelease = useCallback(async () => {
    if (!idOrSlug) return;
    setLoading(true);
    try {
      const data = await api.getReleaseDetail(idOrSlug);
      setRelease(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'uk'
            ? 'Не вдалося завантажити реліз'
            : 'Failed to load release'
      );
    } finally {
      setLoading(false);
    }
  }, [idOrSlug, lang]);

  useEffect(() => {
    void loadRelease();
  }, [loadRelease]);

  useEffect(() => {
    if (release && searchParams.get('wizard') === '1') {
      setWizardOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('wizard');
      setSearchParams(next, { replace: true });
    }
  }, [release, searchParams, setSearchParams]);

  if (loading) {
    return <div className="h-72 rounded-3xl bg-[#13151c] animate-pulse" />;
  }

  if (error || !release) {
    return (
      <div className="rounded-2xl bg-[#13151c] border border-[#d95d4e]/40 p-8 text-center space-y-3">
        <p className="text-[#e87c6f] font-medium">
          {error || (lang === 'uk' ? 'Реліз не знайдено' : 'Release not found')}
        </p>
        <Link to="/releases" className="text-sm text-[#e09f5a] hover:underline inline-block">
          ← {t.allReleasesBack}
        </Link>
      </div>
    );
  }

  const catMeta = CATEGORY_META[release.category] || CATEGORY_META.Other;
  const showVerificationNote =
    Boolean(release.verification_note) &&
    !release.spotify_id &&
    !release.verification_note?.startsWith('Перевірено через');

  const discGroups: { discNumber: number; tracks: typeof release.tracks }[] = [];
  for (const track of release.tracks) {
    const discNum = track.disc_number || 1;
    const lastGroup = discGroups[discGroups.length - 1];
    if (lastGroup && lastGroup.discNumber === discNum) {
      lastGroup.tracks.push(track);
    } else {
      const existingGroup = discGroups.find((g) => g.discNumber === discNum);
      if (existingGroup) {
        existingGroup.tracks.push(track);
      } else {
        discGroups.push({ discNumber: discNum, tracks: [track] });
      }
    }
  }
  discGroups.sort((a, b) => a.discNumber - b.discNumber);
  const isMultiDisc = discGroups.length > 1;
  const isSingleTrackRelease = release.tracks.length <= 1;
  const isSingleTrackSingle =
    release.tracks.length === 1 &&
    (release.release_type === 'single' || release.category === 'Singles');

  const handleSongUpdated = (
    songId: number,
    patch: { rating?: number | null; note?: string; criteria?: import('../types').RatingCriteria | null; tags?: import('../types').UserTag[] }
  ) => {
    setRelease((prev) => {
      if (!prev) return prev;
      const tracks = prev.tracks.map((tr) =>
        tr.id === songId
          ? {
              ...tr,
              ...(patch.rating !== undefined ? { rating: patch.rating } : {}),
              ...(patch.note !== undefined ? { note: patch.note } : {}),
              ...(patch.criteria !== undefined ? { criteria: patch.criteria } : {}),
              ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
            }
          : tr
      );
      const rated = tracks.filter((tr) => tr.rating !== null);
      const avg =
        rated.length > 0
          ? Math.round((rated.reduce((sum, tr) => sum + (tr.rating || 0), 0) / rated.length) * 10) / 10
          : null;
      const syncSingle =
        prev.tracks.length === 1 &&
        (prev.release_type === 'single' || prev.category === 'Singles') &&
        patch.rating !== undefined;
      return {
        ...prev,
        ...(syncSingle ? { rating: patch.rating } : {}),
        tracks,
        rated_track_count: rated.length,
        average_track_rating: avg,
      };
    });
    void refreshArtists();
  };

  const handleToggleBestTrack = async (songId: number | null) => {
    const nextSongId = songId !== null && release.best_song_id === songId ? null : songId;
    setBestTrackBusyId(songId ?? -1);
    try {
      const res = await api.setReleaseBestTrack(release.id, nextSongId);
      setRelease((prev) => {
        if (!prev) return prev;
        const tracks = prev.tracks.map((tr) => {
          const withoutCurrent = (tr.best_of_releases || []).filter((b) => b.id !== prev.id);
          if (res.bestSongId === tr.id) {
            return {
              ...tr,
              best_of_releases: [
                ...withoutCurrent,
                { id: prev.id, slug: prev.slug, title: prev.title },
              ],
            };
          }
          return {
            ...tr,
            best_of_releases: withoutCurrent,
          };
        });
        return {
          ...prev,
          best_song_id: res.bestSongId,
          best_song_title: res.bestSongTitle,
          tracks,
        };
      });
      setPickingBestTrack(false);
      void refreshArtists();
    } finally {
      setBestTrackBusyId(null);
    }
  };

  const startPickingBestTrack = () => {
    setActionsMenuOpen(false);
    setPickingBestTrack(true);
    tracklistRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Link
          to="/releases"
          className="inline-flex items-center gap-1.5 text-sm text-[#9ca3af] hover:text-[#f3efe6] transition-colors shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.allReleasesBack}</span>
        </Link>
        <Link
          to="/"
          onClick={() => setSelectedArtistId(release.artist_id)}
          className="text-xs font-semibold text-[#e09f5a] hover:underline truncate max-w-full"
        >
          {t.artistLabel} {release.artist_name} →
        </Link>
      </div>

      <section className="rounded-3xl bg-[#13151c] border border-white/[0.08] p-4 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="max-w-[220px] sm:max-w-[260px] md:max-w-none mx-auto md:mx-0 aspect-square rounded-2xl overflow-hidden bg-[#1a1d27] border border-white/10 shadow-2xl shadow-black/60 flex items-center justify-center">
              {release.cover_url ? (
                <img
                  src={release.cover_url}
                  alt={release.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Disc3 className="w-20 h-20 text-[#374151]" />
              )}
            </div>
          </div>

          <div className="md:col-span-8 lg:col-span-9 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e09f5a]/15 text-[#e09f5a] border border-[#e09f5a]/30">
                  {release.artist_name}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${catMeta.badgeBg}`}>
                  {CATEGORY_LABELS[lang][release.category] || release.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-white/[0.06] text-[#d1d5db] border border-white/10">
                  {RELEASE_TYPE_I18N[lang][release.release_type] || release.release_type}
                </span>
              </div>

              <h1 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold text-[#f3efe6] break-words">
                {release.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm text-[#9ca3af]">
                <span className="inline-flex items-center gap-1.5 font-mono-num">
                  <Calendar className="w-4 h-4 text-[#6b7280]" />
                  {release.release_date || release.release_year || t.dateUnknown}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-num">
                  <ListMusic className="w-4 h-4 text-[#6b7280]" />
                  {t.tracksRatedSummary(release.track_count, release.rated_track_count)}
                </span>
                {isMultiDisc && (
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-xs px-2.5 py-1 rounded-lg bg-[#e09f5a]/10 border border-[#e09f5a]/25 text-[#e09f5a] font-medium">
                    <Disc3 className="w-3.5 h-3.5 shrink-0" />
                    {t.discsCount(discGroups.length)}
                  </span>
                )}
                {release.average_track_rating !== null && (
                  <span className="font-mono-num text-xs px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.07]">
                    {t.avgTrackScore} <strong className="text-[#f3efe6]">{release.average_track_rating}</strong>
                  </span>
                )}
                {!isSingleTrackRelease && release.best_song_title && (
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-[#e09f5a]/15 border border-[#e09f5a]/35 text-[#f3c969] inline-flex items-center gap-1.5 font-semibold max-w-full">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {t.bestTrackOfLabel} {release.best_song_title}
                    </span>
                  </span>
                )}
              </div>

              {showVerificationNote && (
                <div className="inline-flex items-center gap-1.5 text-xs text-[#9ca3af] pt-1">
                  <Info className="w-3.5 h-3.5 text-[#e09f5a] shrink-0" />
                  <span>{release.verification_note}</span>
                </div>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-2">
                {release.tracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void playQueue(release.tracks, 0)}
                    className="flex-1 sm:flex-initial justify-center px-4 py-2 rounded-xl bg-[#d95d4e] hover:bg-[#c84d3e] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-lg shadow-[#d95d4e]/25 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{lang === 'uk' ? 'Слухати альбом' : 'Play Album'}</span>
                  </button>
                )}
                {release.tracks.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setWizardOpen(true)}
                    className="flex-1 sm:flex-initial justify-center px-4 py-2 rounded-xl bg-[#e09f5a]/15 hover:bg-[#e09f5a]/25 border border-[#e09f5a]/40 text-xs sm:text-sm font-semibold text-[#e09f5a] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>{lang === 'uk' ? 'Оцінити покроково' : 'Rate step-by-step'}</span>
                  </button>
                )}

                <div ref={actionsMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setActionsMenuOpen((v) => !v)}
                    aria-expanded={actionsMenuOpen}
                    aria-label={lang === 'uk' ? 'Більше дій' : 'More actions'}
                    className={`${btnSecondary} h-9 px-3 text-xs sm:text-sm cursor-pointer`}
                  >
                    <MoreHorizontal className="w-4 h-4" />
                    <span className="hidden sm:inline">{lang === 'uk' ? 'Дії' : 'More'}</span>
                  </button>

                  {actionsMenuOpen && (
                    <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-60 rounded-2xl bg-[#13151c] border border-white/15 shadow-2xl shadow-black/50 p-1.5 space-y-0.5 z-40">
                      {!isSingleTrackRelease && (
                        <button
                          type="button"
                          onClick={startPickingBestTrack}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-[#e5e0d5] hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Trophy className="w-3.5 h-3.5 text-[#f3c969] shrink-0" />
                          <span>
                            {release.best_song_id
                              ? lang === 'uk'
                                ? 'Змінити найкращий трек'
                                : 'Change best track'
                              : lang === 'uk'
                                ? 'Обрати найкращий трек'
                                : 'Pick best track'}
                          </span>
                        </button>
                      )}
                      {release.tracks.length >= MIN_DUEL_SONGS && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionsMenuOpen(false);
                            setDuelOpen(true);
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-[#e5e0d5] hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Swords className="w-3.5 h-3.5 text-[#e09f5a] shrink-0" />
                          <span>{t.duelBtn}</span>
                        </button>
                      )}
                      {release.spotify_url && (
                        <a
                          href={release.spotify_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setActionsMenuOpen(false)}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-[#1DB954] hover:bg-[#1DB954]/10 flex items-center gap-2.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.openReleaseSpotify}</span>
                        </a>
                      )}
                      {release.spotify_id && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowAlbumPlayer((v) => !v);
                            setActionsMenuOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-[#e5e0d5] hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Radio className="w-3.5 h-3.5 text-[#e09f5a] shrink-0" />
                          <span>{showAlbumPlayer ? t.hideAlbumPlayer : t.showAlbumPlayer}</span>
                        </button>
                      )}
                      <div className="my-1 border-t border-white/[0.07]" />
                      <button
                        type="button"
                        disabled={hideBusy}
                        onClick={async () => {
                          const nextHidden = !release.is_hidden;
                          setHideBusy(true);
                          try {
                            await api.setReleaseHidden(release.id, nextHidden);
                            setRelease((prev) => (prev ? { ...prev, is_hidden: nextHidden } : prev));
                            void refreshArtists();
                          } finally {
                            setHideBusy(false);
                            setActionsMenuOpen(false);
                          }
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2.5 cursor-pointer ${
                          release.is_hidden
                            ? 'text-[#5fb38e] hover:bg-[#5fb38e]/10'
                            : 'text-[#9ca3af] hover:text-[#f3efe6] hover:bg-white/[0.07]'
                        }`}
                      >
                        {hideBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : release.is_hidden ? (
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{release.is_hidden ? t.restoreReleaseBtn : t.hideReleaseBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {showAlbumPlayer && release.spotify_id && (
              <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#0b0c10]">
                <iframe
                  title={`Spotify: ${release.title}`}
                  src={
                    theme === 'dark'
                      ? `https://open.spotify.com/embed/album/${release.spotify_id}?utm_source=generator&theme=0`
                      : `https://open.spotify.com/embed/album/${release.spotify_id}?utm_source=generator`
                  }
                  width="100%"
                  height="352"
                  frameBorder="0"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                />
              </div>
            )}

            <div className="rounded-2xl bg-[#0b0c10]/70 border border-white/[0.08] p-4 sm:p-5 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-[#f3efe6]">{t.subjectiveReleaseRating}</h2>
                <p className="text-[11px] text-[#9ca3af]">
                  {isSingleTrackSingle
                    ? lang === 'uk'
                      ? 'Оцінка синглу синхронізована з його єдиним треком.'
                      : 'Single rating is automatically synced with its track.'
                    : t.subjectiveReleaseRatingSub}
                </p>
              </div>

              <RatingControl
                rating={release.rating}
                note={release.note}
                historyTarget={{ type: 'release', id: release.id }}
                initialCriteria={release.criteria}
                initialTags={release.tags}
                onSaveRating={(r, opts) => api.saveReleaseRating(release.id, r, opts)}
                onSaveNote={(n) => api.saveReleaseNote(release.id, n)}
                onUpdated={(patch) => {
                  setRelease((prev) => {
                    if (!prev) return prev;
                    const syncTracks =
                      isSingleTrackSingle && patch.rating !== undefined
                        ? prev.tracks.map((tr) => ({ ...tr, rating: patch.rating! }))
                        : prev.tracks;
                    return {
                      ...prev,
                      ...(patch.rating !== undefined ? { rating: patch.rating } : {}),
                      ...(patch.note !== undefined ? { note: patch.note } : {}),
                      ...(patch.criteria !== undefined ? { criteria: patch.criteria } : {}),
                      ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
                      tracks: syncTracks,
                      rated_track_count: syncTracks.filter((tr) => tr.rating !== null).length,
                      average_track_rating:
                        isSingleTrackSingle && patch.rating !== undefined
                          ? patch.rating
                          : prev.average_track_rating,
                    };
                  });
                  void refreshArtists();
                }}
                notePlaceholder={t.releaseNotePlaceholder}
              />
            </div>
          </div>
        </div>
      </section>

      <section ref={tracklistRef} className="space-y-4 scroll-mt-20">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-xl font-bold text-[#f3efe6]">
              {t.tracklistTitle(release.tracks.length)}
            </h2>
            {isMultiDisc && (
              <span className="text-xs font-medium text-[#9ca3af] font-mono-num">
                {t.discsCount(discGroups.length)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!isSingleTrackRelease && (
              release.best_song_id && release.best_song_title ? (
                <div className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-xl bg-[#e09f5a]/12 border border-[#e09f5a]/35 text-xs">
                  <Trophy className="w-3.5 h-3.5 text-[#f3c969] shrink-0" />
                  <button
                    type="button"
                    onClick={() => setPickingBestTrack((v) => !v)}
                    className="text-[#f3c969] hover:text-white font-medium max-w-[180px] truncate transition-colors cursor-pointer"
                    title={lang === 'uk' ? 'Змінити найкращий трек' : 'Change best track'}
                  >
                    {release.best_song_title}
                  </button>
                  <Tooltip content={t.removeBestTrackTooltip} align="end">
                    <button
                      type="button"
                      disabled={bestTrackBusyId !== null}
                      onClick={() => void handleToggleBestTrack(null)}
                      aria-label={t.removeBestTrackTooltip}
                      className="w-5 h-5 rounded-md flex items-center justify-center text-[#9ca3af] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Tooltip>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickingBestTrack((v) => !v)}
                  className={`h-8 px-3 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    pickingBestTrack
                      ? 'bg-[#e09f5a] text-[#0b0c10] border-[#e09f5a] font-semibold'
                      : 'bg-[#13151c] hover:bg-[#e09f5a]/15 text-[#d1d5db] hover:text-[#f3c969] border-white/10 hover:border-[#e09f5a]/40'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {pickingBestTrack
                      ? lang === 'uk'
                        ? 'Скасувати вибір'
                        : 'Cancel picking'
                      : lang === 'uk'
                        ? 'Обрати найкращий трек'
                        : 'Pick best track'}
                  </span>
                </button>
              )
            )}

            <div
              role="group"
              aria-label={t.densityLabel}
              className="inline-flex rounded-lg bg-[#13151c] p-0.5 border border-white/10"
            >
              <Tooltip content={t.densityCompact} align="end">
                <button
                  type="button"
                  onClick={() => {
                    setDensity('compact');
                    saveSongDensity('compact');
                  }}
                  aria-label={t.densityCompact}
                  aria-pressed={density === 'compact'}
                  className={`w-7 h-7 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
                    density === 'compact'
                      ? 'bg-[#e09f5a] text-[#0b0c10]'
                      : 'text-[#9ca3af] hover:text-[#f3efe6]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              <Tooltip content={t.densityDetailed} align="end">
                <button
                  type="button"
                  onClick={() => {
                    setDensity('detailed');
                    saveSongDensity('detailed');
                  }}
                  aria-label={t.densityDetailed}
                  aria-pressed={density === 'detailed'}
                  className={`w-7 h-7 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
                    density === 'detailed'
                      ? 'bg-[#e09f5a] text-[#0b0c10]'
                      : 'text-[#9ca3af] hover:text-[#f3efe6]'
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
            </div>
          </div>
        </div>

        {pickingBestTrack && !isSingleTrackRelease && (
          <div className="rounded-xl bg-[#e09f5a]/12 border border-[#e09f5a]/45 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#f3efe6] min-w-0">
              <Trophy className="w-4 h-4 text-[#f3c969] shrink-0" />
              <span className="truncate">
                {lang === 'uk'
                  ? 'Натисніть на будь-який трек нижче, щоб позначити його найкращим у релізі'
                  : 'Click any track below to set it as the best track on this release'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPickingBestTrack(false)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#f3efe6] shrink-0 cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>
        )}

        {suggestedBestTrack && !pickingBestTrack && !dismissedBestSuggestion && (
          <div className="rounded-xl bg-[#13151c] border border-[#e09f5a]/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs text-[#d1d5db] min-w-0">
              <Trophy className="w-4 h-4 text-[#f3c969] shrink-0" />
              <span className="leading-snug">
                {lang === 'uk' ? (
                  <>
                    Усі треки оцінено. Найвищий бал у{' '}
                    <strong className="text-[#f3efe6]">«{suggestedBestTrack.title}»</strong>{' '}
                    <span className="font-mono-num text-[#e09f5a]">({suggestedBestTrack.rating})</span>
                    {' — позначити найкращим?'}
                  </>
                ) : (
                  <>
                    All tracks rated. Highest score is{' '}
                    <strong className="text-[#f3efe6]">“{suggestedBestTrack.title}”</strong>{' '}
                    <span className="font-mono-num text-[#e09f5a]">({suggestedBestTrack.rating})</span>
                    {' — set as best track?'}
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={bestTrackBusyId !== null}
                onClick={() => void handleToggleBestTrack(suggestedBestTrack.id)}
                className="px-3 py-1 rounded-lg bg-[#e09f5a] hover:bg-[#d18f49] text-[#0b0c10] text-xs font-semibold transition-colors cursor-pointer"
              >
                {lang === 'uk' ? 'Позначити' : 'Set as best'}
              </button>
              <button
                type="button"
                onClick={() => setPickingBestTrack(true)}
                className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 text-xs font-medium text-[#d1d5db] transition-colors cursor-pointer"
              >
                {lang === 'uk' ? 'Обрати інший' : 'Pick another'}
              </button>
              <button
                type="button"
                onClick={() => setDismissedBestSuggestion(true)}
                aria-label={t.close}
                className="w-6 h-6 rounded-md flex items-center justify-center text-[#6b7280] hover:text-[#f3efe6] hover:bg-white/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        {(() => {
          const listGapClass = density === 'compact' ? 'space-y-1.5' : 'space-y-3';
          const renderSongRow = (track: (typeof release.tracks)[number]) => (
            <SongRow
              key={`${track.id}-${track.disc_number}-${track.track_number}`}
              song={track}
              trackNumber={track.track_number}
              density={density}
              currentReleaseId={release.id}
              isBestTrackOnCurrentRelease={!isSingleTrackRelease && release.best_song_id === track.id}
              isPickingBestTrack={!isSingleTrackRelease && pickingBestTrack}
              bestTrackBusy={bestTrackBusyId === track.id}
              onToggleBestTrack={
                isSingleTrackRelease ? undefined : () => void handleToggleBestTrack(track.id)
              }
              onSongUpdated={handleSongUpdated}
            />
          );
          if (!isMultiDisc) {
            return <div className={listGapClass}>{release.tracks.map(renderSongRow)}</div>;
          }
          return (
            <div className="space-y-6">
              {discGroups.map((group) => (
                <div key={group.discNumber} className="space-y-3">
                  <div className="flex items-center gap-3 px-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#13151c] border border-white/[0.08] text-xs font-bold text-[#f3efe6]">
                      <Disc3 className="w-3.5 h-3.5 text-[#e09f5a]" />
                      <span>{t.discLabel(group.discNumber)}</span>
                    </div>
                    <div className="h-px flex-1 bg-white/[0.08]" />
                    <span className="text-xs font-mono-num text-[#9ca3af]">
                      {t.discTracksCount(group.tracks.length)}
                    </span>
                  </div>
                  <div className={listGapClass}>{group.tracks.map(renderSongRow)}</div>
                </div>
              ))}
            </div>
          );
        })()}
      </section>

      {wizardOpen && (
        <AlbumRatingWizardModal
          release={release}
          onClose={() => setWizardOpen(false)}
          onCompleted={() => {
            void loadRelease();
            void refreshArtists();
          }}
        />
      )}

      {duelOpen && release.tracks.length >= MIN_DUEL_SONGS && (
        <TrackDuelModal
          title={release.title}
          songs={release.tracks}
          mode="rate"
          autoStartIfSmall={release.tracks.length <= 20}
          onClose={() => setDuelOpen(false)}
          onApplied={() => {
            void loadRelease();
            void refreshArtists();
          }}
        />
      )}
    </div>
  );
}
