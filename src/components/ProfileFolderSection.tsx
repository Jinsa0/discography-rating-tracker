import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  Check,
  Disc3,
  FolderPlus,
  GripVertical,
  Headphones,
  Loader2,
  MessageSquare,
  Music2,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { api } from '../api';
import { usePreferences } from '../context/PreferencesContext';
import { CATEGORY_LABELS } from '../i18n/translations';
import type {
  Category,
  FolderScope,
  ListenLaterTargetItem,
  PublicRatedRelease,
  PublicRatedSong,
  UnratedTargetOption,
  UserFolderDTO,
  VisibilityMode,
} from '../types';
import { FolderModal } from './FolderModal';
import { FolderTabsBar } from './FolderTabsBar';
import { ProfileRatingsView } from './ProfileRatingsView';
import { RatingInteractions } from './RatingInteractions';

interface ProfileFolderSectionProps {
  ownerId: number;
  scope: FolderScope;
  isOwner: boolean;
  notesVisibility: VisibilityMode;
  canViewRatings: boolean;
  canViewNotes: boolean;
  songs: PublicRatedSong[];
  releases: PublicRatedRelease[];
  searchQuery?: string;
}

export function ProfileFolderSection({
  ownerId,
  scope,
  isOwner,
  notesVisibility,
  canViewRatings,
  canViewNotes,
  songs,
  releases,
  searchQuery = '',
}: ProfileFolderSectionProps) {
  const { t, lang } = usePreferences();

  const [folders, setFolders] = useState<UserFolderDTO[]>([]);
  const [generalPins, setGeneralPins] = useState<number[]>([]);
  const [maxPins, setMaxPins] = useState(5);
  const [activeFolderId, setActiveFolderId] = useState(0);
  const [loadingFolders, setLoadingFolders] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<UserFolderDTO | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinToast, setPinToast] = useState<{ count: number; max: number } | null>(null);

  const pinnedAnchorRef = useRef<HTMLDivElement | null>(null);
  const pinToastTimerRef = useRef<number | null>(null);

  const [draggingPinId, setDraggingPinId] = useState<number | null>(null);
  const [dragOverPinId, setDragOverPinId] = useState<number | null>(null);

  // Release card quick folder menu
  const [openRelFolderMenuId, setOpenRelFolderMenuId] = useState<number | null>(null);

  // Listen Later search picker state (for owner inside listen_later folder)
  const [llSearchOpen, setLlSearchOpen] = useState(false);
  const [llQuery, setLlQuery] = useState('');
  const [llResults, setLlResults] = useState<UnratedTargetOption[]>([]);
  const [llSearching, setLlSearching] = useState(false);

  const loadFolders = useCallback(async () => {
    setLoadingFolders(true);
    try {
      const res = await api.getUserFolders(ownerId, scope);
      setFolders(res.folders);
      setGeneralPins(res.generalPins);
      setMaxPins(res.maxPins);
      setActiveFolderId((prev) =>
        prev === 0 || res.folders.some((f) => f.id === prev) ? prev : 0
      );
    } catch {
      setFolders([]);
      setGeneralPins([]);
    } finally {
      setLoadingFolders(false);
    }
  }, [ownerId, scope]);

  useEffect(() => {
    setActiveFolderId(0);
    setLlSearchOpen(false);
    setLlQuery('');
    setPinToast(null);
    void loadFolders();
    return () => {
      if (pinToastTimerRef.current) window.clearTimeout(pinToastTimerRef.current);
    };
  }, [loadFolders]);

  useEffect(() => {
    if (!isOwner || !llSearchOpen) return;
    let active = true;
    setLlSearching(true);
    const timer = window.setTimeout(() => {
      api
        .getMyUnrated(scope, llQuery)
        .then((res) => {
          if (active) setLlResults(res.items);
        })
        .catch(() => {
          if (active) setLlResults([]);
        })
        .finally(() => {
          if (active) setLlSearching(false);
        });
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isOwner, llSearchOpen, llQuery, scope]);

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === activeFolderId) || null,
    [folders, activeFolderId]
  );

  const customFolders = useMemo(
    () => folders.filter((f) => f.kind === 'custom'),
    [folders]
  );

  const activePins = activeFolder ? activeFolder.pins : generalPins;

  const isListenLaterView =
    activeFolder?.kind === 'template' && activeFolder.templateType === 'listen_later';

  const filteredSongs = useMemo(() => {
    if (scope !== 'song' || isListenLaterView) return [];
    let list = [...songs];
    if (activeFolder) {
      if (activeFolder.kind === 'custom') {
        const set = new Set(activeFolder.itemIds);
        list = list.filter((s) => set.has(s.id));
      } else if (activeFolder.templateType === 'top') {
        list = list
          .filter((s) => s.rating !== null)
          .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
          .slice(0, activeFolder.itemLimit ?? list.length);
      } else if (activeFolder.templateType === 'recent') {
        list = list
          .filter((s) => s.rating !== null)
          .sort(
            (a, b) =>
              (Date.parse(b.ratedAt || b.updatedAt || '') || 0) -
              (Date.parse(a.ratedAt || a.updatedAt || '') || 0)
          )
          .slice(0, activeFolder.itemLimit ?? list.length);
      } else if (activeFolder.templateType === 'with_notes') {
        list = list
          .filter((s) => Boolean(s.note && s.note.trim()))
          .slice(0, activeFolder.itemLimit ?? list.length);
      }
    }
    return list;
  }, [scope, isListenLaterView, songs, activeFolder]);

  const filteredReleases = useMemo(() => {
    if (scope !== 'release' || isListenLaterView) return [];
    let list = [...releases];
    if (activeFolder) {
      if (activeFolder.kind === 'custom') {
        const set = new Set(activeFolder.itemIds);
        list = list.filter((r) => set.has(r.id));
      } else if (activeFolder.templateType === 'top') {
        list = list
          .filter((r) => r.rating !== null)
          .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
          .slice(0, activeFolder.itemLimit ?? list.length);
      } else if (activeFolder.templateType === 'recent') {
        list = list
          .filter((r) => r.rating !== null)
          .sort(
            (a, b) =>
              (Date.parse(b.ratedAt || b.updatedAt || '') || 0) -
              (Date.parse(a.ratedAt || a.updatedAt || '') || 0)
          )
          .slice(0, activeFolder.itemLimit ?? list.length);
      } else if (activeFolder.templateType === 'with_notes') {
        list = list
          .filter((r) => Boolean(r.note && r.note.trim()))
          .slice(0, activeFolder.itemLimit ?? list.length);
      }
    }
    const pinIdx = new Map(activePins.map((id, idx) => [id, idx]));
    if (pinIdx.size > 0) {
      list.sort((a, b) => {
        const pa = pinIdx.get(a.id);
        const pb = pinIdx.get(b.id);
        if (pa !== undefined && pb !== undefined) return pa - pb;
        if (pa !== undefined) return -1;
        if (pb !== undefined) return 1;
        return 0;
      });
    }
    return list;
  }, [scope, isListenLaterView, releases, activeFolder, activePins]);

  const songById = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);
  const releaseById = useMemo(() => new Map(releases.map((r) => [r.id, r])), [releases]);

  const setPinsForActive = useCallback(
    (nextPins: number[]) => {
      if (activeFolderId === 0) {
        setGeneralPins(nextPins);
      } else {
        setFolders((prev) =>
          prev.map((f) => (f.id === activeFolderId ? { ...f, pins: nextPins } : f))
        );
      }
    },
    [activeFolderId]
  );

  const handleTogglePin = async (targetId: number) => {
    setPinError(null);
    const prevPins = [...activePins];
    const wasPinned = prevPins.includes(targetId);

    if (!wasPinned && prevPins.length >= maxPins) {
      setPinError(
        lang === 'uk'
          ? `Досягнуто ліміту закріплень (${maxPins}). Прив’яжіть Telegram-бота для розширення до 10.`
          : `Pin limit reached (${maxPins}). Link Telegram bot to expand up to 10.`
      );
      window.setTimeout(() => setPinError(null), 3500);
      return;
    }

    const optimisticPins = wasPinned
      ? prevPins.filter((id) => id !== targetId)
      : [...prevPins, targetId];

    setPinsForActive(optimisticPins);

    if (!wasPinned) {
      setPinToast({ count: optimisticPins.length, max: maxPins });
      if (pinToastTimerRef.current) window.clearTimeout(pinToastTimerRef.current);
      pinToastTimerRef.current = window.setTimeout(() => setPinToast(null), 4000);
    }

    try {
      const res = await api.togglePin(scope, activeFolderId, targetId);
      setPinsForActive(res.pins);
      if (!wasPinned) {
        setPinToast({ count: res.pins.length, max: maxPins });
      }
    } catch (err) {
      setPinsForActive(prevPins);
      setPinToast(null);
      setPinError(err instanceof Error ? err.message : t.errorText);
      window.setTimeout(() => setPinError(null), 3500);
    }
  };

  const handleDropPin = async (targetPinId: number) => {
    if (!isOwner || !draggingPinId || draggingPinId === targetPinId) {
      setDraggingPinId(null);
      setDragOverPinId(null);
      return;
    }
    const fromIdx = activePins.indexOf(draggingPinId);
    const toIdx = activePins.indexOf(targetPinId);
    if (fromIdx === -1 || toIdx === -1) return;

    const next = [...activePins];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);

    if (activeFolderId === 0) {
      setGeneralPins(next);
    } else {
      setFolders((prev) =>
        prev.map((f) => (f.id === activeFolderId ? { ...f, pins: next } : f))
      );
    }
    setDraggingPinId(null);
    setDragOverPinId(null);
    await api.reorderPins(scope, activeFolderId, next).catch(() => {});
  };

  const handleReorderFolders = async (orderedIds: number[]) => {
    const map = new Map(folders.map((f) => [f.id, f]));
    setFolders(orderedIds.map((id) => map.get(id)).filter((f): f is UserFolderDTO => Boolean(f)));
    await api.reorderFolders(scope, orderedIds).catch(() => {});
  };

  const handleDeleteFolder = async (folder: UserFolderDTO) => {
    await api.deleteFolder(folder.id);
    setFolders((prev) => prev.filter((f) => f.id !== folder.id));
    if (activeFolderId === folder.id) setActiveFolderId(0);
  };

  const handleToggleFolderItem = async (
    folderId: number,
    targetId: number,
    inFolder: boolean
  ) => {
    if (inFolder) {
      await api.removeFolderItem(folderId, targetId);
      setFolders((prev) =>
        prev.map((f) =>
          f.id === folderId
            ? {
                ...f,
                itemIds: f.itemIds.filter((id) => id !== targetId),
                pins: f.pins.filter((id) => id !== targetId),
                listenLaterItems: f.listenLaterItems?.filter((i) => i.id !== targetId),
              }
            : f
        )
      );
    } else {
      await api.addFolderItem(folderId, targetId);
      await loadFolders();
    }
  };

  const handleAddListenLaterOption = async (opt: UnratedTargetOption) => {
    if (!activeFolder) return;
    await api.addFolderItem(activeFolder.id, opt.id);
    const hydrated: ListenLaterTargetItem = {
      id: opt.id,
      title: opt.title,
      artistName: opt.artistName,
      coverUrl: opt.coverUrl,
      releaseSlug: opt.releaseSlug,
      releaseTitle: opt.releaseTitle,
      releaseYear: opt.releaseYear,
      category: opt.category,
      durationMs: opt.durationMs,
    };
    setFolders((prev) =>
      prev.map((f) =>
        f.id === activeFolder.id
          ? {
              ...f,
              itemIds: f.itemIds.includes(opt.id) ? f.itemIds : [opt.id, ...f.itemIds],
              listenLaterItems: f.listenLaterItems?.some((i) => i.id === opt.id)
                ? f.listenLaterItems
                : [hydrated, ...(f.listenLaterItems || [])],
            }
          : f
      )
    );
  };

  const renderPinnedBlock = () => {
    const visiblePinEntries = activePins
      .map((id) => {
        if (isListenLaterView) {
          const item = activeFolder?.listenLaterItems?.find((x) => x.id === id);
          return item
            ? {
                id,
                title: item.title,
                subtitle: item.artistName,
                coverUrl: item.coverUrl,
                rating: null as number | null,
                href: item.releaseSlug ? `/releases/${item.releaseSlug}` : null,
              }
            : null;
        }
        if (scope === 'song') {
          const s = songById.get(id);
          return s
            ? {
                id,
                title: s.title,
                subtitle: `${s.artist_name}${s.release_title ? ` · ${s.release_title}` : ''}`,
                coverUrl: s.cover_url,
                rating: s.rating,
                href: s.release_slug ? `/releases/${s.release_slug}` : null,
              }
            : null;
        }
        const r = releaseById.get(id);
        return r
          ? {
              id,
              title: r.title,
              subtitle: r.artist_name,
              coverUrl: r.cover_url,
              rating: r.rating,
              href: `/releases/${r.slug}`,
            }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (visiblePinEntries.length === 0) return null;

    return (
      <div
        ref={pinnedAnchorRef}
        className="rounded-2xl bg-[#13151c] border border-[#e09f5a]/25 p-3.5 sm:p-4 space-y-2.5 scroll-mt-20"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#e09f5a]">
            <Pin className="w-3.5 h-3.5" />
            <span>{lang === 'uk' ? 'Закріплені' : 'Pinned'}</span>
          </div>
          <span className="text-[11px] font-mono-num text-[#9ca3af]">
            {activePins.length} / {maxPins}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {visiblePinEntries.map((entry) => {
            const isDragTarget = dragOverPinId === entry.id && draggingPinId !== entry.id;
            return (
              <div
                key={`pin-${entry.id}`}
                draggable={isOwner}
                onDragStart={() => setDraggingPinId(entry.id)}
                onDragOver={(e) => {
                  if (!isOwner) return;
                  e.preventDefault();
                  setDragOverPinId(entry.id);
                }}
                onDragLeave={() => setDragOverPinId(null)}
                onDrop={() => void handleDropPin(entry.id)}
                onDragEnd={() => {
                  setDraggingPinId(null);
                  setDragOverPinId(null);
                }}
                className={`rounded-xl bg-[#0b0c10]/75 border border-white/[0.08] px-2.5 py-2 flex items-center gap-2.5 min-w-0 ${
                  isDragTarget ? 'ring-2 ring-[#e09f5a]' : ''
                }`}
              >
                {isOwner && (
                  <GripVertical className="w-3.5 h-3.5 text-[#6b7280] shrink-0 cursor-grab" />
                )}
                {entry.coverUrl ? (
                  <img
                    src={entry.coverUrl}
                    alt={entry.title}
                    className="w-9 h-9 rounded-lg object-cover shrink-0 border border-white/10"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-[#1a1d27] flex items-center justify-center shrink-0">
                    {scope === 'song' ? (
                      <Music2 className="w-4 h-4 text-[#4b5563]" />
                    ) : (
                      <Disc3 className="w-4 h-4 text-[#4b5563]" />
                    )}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {entry.href ? (
                    <Link
                      to={entry.href}
                      className="text-xs font-semibold text-[#f3efe6] hover:text-[#e09f5a] truncate block"
                    >
                      {entry.title}
                    </Link>
                  ) : (
                    <div className="text-xs font-semibold text-[#f3efe6] truncate">{entry.title}</div>
                  )}
                  <div className="text-[11px] text-[#9ca3af] truncate">{entry.subtitle}</div>
                </div>
                {canViewRatings && entry.rating !== null && (
                  <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#e09f5a]/15 text-[#e09f5a] border border-[#e09f5a]/30 shrink-0">
                    {entry.rating}
                  </span>
                )}
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => void handleTogglePin(entry.id)}
                    aria-label={lang === 'uk' ? 'Відкріпити' : 'Unpin'}
                    title={lang === 'uk' ? 'Відкріпити' : 'Unpin'}
                    className="w-6 h-6 rounded-lg text-[#9ca3af] hover:text-[#e87c6f] hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <PinOff className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderListenLaterView = () => {
    const items = activeFolder?.listenLaterItems || [];
    const existingSet = new Set(activeFolder?.itemIds || []);

    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#13151c] border border-white/[0.08] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Headphones className="w-4 h-4 text-[#e09f5a]" />
              <span className="text-sm font-semibold text-[#f3efe6]">
                {activeFolder?.name}
              </span>
              <span className="text-xs text-[#9ca3af]">
                ({lang === 'uk' ? 'лише без оцінки' : 'unrated queue'})
              </span>
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => setLlSearchOpen((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-[#e09f5a]/15 hover:bg-[#e09f5a]/25 border border-[#e09f5a]/40 text-xs font-semibold text-[#e09f5a] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {scope === 'song'
                    ? lang === 'uk'
                      ? 'Додати трек'
                      : 'Add track'
                    : lang === 'uk'
                      ? 'Додати реліз'
                      : 'Add release'}
                </span>
              </button>
            )}
          </div>

          {isOwner && llSearchOpen && (
            <div className="rounded-xl bg-[#0b0c10]/80 border border-white/10 p-3 space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={llQuery}
                  onChange={(e) => setLlQuery(e.target.value)}
                  placeholder={
                    lang === 'uk'
                      ? 'Пошук неоціненого у вашій бібліотеці...'
                      : 'Search unrated items in your library...'
                  }
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#13151c] border border-white/10 text-xs text-[#f3efe6] focus:outline-none focus:border-[#e09f5a]"
                />
              </div>

              {llSearching ? (
                <div className="py-4 flex justify-center">
                  <Loader2 className="w-4 h-4 animate-spin text-[#e09f5a]" />
                </div>
              ) : llResults.length === 0 ? (
                <p className="text-xs text-[#9ca3af] text-center py-2">
                  {lang === 'uk' ? 'Неоцінених позицій не знайдено.' : 'No unrated items found.'}
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-1.5">
                  {llResults.map((opt) => {
                    const added = existingSet.has(opt.id);
                    return (
                      <div
                        key={opt.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#13151c]/80 border border-white/[0.06]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {opt.coverUrl ? (
                            <img
                              src={opt.coverUrl}
                              alt={opt.title}
                              className="w-8 h-8 rounded object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded bg-[#1a1d27] flex items-center justify-center shrink-0">
                              <Music2 className="w-3.5 h-3.5 text-[#4b5563]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f3efe6] truncate">
                              {opt.title}
                            </div>
                            <div className="text-[11px] text-[#9ca3af] truncate">
                              {opt.artistName}
                              {opt.releaseTitle && opt.releaseTitle !== opt.title
                                ? ` · ${opt.releaseTitle}`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={added}
                          onClick={() => void handleAddListenLaterOption(opt)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                            added
                              ? 'bg-[#5fb38e]/15 text-[#5fb38e]'
                              : 'bg-[#e09f5a] text-[#0b0c10] hover:bg-[#d18f49]'
                          }`}
                        >
                          {added
                            ? lang === 'uk'
                              ? 'У черзі'
                              : 'Queued'
                            : lang === 'uk'
                              ? 'Додати'
                              : 'Add'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {items.length === 0 ? (
            <p className="text-xs text-[#9ca3af] py-4 text-center">
              {lang === 'uk'
                ? 'Черга «Послухати пізніше» порожня. Додайте сюди ще не оцінені релізи або треки.'
                : 'Your Listen Later queue is empty. Add unrated tracks or releases here.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {items.map((item) => {
                const pinned = activePins.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#0b0c10]/70 border border-white/[0.07] p-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.coverUrl ? (
                        <img
                          src={item.coverUrl}
                          alt={item.title}
                          className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-[#1a1d27] flex items-center justify-center shrink-0">
                          {scope === 'song' ? (
                            <Music2 className="w-4 h-4 text-[#4b5563]" />
                          ) : (
                            <Disc3 className="w-4 h-4 text-[#4b5563]" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        {item.releaseSlug ? (
                          <Link
                            to={`/releases/${item.releaseSlug}`}
                            className="text-xs sm:text-sm font-semibold text-[#f3efe6] hover:text-[#e09f5a] truncate block"
                          >
                            {item.title}
                          </Link>
                        ) : (
                          <div className="text-xs sm:text-sm font-semibold text-[#f3efe6] truncate">
                            {item.title}
                          </div>
                        )}
                        <div className="text-[11px] text-[#9ca3af] truncate">
                          {item.artistName}
                          {item.releaseTitle && item.releaseTitle !== item.title
                            ? ` · ${item.releaseTitle}`
                            : ''}
                          {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                        </div>
                      </div>
                    </div>

                    {isOwner && activeFolder && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleTogglePin(item.id)}
                          aria-label={pinned ? 'Unpin' : 'Pin'}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                            pinned
                              ? 'bg-[#e09f5a]/20 border-[#e09f5a]/50 text-[#e09f5a]'
                              : 'bg-white/[0.04] hover:bg-white/10 border-white/10 text-[#9ca3af]'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleFolderItem(activeFolder.id, item.id, true)}
                          aria-label={lang === 'uk' ? 'Прибрати' : 'Remove'}
                          className="w-7 h-7 rounded-lg bg-white/[0.04] hover:bg-[#d95d4e]/20 border border-white/10 text-[#9ca3af] hover:text-[#e87c6f] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderReleasesGrid = () => {
    if (filteredReleases.length === 0) {
      return (
        <div className="rounded-2xl bg-[#13151c] border border-white/[0.07] p-8 text-center text-sm text-[#9ca3af]">
          {t.noSharedItems}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredReleases.map((r) => {
          const pinned = activePins.includes(r.id);
          return (
            <div
              key={r.id}
              className="rounded-2xl bg-[#13151c] border border-white/[0.07] p-4 flex flex-col gap-3"
            >
              <div className="flex items-start gap-3.5">
                {r.cover_url ? (
                  <img
                    src={r.cover_url}
                    alt={r.title}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[#1a1d27] flex items-center justify-center shrink-0">
                    <Disc3 className="w-7 h-7 text-[#4b5563]" />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#e09f5a] font-semibold truncate">
                      {r.artist_name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 relative">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => void handleTogglePin(r.id)}
                          title={
                            pinned
                              ? lang === 'uk'
                                ? 'Відкріпити'
                                : 'Unpin'
                              : lang === 'uk'
                                ? 'Закріпити'
                                : 'Pin'
                          }
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer ${
                            pinned
                              ? 'bg-[#e09f5a]/20 border-[#e09f5a]/50 text-[#e09f5a]'
                              : 'bg-white/[0.04] hover:bg-white/10 border-white/10 text-[#9ca3af]'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                      )}
                      {isOwner && customFolders.length > 0 && (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenRelFolderMenuId((prev) => (prev === r.id ? null : r.id))
                            }
                            title={lang === 'uk' ? 'Додати в папку' : 'Add to folder'}
                            className="w-6 h-6 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[#9ca3af] flex items-center justify-center cursor-pointer"
                          >
                            <FolderPlus className="w-3 h-3" />
                          </button>
                          {openRelFolderMenuId === r.id && (
                            <div className="absolute right-0 top-full mt-1 z-30 w-48 rounded-xl bg-[#13151c] border border-white/15 shadow-2xl p-1.5 space-y-0.5">
                              {customFolders.map((f) => {
                                const inFolder = f.itemIds.includes(r.id);
                                return (
                                  <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => {
                                      void handleToggleFolderItem(f.id, r.id, inFolder);
                                      setOpenRelFolderMenuId(null);
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg text-xs text-left flex items-center justify-between gap-2 text-[#f3efe6] hover:bg-white/10 cursor-pointer"
                                  >
                                    <span className="truncate">{f.name}</span>
                                    {inFolder && (
                                      <Check className="w-3.5 h-3.5 text-[#5fb38e] shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                      {canViewRatings && r.rating !== null && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#e09f5a]/15 border border-[#e09f5a]/30 font-mono-num text-xs font-bold text-[#e09f5a]">
                          {r.rating}
                        </span>
                      )}
                    </div>
                  </div>
                  <Link
                    to={`/releases/${r.slug}`}
                    className="font-semibold text-sm text-[#f3efe6] hover:text-[#e09f5a] truncate block"
                  >
                    {r.title}
                  </Link>
                  <div className="text-[11px] text-[#9ca3af]">
                    {CATEGORY_LABELS[lang][r.category as Category] || r.category}
                    {r.release_year ? ` · ${r.release_year}` : ''}
                  </div>
                  {canViewRatings && r.best_song_title && (
                    <div className="text-[11px] text-[#5fb38e] inline-flex items-center gap-1 pt-0.5">
                      <Trophy className="w-3 h-3 shrink-0" />
                      <span>{r.best_song_title}</span>
                    </div>
                  )}
                  {canViewNotes && r.note && (
                    <div className="text-xs text-[#d1d5db] bg-[#0b0c10]/60 border border-white/[0.06] rounded-lg p-2 whitespace-pre-wrap mt-1 flex items-start gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-[#e09f5a] mt-0.5 shrink-0" />
                      <span>{r.note}</span>
                    </div>
                  )}
                </div>
              </div>
              {canViewRatings && r.rating !== null && (
                <RatingInteractions
                  ownerId={ownerId}
                  targetType="release"
                  targetId={r.id}
                  initialReactions={r.reactions || []}
                  initialCommentCount={r.commentCount || 0}
                  inlineCompact
                />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {!loadingFolders && (
        <FolderTabsBar
          folders={folders}
          activeFolderId={activeFolderId}
          totalCount={scope === 'song' ? songs.length : releases.length}
          isOwner={isOwner}
          onSelectFolder={setActiveFolderId}
          onCreateClick={() => {
            setEditingFolder(null);
            setModalOpen(true);
          }}
          onEditFolder={(folder) => {
            setEditingFolder(folder);
            setModalOpen(true);
          }}
          onDeleteFolder={(folder) => void handleDeleteFolder(folder)}
          onReorderFolders={(ids) => void handleReorderFolders(ids)}
        />
      )}

      {pinError && (
        <div className="rounded-xl bg-[#d95d4e]/15 border border-[#d95d4e]/40 px-3 py-2 text-xs text-[#e87c6f]">
          {pinError}
        </div>
      )}

      {renderPinnedBlock()}

      {isListenLaterView ? (
        renderListenLaterView()
      ) : scope === 'song' ? (
        filteredSongs.length === 0 ? (
          <div className="rounded-2xl bg-[#13151c] border border-white/[0.07] p-8 text-center text-sm text-[#9ca3af]">
            {t.noSharedItems}
          </div>
        ) : (
          <ProfileRatingsView
            ownerId={ownerId}
            songs={filteredSongs}
            releases={releases}
            canViewRatings={canViewRatings}
            canViewNotes={canViewNotes}
            searchQuery={searchQuery}
            isOwner={isOwner}
            pinnedIds={activePins}
            customFolders={customFolders}
            onTogglePin={(id) => void handleTogglePin(id)}
            onToggleFolderItem={(fid, sid, inFolder) =>
              void handleToggleFolderItem(fid, sid, inFolder)
            }
          />
        )
      ) : (
        renderReleasesGrid()
      )}

      {pinToast && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-40 rounded-2xl bg-[#13151c] border border-[#e09f5a]/45 shadow-2xl px-3.5 py-2.5 flex items-center gap-3 text-xs"
        >
          <div className="flex items-center gap-1.5 text-[#f3efe6] font-medium">
            <Pin className="w-3.5 h-3.5 text-[#e09f5a] shrink-0" />
            <span>
              {lang === 'uk'
                ? `Закріплено зверху (${pinToast.count}/${pinToast.max})`
                : `Pinned to top (${pinToast.count}/${pinToast.max})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              pinnedAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              setPinToast(null);
            }}
            className="px-2.5 py-1 rounded-lg bg-[#e09f5a]/20 hover:bg-[#e09f5a]/30 border border-[#e09f5a]/40 text-[#e09f5a] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>{lang === 'uk' ? 'До закріплених' : 'To pinned'}</span>
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setPinToast(null)}
            aria-label={t.close}
            className="text-[#6b7280] hover:text-[#f3efe6] p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isOwner && (
        <FolderModal
          open={modalOpen}
          scope={scope}
          notesVisibility={notesVisibility}
          editingFolder={editingFolder}
          onClose={() => setModalOpen(false)}
          onSaved={(saved, isEdit) => {
            if (isEdit) {
              setFolders((prev) => prev.map((f) => (f.id === saved.id ? saved : f)));
            } else {
              setFolders((prev) => [...prev, saved]);
              setActiveFolderId(saved.id);
            }
          }}
        />
      )}
    </div>
  );
}
