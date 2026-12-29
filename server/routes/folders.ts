import express from 'express';
import type { Db } from '../db.ts';
import { requireAuth } from './auth.ts';
import {
  evaluateScopeAccess,
  getRelationship,
  isBlockedEitherWay,
  parseVisibility,
} from '../services/socialHelpers.ts';

type FolderScope = 'song' | 'release';
type FolderKind = 'custom' | 'template';
type FolderTemplateType = 'top' | 'recent' | 'listen_later' | 'with_notes';

const VALID_SCOPES = new Set<FolderScope>(['song', 'release']);
const VALID_KINDS = new Set<FolderKind>(['custom', 'template']);
const VALID_TEMPLATES = new Set<FolderTemplateType>([
  'top',
  'recent',
  'listen_later',
  'with_notes',
]);
const VALID_ICONS = new Set([
  'folder',
  'star',
  'flame',
  'clock',
  'bookmark',
  'headphones',
  'heart',
  'disc',
  'music',
  'file-text',
  'sparkles',
  'list',
]);
const VALID_LIMITS = new Set([10, 25, 50]);

async function resolveFolderOwner(db: Db, rawParam: unknown) {
  const rawStr = Array.isArray(rawParam) ? rawParam[0] : rawParam;
  let decoded = '';
  try {
    decoded = decodeURIComponent(String(rawStr || ''));
  } catch {
    decoded = String(rawStr || '');
  }
  const clean = decoded.trim().replace(/^@/, '');
  if (!clean) return undefined;

  const cols =
    'id, slug, ratings_visibility, notes_visibility, telegram_chat_id';
  if (/^\d+$/.test(clean)) {
    return db.get<{
      id: number;
      slug: string | null;
      ratings_visibility: string | null;
      notes_visibility: string | null;
      telegram_chat_id: string | null;
    }>(`SELECT ${cols} FROM users WHERE id = ?`, [Number(clean)]);
  }
  return db.get<{
    id: number;
    slug: string | null;
    ratings_visibility: string | null;
    notes_visibility: string | null;
    telegram_chat_id: string | null;
  }>(`SELECT ${cols} FROM users WHERE lower(slug) = lower(?)`, [clean]);
}

function sanitizeColor(raw: unknown): string {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : '#e09f5a';
}

function sanitizeIcon(raw: unknown): string {
  const s = String(raw || '').trim();
  return VALID_ICONS.has(s) ? s : 'folder';
}

