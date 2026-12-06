import { useState } from 'react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { UserFolderDTO } from '../types';
import { FolderIcon } from './FolderModal';

interface FolderTabsBarProps {
  folders: UserFolderDTO[];
  activeFolderId: number; // 0 = All
  totalCount: number;
  isOwner: boolean;
  onSelectFolder: (folderId: number) => void;
  onCreateClick?: () => void;
  onEditFolder?: (folder: UserFolderDTO) => void;
  onDeleteFolder?: (folder: UserFolderDTO) => void;
  onReorderFolders?: (orderedIds: number[]) => void;
}

export function FolderTabsBar({
  folders,
  activeFolderId,
  totalCount,
  isOwner,
  onSelectFolder,
  onCreateClick,
  onEditFolder,
  onDeleteFolder,
  onReorderFolders,
}: FolderTabsBarProps) {
  const { lang } = usePreferences();
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);

  if (!isOwner && folders.length === 0) return null;

  const activeFolder = folders.find((f) => f.id === activeFolderId) || null;

  const handleDropOnFolder = (targetId: number) => {
    if (!isOwner || !draggingId || draggingId === targetId || !onReorderFolders) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    const ids = folders.map((f) => f.id);
    const fromIdx = ids.indexOf(draggingId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDraggingId(null);
    setDragOverId(null);
    onReorderFolders(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0 overflow-x-auto pb-1">
          <div className="flex items-center gap-1.5 min-w-max">
            <button
              type="button"
              onClick={() => onSelectFolder(0)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 ${
                activeFolderId === 0
                  ? 'bg-[#e09f5a]/15 border-[#e09f5a]/50 text-[#f3efe6]'
                  : 'bg-[#13151c] border-white/[0.08] text-[#9ca3af] hover:text-[#f3efe6] hover:border-white/20'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#e09f5a]" />
              <span>{lang === 'uk' ? 'Усі' : 'All'}</span>
              <span className="text-[10px] font-mono-num opacity-75">{totalCount}</span>
            </button>

            {folders.map((folder) => {
              const isActive = activeFolderId === folder.id;
              const isDragTarget = dragOverId === folder.id && draggingId !== folder.id;
              const countLabel =
                folder.kind === 'custom' || folder.templateType === 'listen_later'
                  ? folder.itemIds.length
                  : folder.itemLimit;

              return (
                <button
                  key={folder.id}
                  type="button"
                  draggable={isOwner}
                  onDragStart={() => setDraggingId(folder.id)}
                  onDragOver={(e) => {
                    if (!isOwner) return;
                    e.preventDefault();
                    setDragOverId(folder.id);
                  }}
                  onDragLeave={() => setDragOverId(null)}
                  onDrop={() => handleDropOnFolder(folder.id)}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onClick={() => onSelectFolder(folder.id)}
                  style={
                    isActive
                      ? {
                          borderColor: `${folder.color}88`,
                          backgroundColor: `${folder.color}20`,
                        }
                      : undefined
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'text-[#f3efe6]'
                      : 'bg-[#13151c] border-white/[0.08] text-[#9ca3af] hover:text-[#f3efe6] hover:border-white/20'
                  } ${isDragTarget ? 'ring-2 ring-[#e09f5a]/70' : ''}`}
                >
                  <FolderIcon name={folder.icon} color={folder.color} className="w-3.5 h-3.5 shrink-0" />
                  <span className="max-w-[140px] truncate">{folder.name}</span>
                  {countLabel !== null && countLabel !== undefined && (
                    <span className="text-[10px] font-mono-num opacity-75">{countLabel}</span>
                  )}
                </button>
              );
            })}

            {isOwner && onCreateClick && (
              <button
                type="button"
                onClick={onCreateClick}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 bg-white/[0.04] hover:bg-white/[0.1] border border-dashed border-white/15 text-[#9ca3af] hover:text-[#e09f5a] cursor-pointer shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'uk' ? 'Папка' : 'Folder'}</span>
              </button>
            )}
          </div>
        </div>

        {isOwner && activeFolder && (
          <div className="flex items-center gap-1 shrink-0 pb-1">
            {onEditFolder && (
              <button
                type="button"
                onClick={() => onEditFolder(activeFolder)}
                aria-label={lang === 'uk' ? 'Редагувати папку' : 'Edit folder'}
                className="w-7 h-7 rounded-lg bg-[#13151c] hover:bg-white/10 border border-white/10 flex items-center justify-center text-[#9ca3af] hover:text-[#e09f5a] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {onDeleteFolder && (
              <button
                type="button"
                onClick={() => onDeleteFolder(activeFolder)}
                aria-label={lang === 'uk' ? 'Видалити папку' : 'Delete folder'}
                className="w-7 h-7 rounded-lg bg-[#13151c] hover:bg-[#d95d4e]/20 border border-white/10 flex items-center justify-center text-[#9ca3af] hover:text-[#e87c6f] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
