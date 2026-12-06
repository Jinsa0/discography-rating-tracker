import { useEffect, useState } from 'react';
import {
  Bookmark,
  Clock,
  Disc3,
  FileText,
  Flame,
  Folder,
  Headphones,
  Heart,
  List,
  Loader2,
  Music2,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { api } from '../api';
import { usePreferences } from '../context/PreferencesContext';
import type {
  FolderKind,
  FolderScope,
  FolderTemplateType,
  UserFolderDTO,
  VisibilityMode,
} from '../types';

export const FOLDER_ICON_OPTIONS = [
  { key: 'folder', Icon: Folder },
  { key: 'star', Icon: Star },
  { key: 'flame', Icon: Flame },
  { key: 'clock', Icon: Clock },
  { key: 'bookmark', Icon: Bookmark },
  { key: 'headphones', Icon: Headphones },
  { key: 'heart', Icon: Heart },
  { key: 'disc', Icon: Disc3 },
  { key: 'music', Icon: Music2 },
  { key: 'file-text', Icon: FileText },
  { key: 'sparkles', Icon: Sparkles },
  { key: 'list', Icon: List },
] as const;

export const FOLDER_COLOR_OPTIONS = [
  '#e09f5a',
  '#d95d4e',
  '#5fb38e',
  '#38bdf8',
  '#a855f7',
  '#f472b6',
] as const;

export function FolderIcon({
  name,
  color,
  className = 'w-3.5 h-3.5',
}: {
  name: string;
  color?: string;
  className?: string;
}) {
  const found = FOLDER_ICON_OPTIONS.find((o) => o.key === name) || FOLDER_ICON_OPTIONS[0];
  const Icon = found.Icon;
  return <Icon className={className} style={color ? { color } : undefined} />;
}

interface FolderModalProps {
  open: boolean;
  scope: FolderScope;
  notesVisibility: VisibilityMode;
  editingFolder: UserFolderDTO | null;
  onClose: () => void;
  onSaved: (folder: UserFolderDTO, isEdit: boolean) => void;
}

export function FolderModal({
  open,
  scope,
  notesVisibility,
  editingFolder,
  onClose,
  onSaved,
}: FolderModalProps) {
  const { lang, t } = usePreferences();

  const [kind, setKind] = useState<FolderKind>('custom');
  const [templateType, setTemplateType] = useState<FolderTemplateType>('top');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('folder');
  const [color, setColor] = useState<string>('#e09f5a');
  const [itemLimit, setItemLimit] = useState<number | null>(25);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingFolder) {
      setKind(editingFolder.kind);
      setTemplateType(editingFolder.templateType || 'top');
      setName(editingFolder.name);
      setIcon(editingFolder.icon || 'folder');
      setColor(editingFolder.color || '#e09f5a');
      setItemLimit(editingFolder.itemLimit ?? null);
    } else {
      setKind('custom');
      setTemplateType('top');
      setName('');
      setIcon('folder');
      setColor('#e09f5a');
      setItemLimit(25);
    }
  }, [open, editingFolder]);

  if (!open) return null;

  const templateMeta: Record<
    FolderTemplateType,
    { labelUk: string; labelEn: string; descUk: string; descEn: string; defaultIcon: string }
  > = {
    top: {
      labelUk: 'Топ найкращих / 100-бальники',
      labelEn: 'Top Rated / 100s',
      descUk: 'Найвищі оцінки з урахуванням обраного ліміту',
      descEn: 'Highest rated entries up to the selected limit',
      defaultIcon: 'star',
    },
    recent: {
      labelUk: 'Нещодавно оцінені',
      labelEn: 'Recently Rated',
      descUk: 'Останні оцінки за часом (rated_at)',
      descEn: 'Latest rated items sorted by timestamp',
      defaultIcon: 'clock',
    },
    listen_later: {
      labelUk: 'Послухати пізніше',
      labelEn: 'Listen Later',
      descUk: 'Черга ще не оціненого, не змішується з основним списком',
      descEn: 'Unrated listening queue kept separate from rated items',
      defaultIcon: 'headphones',
    },
    with_notes: {
      labelUk: 'З нотатками',
      labelEn: 'With Notes',
      descUk: 'Лише елементи з вашими нотатками (наслідує приватність нотаток)',
      descEn: 'Only items with personal notes (follows notes privacy)',
      defaultIcon: 'file-text',
    },
  };

  const notesBlocked = notesVisibility === 'nobody';

  const handleSelectTemplate = (tpl: FolderTemplateType) => {
    if (tpl === 'with_notes' && notesBlocked) return;
    setTemplateType(tpl);
    setIcon(templateMeta[tpl].defaultIcon);
    if (!editingFolder && (!name.trim() || Object.values(templateMeta).some((m) => m.labelUk === name || m.labelEn === name))) {
      setName(lang === 'uk' ? templateMeta[tpl].labelUk : templateMeta[tpl].labelEn);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(lang === 'uk' ? 'Вкажіть назву папки.' : 'Enter a folder name.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editingFolder) {
        await api.updateFolder(editingFolder.id, {
          name: trimmed,
          icon,
          color,
          itemLimit: kind === 'template' ? itemLimit : null,
        });
        onSaved(
          {
            ...editingFolder,
            name: trimmed,
            icon,
            color,
            itemLimit: kind === 'template' ? itemLimit : null,
          },
          true
        );
      } else {
        const res = await api.createFolder({
          scope,
          name: trimmed,
          icon,
          color,
          kind,
          templateType: kind === 'template' ? templateType : null,
          itemLimit: kind === 'template' ? itemLimit : null,
        });
        onSaved(res.folder, false);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorText);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-[#13151c] border border-white/15 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <FolderIcon name={icon} color={color} className="w-5 h-5" />
            <h2 className="font-display text-sm sm:text-base font-bold text-[#f3efe6]">
              {editingFolder
                ? lang === 'uk'
                  ? 'Редагувати папку'
                  : 'Edit Folder'
                : lang === 'uk'
                  ? 'Нова папка'
                  : 'New Folder'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="text-[#9ca3af] hover:text-[#f3efe6] p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {!editingFolder && (
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#0b0c10] p-1 border border-white/[0.08]">
              {(
                [
                  { key: 'custom' as const, uk: 'Своя папка', en: 'Custom Folder' },
                  { key: 'template' as const, uk: 'За шаблоном', en: 'From Template' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setKind(opt.key);
                    if (opt.key === 'template' && !name.trim()) {
                      setName(
                        lang === 'uk'
                          ? templateMeta[templateType].labelUk
                          : templateMeta[templateType].labelEn
                      );
                      setIcon(templateMeta[templateType].defaultIcon);
                    }
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    kind === opt.key
                      ? 'bg-[#e09f5a] text-[#0b0c10]'
                      : 'text-[#9ca3af] hover:text-[#f3efe6]'
                  }`}
                >
                  {lang === 'uk' ? opt.uk : opt.en}
                </button>
              ))}
            </div>
          )}

          {kind === 'template' && !editingFolder && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#9ca3af]">
                {lang === 'uk' ? 'Оберіть шаблон:' : 'Choose template:'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['top', 'recent', 'listen_later', 'with_notes'] as FolderTemplateType[]).map(
                  (tpl) => {
                    const m = templateMeta[tpl];
                    const disabled = tpl === 'with_notes' && notesBlocked;
                    const active = templateType === tpl;
                    return (
                      <button
                        key={tpl}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelectTemplate(tpl)}
                        className={`text-left p-2.5 rounded-xl border transition-all space-y-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-[#e09f5a]/15 border-[#e09f5a]/55 text-[#f3efe6]'
                            : 'bg-[#0b0c10]/70 border-white/[0.08] text-[#d1d5db] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <FolderIcon name={m.defaultIcon} color={active ? color : undefined} />
                          <span className="truncate">
                            {lang === 'uk' ? m.labelUk : m.labelEn}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9ca3af] leading-snug">
                          {disabled
                            ? lang === 'uk'
                              ? 'Недоступно, коли нотатки сховані від усіх'
                              : 'Unavailable while notes are hidden from everyone'
                            : lang === 'uk'
                              ? m.descUk
                              : m.descEn}
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-[#9ca3af] mb-1">
              {lang === 'uk' ? 'Назва папки' : 'Folder name'}
            </label>
            <input
              type="text"
              maxLength={60}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'uk' ? 'Наприклад: Нічний вайб' : 'e.g. Late Night Vibe'}
              className="w-full h-10 px-3 rounded-xl bg-[#0b0c10] border border-white/10 text-sm text-[#f3efe6] focus:outline-none focus:border-[#e09f5a]"
            />
          </div>

          {kind === 'template' && templateType !== 'listen_later' && (
            <div>
              <label className="block text-xs text-[#9ca3af] mb-1.5">
                {lang === 'uk' ? 'Ліміт елементів' : 'Item limit'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {([10, 25, 50, null] as (number | null)[]).map((lim) => (
                  <button
                    key={String(lim)}
                    type="button"
                    onClick={() => setItemLimit(lim)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      itemLimit === lim
                        ? 'bg-[#e09f5a]/20 border-[#e09f5a]/50 text-[#e09f5a]'
                        : 'bg-[#0b0c10] border-white/10 text-[#9ca3af] hover:text-[#f3efe6]'
                    }`}
                  >
                    {lim === null ? (lang === 'uk' ? 'Усі' : 'All') : lim}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#9ca3af] mb-1.5">
                {lang === 'uk' ? 'Іконка' : 'Icon'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FOLDER_ICON_OPTIONS.map(({ key, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center border cursor-pointer transition-all ${
                      icon === key
                        ? 'bg-[#e09f5a]/20 border-[#e09f5a] text-[#e09f5a]'
                        : 'bg-[#0b0c10] border-white/10 text-[#9ca3af] hover:text-[#f3efe6]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#9ca3af] mb-1.5">
                {lang === 'uk' ? 'Акцентний колір' : 'Accent color'}
              </label>
              <div className="flex flex-wrap gap-2">
                {FOLDER_COLOR_OPTIONS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    aria-label={hex}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                      color === hex ? 'border-white scale-110' : 'border-transparent opacity-80'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-[#e87c6f]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#d1d5db] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#e09f5a] hover:bg-[#d18f49] disabled:opacity-50 text-[#0b0c10] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {editingFolder
                  ? lang === 'uk'
                    ? 'Зберегти'
                    : 'Save'
                  : lang === 'uk'
                    ? 'Створити'
                    : 'Create'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