export function createFoldersRouter(getDbFn: () => Promise<Db>) {
  const router = express.Router();

  // Get user's folders + pins for a given scope ('song' | 'release')
  router.get('/users/:idOrSlug', async (req, res) => {
    const db = await getDbFn();
    const viewerId = req.user ? req.user.id : null;
    const scopeParam = String(req.query.scope || 'song');
    const scope: FolderScope = scopeParam === 'release' ? 'release' : 'song';

    const ownerRow = await resolveFolderOwner(db, req.params.idOrSlug);
    if (!ownerRow) {
      res.status(404).json({ error: 'Користувача не знайдено.' });
      return;
    }

    const ownerId = Number(ownerRow.id);
    if (viewerId !== null && (await isBlockedEitherWay(db, viewerId, ownerId))) {
      res.status(404).json({ error: 'Користувача не знайдено.' });
      return;
    }

    const maxPins = ownerRow.telegram_chat_id ? 10 : 5;
    const isSelf = viewerId === ownerId;
    const rel =
      viewerId !== null
        ? await getRelationship(db, viewerId, ownerId)
        : { iFollow: false, followsMe: false, isFriend: false };

    const ratingsMode = parseVisibility(ownerRow.ratings_visibility, 'everyone');
    const notesMode = parseVisibility(ownerRow.notes_visibility, 'nobody');

    const [canViewRatings, canViewNotes] = isSelf
      ? [true, true]
      : await Promise.all([
          evaluateScopeAccess(db, ownerId, viewerId, ratingsMode, 'ratings', rel.isFriend),
          evaluateScopeAccess(db, ownerId, viewerId, notesMode, 'notes', rel.isFriend),
        ]);

    if (!canViewRatings) {
      res.json({ folders: [], generalPins: [], maxPins });
      return;
    }

    const [folderRows, pinRows] = await Promise.all([
      db.all<{
        id: number;
        scope: FolderScope;
        name: string;
        icon: string;
        color: string;
        kind: FolderKind;
        template_type: FolderTemplateType | null;
        item_limit: number | null;
        sort_order: number;
      }>(
        `SELECT id, scope, name, icon, color, kind, template_type, item_limit, sort_order
         FROM user_folders
         WHERE user_id = ? AND scope = ?
         ORDER BY sort_order ASC, id ASC`,
        [ownerId, scope]
      ),
      db.all<{ folder_id: number; target_id: number; pin_order: number }>(
        `SELECT folder_id, target_id, pin_order
         FROM user_pins
         WHERE user_id = ? AND scope = ?
         ORDER BY pin_order ASC, id ASC`,
        [ownerId, scope]
      ),
    ]);

    const visibleFolders = folderRows.filter((f) => {
      if (f.kind === 'template' && f.template_type === 'with_notes' && !canViewNotes) {
        return false;
      }
      return true;
    });

    const folderIds = visibleFolders.map((f) => Number(f.id));
    const folderItemsMap = new Map<number, number[]>();
    if (folderIds.length > 0) {
      const itemRows = await db.all<{ folder_id: number; target_id: number }>(
        `SELECT folder_id, target_id
         FROM user_folder_items
         WHERE folder_id IN (${folderIds.map(() => '?').join(',')})
         ORDER BY added_at DESC, id DESC`,
        folderIds
      );
      for (const row of itemRows) {
        const fid = Number(row.folder_id);
        if (!folderItemsMap.has(fid)) folderItemsMap.set(fid, []);
        folderItemsMap.get(fid)!.push(Number(row.target_id));
      }
    }

    // Hydrate unrated Listen Later items across all listen_later folders
    const listenLaterIds = Array.from(
      new Set(
        visibleFolders
          .filter((f) => f.kind === 'template' && f.template_type === 'listen_later')
          .flatMap((f) => folderItemsMap.get(Number(f.id)) || [])
      )
    );

    const listenLaterMap = new Map<
      number,
      {
        id: number;
        title: string;
        artistName: string;
        coverUrl: string | null;
        releaseSlug: string | null;
        releaseTitle: string | null;
        releaseYear: number | null;
        category: string;
        durationMs: number | null;
      }
    >();

    if (listenLaterIds.length > 0) {
      const ph = listenLaterIds.map(() => '?').join(',');
      if (scope === 'song') {
        const rows = await db.all<{
          id: number;
          title: string;
          artist_name: string;
          cover_url: string | null;
          release_cover_url: string | null;
          release_slug: string | null;
          release_title: string | null;
          release_year: number | null;
          category: string;
          duration_ms: number | null;
        }>(
          `SELECT
            s.id,
            s.title,
            a.name AS artist_name,
            s.cover_url,
            pr.cover_url AS release_cover_url,
            pr.slug AS release_slug,
            pr.title AS release_title,
            pr.release_year,
            s.category,
            s.duration_ms
           FROM songs s
           JOIN artists a ON a.id = s.artist_id
           LEFT JOIN releases pr ON pr.id = s.primary_release_id
           LEFT JOIN song_ratings sr ON sr.song_id = s.id AND sr.user_id = ?
           WHERE s.id IN (${ph})
             AND sr.rating IS NULL`,
          [ownerId, ...listenLaterIds]
        );
        for (const r of rows) {
          listenLaterMap.set(Number(r.id), {
            id: Number(r.id),
            title: String(r.title),
            artistName: String(r.artist_name),
            coverUrl: r.cover_url || r.release_cover_url || null,
            releaseSlug: r.release_slug ? String(r.release_slug) : null,
            releaseTitle: r.release_title ? String(r.release_title) : null,
            releaseYear: r.release_year !== null ? Number(r.release_year) : null,
            category: String(r.category || 'Other'),
            durationMs: r.duration_ms !== null ? Number(r.duration_ms) : null,
          });
        }
      } else {
        const rows = await db.all<{
          id: number;
          title: string;
          slug: string;
          artist_name: string;
          cover_url: string | null;
          release_year: number | null;
          category: string;
        }>(
          `SELECT
            r.id,
            r.title,
            r.slug,
            a.name AS artist_name,
            r.cover_url,
            r.release_year,
            r.category
           FROM releases r
           JOIN artists a ON a.id = r.artist_id
           LEFT JOIN release_ratings rr ON rr.release_id = r.id AND rr.user_id = ?
           WHERE r.id IN (${ph})
             AND rr.rating IS NULL`,
          [ownerId, ...listenLaterIds]
        );
        for (const r of rows) {
          listenLaterMap.set(Number(r.id), {
            id: Number(r.id),
            title: String(r.title),
            artistName: String(r.artist_name),
            coverUrl: r.cover_url || null,
            releaseSlug: String(r.slug),
            releaseTitle: String(r.title),
            releaseYear: r.release_year !== null ? Number(r.release_year) : null,
            category: String(r.category || 'Other'),
            durationMs: null,
          });
        }
      }
    }

    const pinsByFolder = new Map<number, number[]>();
    for (const p of pinRows) {
      const fid = Number(p.folder_id);
      if (!pinsByFolder.has(fid)) pinsByFolder.set(fid, []);
      pinsByFolder.get(fid)!.push(Number(p.target_id));
    }

    const folders = visibleFolders.map((f) => {
      const fid = Number(f.id);
      const rawItemIds = folderItemsMap.get(fid) || [];
      const isListenLater = f.kind === 'template' && f.template_type === 'listen_later';
      const listenLaterItems = isListenLater
        ? rawItemIds
            .map((tid) => listenLaterMap.get(tid))
            .filter((item): item is NonNullable<typeof item> => Boolean(item))
        : undefined;
      return {
        id: fid,
        scope: f.scope,
        name: String(f.name),
        icon: String(f.icon || 'folder'),
        color: String(f.color || '#e09f5a'),
        kind: f.kind,
        templateType: f.template_type || null,
        itemLimit: f.item_limit !== null && f.item_limit !== undefined ? Number(f.item_limit) : null,
        sortOrder: Number(f.sort_order || 0),
        itemIds: isListenLater && listenLaterItems ? listenLaterItems.map((i) => i.id) : rawItemIds,
        pins: pinsByFolder.get(fid) || [],
        ...(listenLaterItems ? { listenLaterItems } : {}),
      };
    });

    res.json({
      folders,
      generalPins: pinsByFolder.get(0) || [],
      maxPins,
    });
  });

  // Create folder
  router.post('/', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const scope = String(req.body?.scope || '') as FolderScope;
    const name = String(req.body?.name || '').trim().slice(0, 60);
    const kind = String(req.body?.kind || 'custom') as FolderKind;
    const rawTemplate = req.body?.templateType ? String(req.body.templateType) : null;
    const rawLimit =
      req.body?.itemLimit !== null && req.body?.itemLimit !== undefined
        ? Number(req.body.itemLimit)
        : null;

    if (!VALID_SCOPES.has(scope)) {
      res.status(400).json({ error: 'Некоректний тип списку.' });
      return;
    }
    if (!name) {
      res.status(400).json({ error: 'Вкажіть назву папки.' });
      return;
    }
    if (!VALID_KINDS.has(kind)) {
      res.status(400).json({ error: 'Некоректний режим папки.' });
      return;
    }

    let templateType: FolderTemplateType | null = null;
    if (kind === 'template') {
      if (!rawTemplate || !VALID_TEMPLATES.has(rawTemplate as FolderTemplateType)) {
        res.status(400).json({ error: 'Виберіть коректний шаблон.' });
        return;
      }
      templateType = rawTemplate as FolderTemplateType;
      if (templateType === 'with_notes') {
        const uRow = await db.get<{ notes_visibility: string | null }>(
          'SELECT notes_visibility FROM users WHERE id = ?',
          [userId]
        );
        if (parseVisibility(uRow?.notes_visibility, 'nobody') === 'nobody') {
          res.status(400).json({
            error: 'Шаблон «З нотатками» доступний лише коли видимість нотаток не «Ніхто».',
          });
          return;
        }
      }
    }

    const itemLimit =
      kind === 'template' && rawLimit !== null && VALID_LIMITS.has(rawLimit) ? rawLimit : null;
    const icon = sanitizeIcon(req.body?.icon);
    const color = sanitizeColor(req.body?.color);

    const maxSortRow = await db.get<{ mx: number | null }>(
      'SELECT MAX(sort_order) AS mx FROM user_folders WHERE user_id = ? AND scope = ?',
      [userId, scope]
    );
    const nextSort = (maxSortRow?.mx !== null && maxSortRow?.mx !== undefined ? Number(maxSortRow.mx) : -1) + 1;

    const ins = await db.run(
      `INSERT INTO user_folders (user_id, scope, name, icon, color, kind, template_type, item_limit, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, scope, name, icon, color, kind, templateType, itemLimit, nextSort]
    );

    res.status(201).json({
      folder: {
        id: Number(ins.lastInsertRowid),
        scope,
        name,
        icon,
        color,
        kind,
        templateType,
        itemLimit,
        sortOrder: nextSort,
        itemIds: [],
        pins: [],
        ...(templateType === 'listen_later' ? { listenLaterItems: [] } : {}),
      },
    });
  });

  // Reorder folders
  router.put('/reorder', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const scope = String(req.body?.scope || '') as FolderScope;
    const rawIds = req.body?.orderedIds;
    if (!VALID_SCOPES.has(scope) || !Array.isArray(rawIds)) {
      res.status(400).json({ error: 'Некоректні дані сортування.' });
      return;
    }

    const orderedIds = rawIds.map(Number).filter((id) => Number.isInteger(id) && id > 0);
    await db.batch(
      orderedIds.map((fid, idx) => ({
        sql: 'UPDATE user_folders SET sort_order = ? WHERE id = ? AND user_id = ? AND scope = ?',
        args: [idx, fid, userId, scope],
      }))
    );

    res.json({ ok: true });
  });

  // Toggle pin in general list (folderId = 0) or specific folder
  router.post('/pins/toggle', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const scope = String(req.body?.scope || '') as FolderScope;
    const folderId = req.body?.folderId ? Number(req.body.folderId) : 0;
    const targetId = Number(req.body?.targetId);

    if (
      !VALID_SCOPES.has(scope) ||
      !Number.isInteger(folderId) ||
      folderId < 0 ||
      !Number.isInteger(targetId) ||
      targetId <= 0
    ) {
      res.status(400).json({ error: 'Некоректні параметри закріплення.' });
      return;
    }

    if (folderId > 0) {
      const folder = await db.get<{ id: number }>(
        'SELECT id FROM user_folders WHERE id = ? AND user_id = ? AND scope = ?',
        [folderId, userId, scope]
      );
      if (!folder) {
        res.status(404).json({ error: 'Папку не знайдено.' });
        return;
      }
    }

    const existing = await db.get<{ id: number }>(
      `SELECT id FROM user_pins WHERE user_id = ? AND scope = ? AND folder_id = ? AND target_id = ?`,
      [userId, scope, folderId, targetId]
    );

    if (existing) {
      await db.run('DELETE FROM user_pins WHERE id = ?', [existing.id]);
      const rows = await db.all<{ target_id: number }>(
        `SELECT target_id FROM user_pins WHERE user_id = ? AND scope = ? AND folder_id = ? ORDER BY pin_order ASC, id ASC`,
        [userId, scope, folderId]
      );
      res.json({ pinned: false, pins: rows.map((r) => Number(r.target_id)) });
      return;
    }

    const [userRow, countRow, maxOrderRow] = await Promise.all([
      db.get<{ telegram_chat_id: string | null }>(
        'SELECT telegram_chat_id FROM users WHERE id = ?',
        [userId]
      ),
      db.get<{ cnt: number }>(
        'SELECT COUNT(*) AS cnt FROM user_pins WHERE user_id = ? AND scope = ? AND folder_id = ?',
        [userId, scope, folderId]
      ),
      db.get<{ mx: number | null }>(
        'SELECT MAX(pin_order) AS mx FROM user_pins WHERE user_id = ? AND scope = ? AND folder_id = ?',
        [userId, scope, folderId]
      ),
    ]);

    const maxPins = userRow?.telegram_chat_id ? 10 : 5;
    if (Number(countRow?.cnt || 0) >= maxPins) {
      res.status(400).json({
        error: `Досягнуто ліміту закріплень (${maxPins}). Прив’яжіть Telegram-бота для розширення до 10.`,
      });
      return;
    }

    const nextOrder =
      (maxOrderRow?.mx !== null && maxOrderRow?.mx !== undefined ? Number(maxOrderRow.mx) : -1) + 1;

    await db.run(
      `INSERT INTO user_pins (user_id, scope, folder_id, target_id, pin_order) VALUES (?, ?, ?, ?, ?)`,
      [userId, scope, folderId, targetId, nextOrder]
    );

    const rows = await db.all<{ target_id: number }>(
      `SELECT target_id FROM user_pins WHERE user_id = ? AND scope = ? AND folder_id = ? ORDER BY pin_order ASC, id ASC`,
      [userId, scope, folderId]
    );
    res.json({ pinned: true, pins: rows.map((r) => Number(r.target_id)) });
  });

  // Reorder pins
  router.put('/pins/reorder', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const scope = String(req.body?.scope || '') as FolderScope;
    const folderId = req.body?.folderId ? Number(req.body.folderId) : 0;
    const rawIds = req.body?.orderedTargetIds;

    if (
      !VALID_SCOPES.has(scope) ||
      !Number.isInteger(folderId) ||
      folderId < 0 ||
      !Array.isArray(rawIds)
    ) {
      res.status(400).json({ error: 'Некоректні дані сортування закріплень.' });
      return;
    }

    const orderedTargetIds = rawIds.map(Number).filter((id) => Number.isInteger(id) && id > 0);
    await db.batch(
      orderedTargetIds.map((tid, idx) => ({
        sql: `UPDATE user_pins SET pin_order = ? WHERE user_id = ? AND scope = ? AND folder_id = ? AND target_id = ?`,
        args: [idx, userId, scope, folderId, tid],
      }))
    );

    res.json({ ok: true });
  });

  // Search unrated tracks/releases in user's library for Listen Later picker
  router.get('/me/unrated', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const scopeParam = String(req.query.scope || 'song');
    const scope: FolderScope = scopeParam === 'release' ? 'release' : 'song';
    const q = String(req.query.q || '').trim().slice(0, 200).toLowerCase();
    const likeQ = `%${q}%`;

    if (scope === 'song') {
      const rows = await db.all<{
        id: number;
        title: string;
        artist_name: string;
        cover_url: string | null;
        release_cover_url: string | null;
        release_title: string | null;
        release_year: number | null;
        category: string;
        duration_ms: number | null;
      }>(
        `SELECT
          s.id,
          s.title,
          a.name AS artist_name,
          s.cover_url,
          pr.cover_url AS release_cover_url,
          pr.title AS release_title,
          pr.release_year,
          s.category,
          s.duration_ms
         FROM songs s
         JOIN artists a ON a.id = s.artist_id
         JOIN user_artists ua ON ua.artist_id = s.artist_id AND ua.user_id = ?
         LEFT JOIN releases pr ON pr.id = s.primary_release_id
         LEFT JOIN song_ratings sr ON sr.song_id = s.id AND sr.user_id = ?
         WHERE sr.rating IS NULL
           AND s.is_alt_or_secondary = 0
           AND (? = '' OR lower(s.title) LIKE ? OR lower(a.name) LIKE ? OR lower(COALESCE(pr.title, '')) LIKE ?)
         ORDER BY s.id DESC
         LIMIT 30`,
        [userId, userId, q, likeQ, likeQ, likeQ]
      );

      res.json({
        items: rows.map((r) => ({
          id: Number(r.id),
          title: String(r.title),
          artistName: String(r.artist_name),
          coverUrl: r.cover_url || r.release_cover_url || null,
          releaseTitle: r.release_title ? String(r.release_title) : null,
          releaseYear: r.release_year !== null ? Number(r.release_year) : null,
          category: String(r.category || 'Other'),
          durationMs: r.duration_ms !== null ? Number(r.duration_ms) : null,
        })),
      });
      return;
    }

    const rows = await db.all<{
      id: number;
      title: string;
      slug: string;
      artist_name: string;
      cover_url: string | null;
      release_year: number | null;
      category: string;
    }>(
      `SELECT
        r.id,
        r.title,
        r.slug,
        a.name AS artist_name,
        r.cover_url,
        r.release_year,
        r.category
       FROM releases r
       JOIN artists a ON a.id = r.artist_id
       JOIN user_artists ua ON ua.artist_id = r.artist_id AND ua.user_id = ?
       LEFT JOIN release_ratings rr ON rr.release_id = r.id AND rr.user_id = ?
       WHERE rr.rating IS NULL
         AND r.is_alt_or_secondary = 0
         AND NOT EXISTS (
           SELECT 1 FROM user_hidden_releases uhr WHERE uhr.user_id = ? AND uhr.release_id = r.id
         )
         AND (? = '' OR lower(r.title) LIKE ? OR lower(a.name) LIKE ?)
       ORDER BY r.release_year DESC, r.id DESC
       LIMIT 30`,
      [userId, userId, userId, q, likeQ, likeQ]
    );

    res.json({
      items: rows.map((r) => ({
        id: Number(r.id),
        title: String(r.title),
        artistName: String(r.artist_name),
        coverUrl: r.cover_url || null,
        releaseSlug: String(r.slug),
        releaseTitle: String(r.title),
        releaseYear: r.release_year !== null ? Number(r.release_year) : null,
        category: String(r.category || 'Other'),
        durationMs: null,
      })),
    });
  });

  // Update folder metadata
  router.put('/:id', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const folderId = Number(req.params.id);
    if (!Number.isInteger(folderId) || folderId <= 0) {
      res.status(400).json({ error: 'Некоректний ID папки.' });
      return;
    }

    const existing = await db.get<{
      id: number;
      kind: FolderKind;
      template_type: FolderTemplateType | null;
    }>('SELECT id, kind, template_type FROM user_folders WHERE id = ? AND user_id = ?', [
      folderId,
      userId,
    ]);
    if (!existing) {
      res.status(404).json({ error: 'Папку не знайдено.' });
      return;
    }

    const name = String(req.body?.name || '').trim().slice(0, 60);
    if (!name) {
      res.status(400).json({ error: 'Вкажіть назву папки.' });
      return;
    }
    const icon = sanitizeIcon(req.body?.icon);
    const color = sanitizeColor(req.body?.color);
    const rawLimit =
      req.body?.itemLimit !== null && req.body?.itemLimit !== undefined
        ? Number(req.body.itemLimit)
        : null;
    const itemLimit =
      existing.kind === 'template' && rawLimit !== null && VALID_LIMITS.has(rawLimit)
        ? rawLimit
        : null;

    await db.run(
      'UPDATE user_folders SET name = ?, icon = ?, color = ?, item_limit = ? WHERE id = ? AND user_id = ?',
      [name, icon, color, itemLimit, folderId, userId]
    );

    res.json({ ok: true });
  });

  // Delete folder + associated pins
  router.delete('/:id', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const folderId = Number(req.params.id);
    if (!Number.isInteger(folderId) || folderId <= 0) {
      res.status(400).json({ error: 'Некоректний ID папки.' });
      return;
    }

    const del = await db.run('DELETE FROM user_folders WHERE id = ? AND user_id = ?', [
      folderId,
      userId,
    ]);
    if (del.changes === 0) {
      res.status(404).json({ error: 'Папку не знайдено.' });
      return;
    }
    await db.run('DELETE FROM user_pins WHERE user_id = ? AND folder_id = ?', [userId, folderId]);
    res.json({ ok: true });
  });

  // Add item to custom or listen_later folder
  router.post('/:id/items', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const folderId = Number(req.params.id);
    const targetId = Number(req.body?.targetId);

    if (!Number.isInteger(folderId) || folderId <= 0 || !Number.isInteger(targetId) || targetId <= 0) {
      res.status(400).json({ error: 'Некоректні параметри елемента.' });
      return;
    }

    const folder = await db.get<{
      id: number;
      kind: FolderKind;
      template_type: FolderTemplateType | null;
    }>('SELECT id, kind, template_type FROM user_folders WHERE id = ? AND user_id = ?', [
      folderId,
      userId,
    ]);
    if (!folder) {
      res.status(404).json({ error: 'Папку не знайдено.' });
      return;
    }
    if (folder.kind !== 'custom' && folder.template_type !== 'listen_later') {
      res.status(400).json({ error: 'До цієї шаблонної папки не можна додавати елементи вручну.' });
      return;
    }

    await db.run(
      'INSERT OR IGNORE INTO user_folder_items (folder_id, target_id) VALUES (?, ?)',
      [folderId, targetId]
    );
    res.json({ ok: true });
  });

  // Remove item from custom or listen_later folder (and unpin inside it)
  router.delete('/:id/items/:targetId', requireAuth, async (req, res) => {
    const db = await getDbFn();
    const userId = req.user!.id;
    const folderId = Number(req.params.id);
    const targetId = Number(req.params.targetId);

    if (!Number.isInteger(folderId) || folderId <= 0 || !Number.isInteger(targetId) || targetId <= 0) {
      res.status(400).json({ error: 'Некоректні параметри.' });
      return;
    }

    const folder = await db.get<{ id: number }>(
      'SELECT id FROM user_folders WHERE id = ? AND user_id = ?',
      [folderId, userId]
    );
    if (!folder) {
      res.status(404).json({ error: 'Папку не знайдено.' });
      return;
    }

    await db.batch([
      {
        sql: 'DELETE FROM user_folder_items WHERE folder_id = ? AND target_id = ?',
        args: [folderId, targetId],
      },
      {
        sql: 'DELETE FROM user_pins WHERE user_id = ? AND folder_id = ? AND target_id = ?',
        args: [userId, folderId, targetId],
      },
    ]);
    res.json({ ok: true });
  });

  return router;
}
