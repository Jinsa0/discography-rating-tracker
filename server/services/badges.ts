import type { Db } from '../db.ts';

export const MAX_SHOWCASE_BADGES = 8;

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'secret' | 'default';

export type BadgeIconKey =
  | 'track_rater'
  | 'album_collector'
  | 'artist_explorer'
  | 'perfectionist_100'
  | 'album_closer'
  | 'discography_master'
  | 'music_critic'
  | 'duelist'
  | 'curator'
  | 'social_circle'
  | 'commentator'
  | 'bot_linked'
  | 'night_owl'
  | 'early_bird'
  | 'harsh_judge'
  | 'superfan'
  | 'crown'
  | 'flame'
  | 'gem'
  | 'zap'
  | 'refresh'
  | 'clock'
  | 'swords'
  | 'feather'
  | 'trophy';

export interface UnlockedBadge {
  key: string;
  category: 'discography' | 'album' | 'activity' | 'milestone';
  icon: BadgeIconKey;
  tier: BadgeTier;
  titleUk: string;
  titleEn: string;
  reasonUk: string;
  reasonEn: string;
  unlocked?: boolean;
  isSecret?: boolean;
  isDefault?: boolean;
  progressCurrent?: number;
  progressTarget?: number | null;
  nextTier?: 'bronze' | 'silver' | 'gold' | 'diamond' | null;
  rarityPercent?: number;
}

export interface FlairBadgeDTO {
  key: string;
  icon: BadgeIconKey;
  tier: BadgeTier;
  titleUk: string;
  titleEn: string;
}

export interface UserBadgesPayload {
  unlocked: UnlockedBadge[];
  allBadges: UnlockedBadge[];
  showcase: UnlockedBadge[];
  showcaseKeys: string[];
  flairKey: string | null;
  flairBadge: FlairBadgeDTO | null;
  showBadges: boolean;
  maxShowcase: number;
  hasAny: boolean;
}

interface TieredBadgeDef {
  key: string;
  category: UnlockedBadge['category'];
  icon: BadgeIconKey;
  thresholds: [number, number, number, number];
  titleUk: string;
  titleEn: string;
  reasonUk: (count: number, target: number | null, unlocked: boolean) => string;
  reasonEn: (count: number, target: number | null, unlocked: boolean) => string;
}

const TIER_ORDER: ('bronze' | 'silver' | 'gold' | 'diamond')[] = [
  'bronze',
  'silver',
  'gold',
  'diamond',
];

function evaluateTieredBadge(def: TieredBadgeDef, rawCount: number): UnlockedBadge {
  const count = Math.max(0, Math.floor(rawCount));
  let reachedIdx = -1;
  for (let i = 0; i < def.thresholds.length; i++) {
    if (count >= def.thresholds[i]) reachedIdx = i;
  }

  const isUnlocked = reachedIdx >= 0;
  const tier: BadgeTier = isUnlocked ? TIER_ORDER[reachedIdx] : 'bronze';
  const nextIdx = reachedIdx + 1;
  const hasNext = nextIdx < def.thresholds.length;
  const progressTarget = hasNext ? def.thresholds[nextIdx] : null;
  const nextTier = hasNext ? TIER_ORDER[nextIdx] : null;

  return {
    key: def.key,
    category: def.category,
    icon: def.icon,
    tier,
    titleUk: def.titleUk,
    titleEn: def.titleEn,
    reasonUk: def.reasonUk(count, progressTarget, isUnlocked),
    reasonEn: def.reasonEn(count, progressTarget, isUnlocked),
    unlocked: isUnlocked,
    isSecret: false,
    isDefault: false,
    progressCurrent: count,
    progressTarget,
    nextTier,
  };
}

const TIERED_DEFS: Record<string, TieredBadgeDef> = {
  track_rater: {
    key: 'track_rater',
    category: 'milestone',
    icon: 'track_rater',
    thresholds: [25, 100, 300, 1000],
    titleUk: 'Меломан',
    titleEn: 'Track Rater',
    reasonUk: (c, t, u) =>
      u
        ? `Оцінено треків: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Оцініть ${t} треків (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Rated tracks: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Rate ${t} tracks (currently ${c})`,
  },
  album_collector: {
    key: 'album_collector',
    category: 'album',
    icon: 'album_collector',
    thresholds: [5, 20, 50, 150],
    titleUk: 'Колекціонер релізів',
    titleEn: 'Album Collector',
    reasonUk: (c, t, u) =>
      u
        ? `Оцінено релізів: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Оцініть ${t} релізів (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Rated releases: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Rate ${t} releases (currently ${c})`,
  },
  artist_explorer: {
    key: 'artist_explorer',
    category: 'discography',
    icon: 'artist_explorer',
    thresholds: [3, 10, 25, 50],
    titleUk: 'Архіваріус',
    titleEn: 'Artist Explorer',
    reasonUk: (c, t, u) =>
      u
        ? `Оцінено виконавців: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Оцініть хоча б 1 трек або реліз у ${t} виконавців (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Artists explored: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Rate at least 1 track or release from ${t} artists (currently ${c})`,
  },
  perfectionist_100: {
    key: 'perfectionist_100',
    category: 'milestone',
    icon: 'perfectionist_100',
    thresholds: [5, 20, 50, 150],
    titleUk: 'Стобальник',
    titleEn: 'Perfectionist 100',
    reasonUk: (c, t, u) =>
      u
        ? `Треків із оцінкою 100: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Поставте 100 балів ${t} трекам (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `100-rated tracks: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Give 100/100 to ${t} tracks (currently ${c})`,
  },
  album_closer: {
    key: 'album_closer',
    category: 'album',
    icon: 'album_closer',
    thresholds: [1, 5, 15, 40],
    titleUk: 'Закритий альбом',
    titleEn: 'Album Closer',
    reasonUk: (c, t, u) =>
      u
        ? `Повністю закритих альбомів: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Оцініть усі треки й сам альбом (${c} / ${t})`,
    reasonEn: (c, t, u) =>
      u
        ? `Completed albums: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Rate all tracks and the album itself (${c} / ${t})`,
  },
  music_critic: {
    key: 'music_critic',
    category: 'activity',
    icon: 'music_critic',
    thresholds: [5, 20, 50, 150],
    titleUk: 'Критик',
    titleEn: 'Music Critic',
    reasonUk: (c, t, u) =>
      u
        ? `Написано нотаток: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Додайте ${t} нотаток до треків, релізів або артистів (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Notes written: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Write ${t} notes on tracks, releases, or artists (currently ${c})`,
  },
  duelist: {
    key: 'duelist',
    category: 'activity',
    icon: 'duelist',
    thresholds: [10, 30, 100, 300],
    titleUk: 'Дуелянт',
    titleEn: 'Duelist',
    reasonUk: (c, t, u) =>
      u
        ? `Оцінок через дуелі треків: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Застосуйте результати дуелей для ${t} треків (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Duel ratings applied: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Apply Track Duel results to ${t} tracks (currently ${c})`,
  },
  curator: {
    key: 'curator',
    category: 'activity',
    icon: 'curator',
    thresholds: [5, 20, 50, 150],
    titleUk: 'Тегер / Куратор',
    titleEn: 'Curator',
    reasonUk: (c, t, u) =>
      u
        ? `Тегів і папок створено: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Додайте ${t} мікро-тегів або папок (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Tags & folders curated: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Curate ${t} tags or folders (currently ${c})`,
  },
  social_circle: {
    key: 'social_circle',
    category: 'activity',
    icon: 'social_circle',
    thresholds: [1, 5, 15, 30],
    titleUk: 'Коло друзів',
    titleEn: 'Social Circle',
    reasonUk: (c, t, u) =>
      u
        ? `Взаємних друзів: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Знайдіть ${t} взаємного друга (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Mutual friends: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Connect with ${t} mutual friends (currently ${c})`,
  },
  commentator: {
    key: 'commentator',
    category: 'activity',
    icon: 'commentator',
    thresholds: [3, 15, 40, 100],
    titleUk: 'Дискусійний клуб',
    titleEn: 'Commentator',
    reasonUk: (c, t, u) =>
      u
        ? `Залишено коментарів: ${c}${t ? ` (наступний рівень: ${t})` : ' — максимум'}`
        : `Залиште ${t} коментарів до оцінок (зараз ${c})`,
    reasonEn: (c, t, u) =>
      u
        ? `Comments posted: ${c}${t ? ` (next tier: ${t})` : ' — maxed'}`
        : `Post ${t} comments on ratings (currently ${c})`,
  },
};

function parseHourFromIso(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const match = String(iso).match(/(?:T|\s)(\d{2}):\d{2}/);
  if (match) {
    const h = Number(match[1]);
    if (Number.isInteger(h) && h >= 0 && h <= 23) return h;
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.getUTCHours();
}

interface BadgeStats {
  ratedSongs: number;
  ratedReleases: number;
  artistsExplored: number;
  perfectionist100: number;
  completedAlbums: number;
  completedDiscographies: { name: string; albums: number; tracks: number }[];
  notesCount: number;
  duelCount: number;
  curatorCount: number;
  friendsCount: number;
  commentsCount: number;
  telegramLinked: boolean;
  nightRatingsCount: number;
  earlyRatingsCount: number;
  harshRatingsCount: number;
  maxArtistTracks: { name: string; count: number } | null;
}

async function gatherUserBadgeStats(db: Db, userId: number): Promise<BadgeStats> {
  const [
    songCountsRow,
    releaseCountsRow,
    artistsRow,
    albumRows,
    studioRows,
    notesRow,
    artistNotesRow,
    duelRow,
    tagsRow,
    foldersRow,
    friendsRow,
    commentsRow,
    userTgRow,
    songTimesRows,
    relTimesRows,
    harshRow,
    superfanRow,
  ] = await Promise.all([
    db.get<{ cnt: number; cnt100: number }>(
      `SELECT
        COUNT(*) AS cnt,
        COUNT(CASE WHEN rating = 100 THEN 1 END) AS cnt100
       FROM song_ratings
       WHERE user_id = ? AND rating IS NOT NULL`,
      [userId]
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM release_ratings WHERE user_id = ? AND rating IS NOT NULL`,
      [userId]
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(DISTINCT artist_id) AS cnt FROM (
         SELECT s.artist_id FROM song_ratings sr
         JOIN songs s ON s.id = sr.song_id
         WHERE sr.user_id = ? AND sr.rating IS NOT NULL
         UNION
         SELECT r.artist_id FROM release_ratings rr
         JOIN releases r ON r.id = rr.release_id
         WHERE rr.user_id = ? AND rr.rating IS NOT NULL
       )`,
      [userId, userId]
    ),
    db.all<{
      total_tracks: number;
      rated_tracks: number;
      release_rating: number | null;
    }>(
      `SELECT
        COUNT(DISTINCT rs.song_id) AS total_tracks,
        COUNT(DISTINCT CASE WHEN sr.rating IS NOT NULL THEN rs.song_id END) AS rated_tracks,
        rr.rating AS release_rating
      FROM releases r
      JOIN user_artists ua ON ua.artist_id = r.artist_id AND ua.user_id = ?
      LEFT JOIN release_songs rs ON rs.release_id = r.id
      LEFT JOIN song_ratings sr ON sr.song_id = rs.song_id AND sr.user_id = ? AND sr.rating IS NOT NULL
      LEFT JOIN release_ratings rr ON rr.release_id = r.id AND rr.user_id = ?
      WHERE NOT EXISTS (
        SELECT 1 FROM user_hidden_releases uhr WHERE uhr.user_id = ? AND uhr.release_id = r.id
      )
      GROUP BY r.id`,
      [userId, userId, userId, userId]
    ),
    db.all<{
      artist_id: number;
      artist_name: string;
      total_tracks: number;
      rated_tracks: number;
      release_rating: number | null;
    }>(
      `SELECT
        a.id AS artist_id,
        a.name AS artist_name,
        COUNT(DISTINCT rs.song_id) AS total_tracks,
        COUNT(DISTINCT CASE WHEN sr.rating IS NOT NULL THEN rs.song_id END) AS rated_tracks,
        rr.rating AS release_rating
      FROM releases r
      JOIN artists a ON a.id = r.artist_id
      JOIN user_artists ua ON ua.artist_id = r.artist_id AND ua.user_id = ?
      LEFT JOIN release_songs rs ON rs.release_id = r.id
      LEFT JOIN song_ratings sr ON sr.song_id = rs.song_id AND sr.user_id = ? AND sr.rating IS NOT NULL
      LEFT JOIN release_ratings rr ON rr.release_id = r.id AND rr.user_id = ?
      WHERE r.category = 'Studio Albums'
        AND r.is_alt_or_secondary = 0
        AND NOT EXISTS (
          SELECT 1 FROM user_hidden_releases uhr WHERE uhr.user_id = ? AND uhr.release_id = r.id
        )
      GROUP BY r.id`,
      [userId, userId, userId, userId]
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM notes WHERE user_id = ? AND COALESCE(content_enc, '') != ''`,
      [userId]
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM artist_notes WHERE user_id = ? AND COALESCE(note_enc, '') != ''`,
      [userId]
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM rating_history WHERE user_id = ? AND note = 'Track Duel'`,
      [userId]
    ),
    db.get<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM rating_tags WHERE user_id = ?`, [userId]),
    db.get<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM user_folders WHERE user_id = ?`, [userId]),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt
       FROM user_follows f1
       JOIN user_follows f2 ON f2.follower_id = f1.following_id AND f2.following_id = f1.follower_id
       WHERE f1.follower_id = ?`,
      [userId]
    ),
    db.get<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM rating_comments WHERE author_id = ?`, [
      userId,
    ]),
    db.get<{ telegram_chat_id: string | null }>(
      `SELECT telegram_chat_id FROM users WHERE id = ?`,
      [userId]
    ),
    db.all<{ rated_at: string | null }>(
      `SELECT rated_at FROM song_ratings WHERE user_id = ? AND rating IS NOT NULL AND rated_at IS NOT NULL`,
      [userId]
    ),
    db.all<{ rated_at: string | null }>(
      `SELECT rated_at FROM release_ratings WHERE user_id = ? AND rating IS NOT NULL AND rated_at IS NOT NULL`,
      [userId]
    ),
    db.get<{ cnt: number }>(
      `SELECT
        (SELECT COUNT(*) FROM song_ratings WHERE user_id = ? AND rating IS NOT NULL AND rating <= 30) +
        (SELECT COUNT(*) FROM release_ratings WHERE user_id = ? AND rating IS NOT NULL AND rating <= 30) AS cnt`,
      [userId, userId]
    ),
    db.get<{ artist_name: string; cnt: number }>(
      `SELECT a.name AS artist_name, COUNT(*) AS cnt
       FROM song_ratings sr
       JOIN songs s ON s.id = sr.song_id
       JOIN artists a ON a.id = s.artist_id
       WHERE sr.user_id = ? AND sr.rating IS NOT NULL
       GROUP BY s.artist_id
       ORDER BY cnt DESC
       LIMIT 1`,
      [userId]
    ),
  ]);

  let completedAlbums = 0;
  for (const r of albumRows) {
    const total = Number(r.total_tracks || 0);
    const rated = Number(r.rated_tracks || 0);
    if (total > 0 && rated >= total && r.release_rating !== null) {
      completedAlbums++;
    }
  }

  const byStudioArtist = new Map<
    number,
    { name: string; albums: { total: number; rated: number; relRating: number | null }[] }
  >();
  for (const r of studioRows) {
    const entry = byStudioArtist.get(r.artist_id) || { name: r.artist_name, albums: [] };
    entry.albums.push({
      total: Number(r.total_tracks || 0),
      rated: Number(r.rated_tracks || 0),
      relRating: r.release_rating !== null ? Number(r.release_rating) : null,
    });
    byStudioArtist.set(r.artist_id, entry);
  }
  const completedDiscographies: { name: string; albums: number; tracks: number }[] = [];
  for (const [, info] of byStudioArtist) {
    const totalStudioTracks = info.albums.reduce((s, a) => s + a.total, 0);
    if (info.albums.length < 2 || totalStudioTracks < 15) continue;
    const allDone = info.albums.every((a) => a.total > 0 && a.rated >= a.total && a.relRating !== null);
    if (allDone) {
      completedDiscographies.push({
        name: info.name,
        albums: info.albums.length,
        tracks: totalStudioTracks,
      });
    }
  }

  let nightRatingsCount = 0;
  let earlyRatingsCount = 0;
  for (const row of [...songTimesRows, ...relTimesRows]) {
    const hour = parseHourFromIso(row.rated_at);
    if (hour === null) continue;
    if (hour >= 0 && hour <= 4) nightRatingsCount++;
    else if (hour >= 5 && hour <= 8) earlyRatingsCount++;
  }

  return {
    ratedSongs: Number(songCountsRow?.cnt || 0),
    ratedReleases: Number(releaseCountsRow?.cnt || 0),
    artistsExplored: Number(artistsRow?.cnt || 0),
    perfectionist100: Number(songCountsRow?.cnt100 || 0),
    completedAlbums,
    completedDiscographies,
    notesCount: Number(notesRow?.cnt || 0) + Number(artistNotesRow?.cnt || 0),
    duelCount: Number(duelRow?.cnt || 0),
    curatorCount: Number(tagsRow?.cnt || 0) + Number(foldersRow?.cnt || 0),
    friendsCount: Number(friendsRow?.cnt || 0),
    commentsCount: Number(commentsRow?.cnt || 0),
    telegramLinked: Boolean(userTgRow?.telegram_chat_id),
    nightRatingsCount,
    earlyRatingsCount,
    harshRatingsCount: Number(harshRow?.cnt || 0),
    maxArtistTracks: superfanRow
      ? { name: String(superfanRow.artist_name), count: Number(superfanRow.cnt || 0) }
      : null,
  };
}

function buildBadgesFromStats(stats: BadgeStats): {
  unlocked: UnlockedBadge[];
  allBadges: UnlockedBadge[];
} {
  const regularBadges: UnlockedBadge[] = [
    evaluateTieredBadge(TIERED_DEFS.track_rater, stats.ratedSongs),
    evaluateTieredBadge(TIERED_DEFS.album_collector, stats.ratedReleases),
    evaluateTieredBadge(TIERED_DEFS.artist_explorer, stats.artistsExplored),
    evaluateTieredBadge(TIERED_DEFS.perfectionist_100, stats.perfectionist100),
    evaluateTieredBadge(TIERED_DEFS.album_closer, stats.completedAlbums),
    evaluateTieredBadge(TIERED_DEFS.music_critic, stats.notesCount),
    evaluateTieredBadge(TIERED_DEFS.duelist, stats.duelCount),
    evaluateTieredBadge(TIERED_DEFS.curator, stats.curatorCount),
    evaluateTieredBadge(TIERED_DEFS.social_circle, stats.friendsCount),
    evaluateTieredBadge(TIERED_DEFS.commentator, stats.commentsCount),
  ];

  // 12. Telegram-компаньйон (Bot Linked) — default badge
  const botLinkedBadge: UnlockedBadge = {
    key: 'bot_linked',
    category: 'activity',
    icon: 'bot_linked',
    tier: 'default',
    titleUk: 'Telegram-компаньйон',
    titleEn: 'Bot Linked',
    reasonUk: stats.telegramLinked
      ? 'Telegram-бот прив’язано до акаунта'
      : 'Прив’яжіть Telegram-бота в Налаштуваннях',
    reasonEn: stats.telegramLinked
      ? 'Telegram companion bot linked to your account'
      : 'Link the Telegram bot in Settings',
    unlocked: stats.telegramLinked,
    isSecret: false,
    isDefault: true,
    progressCurrent: stats.telegramLinked ? 1 : 0,
    progressTarget: stats.telegramLinked ? null : 1,
    nextTier: null,
  };

  // Secret badges (only included when unlocked)
  const secretUnlocked: UnlockedBadge[] = [];

  if (stats.completedDiscographies.length > 0) {
    const first = stats.completedDiscographies[0];
    secretUnlocked.push({
      key: 'discography_master',
      category: 'discography',
      icon: 'discography_master',
      tier: 'secret',
      titleUk: 'Володар дискографії',
      titleEn: 'Discography Master',
      reasonUk:
        stats.completedDiscographies.length > 1
          ? `Закрито всі студійні альбоми ${stats.completedDiscographies.length} виконавців (перший: ${first.name})`
          : `Повністю закрито студійну дискографію ${first.name} (${first.albums} альб., ${first.tracks} треків)`,
      reasonEn:
        stats.completedDiscographies.length > 1
          ? `Completed full studio discographies of ${stats.completedDiscographies.length} artists`
          : `Completed full studio discography of ${first.name} (${first.albums} albums, ${first.tracks} tracks)`,
      unlocked: true,
      isSecret: true,
      isDefault: false,
      progressCurrent: stats.completedDiscographies.length,
      progressTarget: null,
      nextTier: null,
    });
  }

  if (stats.nightRatingsCount >= 5) {
    secretUnlocked.push({
      key: 'night_owl',
      category: 'activity',
      icon: 'night_owl',
      tier: 'secret',
      titleUk: 'Нічна сова',
      titleEn: 'Night Owl',
      reasonUk: `Зроблено ${stats.nightRatingsCount} оцінок уночі (00:00–04:59)`,
      reasonEn: `Rated ${stats.nightRatingsCount} tracks or albums late at night (00:00–04:59)`,
      unlocked: true,
      isSecret: true,
      isDefault: false,
      progressCurrent: stats.nightRatingsCount,
      progressTarget: null,
      nextTier: null,
    });
  }

  if (stats.earlyRatingsCount >= 5) {
    secretUnlocked.push({
      key: 'early_bird',
      category: 'activity',
      icon: 'early_bird',
      tier: 'secret',
      titleUk: 'Ранній птах',
      titleEn: 'Early Bird',
      reasonUk: `Зроблено ${stats.earlyRatingsCount} ранкових оцінок (05:00–08:59)`,
      reasonEn: `Rated ${stats.earlyRatingsCount} tracks or albums in the early morning (05:00–08:59)`,
      unlocked: true,
      isSecret: true,
      isDefault: false,
      progressCurrent: stats.earlyRatingsCount,
      progressTarget: null,
      nextTier: null,
    });
  }

  if (stats.harshRatingsCount >= 10) {
    secretUnlocked.push({
      key: 'harsh_judge',
      category: 'activity',
      icon: 'harsh_judge',
      tier: 'secret',
      titleUk: 'Суворий суддя',
      titleEn: 'Harsh Judge',
      reasonUk: `Поставлено ${stats.harshRatingsCount} низьких оцінок (≤30 балів)`,
      reasonEn: `Gave ${stats.harshRatingsCount} harsh ratings (≤30 points)`,
      unlocked: true,
      isSecret: true,
      isDefault: false,
      progressCurrent: stats.harshRatingsCount,
      progressTarget: null,
      nextTier: null,
    });
  }

  if (stats.maxArtistTracks && stats.maxArtistTracks.count >= 50) {
    secretUnlocked.push({
      key: 'superfan',
      category: 'milestone',
      icon: 'superfan',
      tier: 'secret',
      titleUk: 'Суперфанат',
      titleEn: 'Superfan',
      reasonUk: `Оцінено ${stats.maxArtistTracks.count} треків ${stats.maxArtistTracks.name}`,
      reasonEn: `Rated ${stats.maxArtistTracks.count} tracks by ${stats.maxArtistTracks.name}`,
      unlocked: true,
      isSecret: true,
      isDefault: false,
      progressCurrent: stats.maxArtistTracks.count,
      progressTarget: null,
      nextTier: null,
    });
  }

  const allNonSecret = [...regularBadges, botLinkedBadge];
  const unlocked = [
    ...secretUnlocked,
    ...allNonSecret.filter((b) => b.unlocked),
  ];
  const allBadges = [...secretUnlocked, ...allNonSecret];

  return { unlocked, allBadges };
}

// 5-minute cached badge rarity across platform users
let rarityCache: { expiresAt: number; map: Map<string, number> } | null = null;

export async function getBadgeRarityMap(db: Db): Promise<Map<string, number>> {
  const now = Date.now();
  if (rarityCache && rarityCache.expiresAt > now) {
    return rarityCache.map;
  }

  const totalUsersRow = await db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM users');
  const totalUsers = Math.max(1, Number(totalUsersRow?.cnt || 1));

  const counts = new Map<string, number>();

  const [
    trackRaterRow,
    albumCollectorRow,
    artistExplorerRow,
    perfectionistRow,
    musicCriticRow,
    duelistRow,
    curatorRow,
    socialCircleRow,
    commentatorRow,
    botLinkedRow,
    harshJudgeRow,
    superfanRow,
    albumCloserRows,
    studioMasterRows,
    timeRows,
  ] = await Promise.all([
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id FROM song_ratings WHERE rating IS NOT NULL GROUP BY user_id HAVING COUNT(*) >= 25
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id FROM release_ratings WHERE rating IS NOT NULL GROUP BY user_id HAVING COUNT(*) >= 5
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id, COUNT(DISTINCT artist_id) AS a_cnt FROM (
           SELECT sr.user_id, s.artist_id FROM song_ratings sr JOIN songs s ON s.id = sr.song_id WHERE sr.rating IS NOT NULL
           UNION
           SELECT rr.user_id, r.artist_id FROM release_ratings rr JOIN releases r ON r.id = rr.release_id WHERE rr.rating IS NOT NULL
         ) GROUP BY user_id HAVING a_cnt >= 3
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id FROM song_ratings WHERE rating = 100 GROUP BY user_id HAVING COUNT(*) >= 5
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id, SUM(c) AS total_c FROM (
           SELECT user_id, COUNT(*) AS c FROM notes WHERE COALESCE(content_enc, '') != '' GROUP BY user_id
           UNION ALL
           SELECT user_id, COUNT(*) AS c FROM artist_notes WHERE COALESCE(note_enc, '') != '' GROUP BY user_id
         ) GROUP BY user_id HAVING total_c >= 5
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id FROM rating_history WHERE note = 'Track Duel' GROUP BY user_id HAVING COUNT(*) >= 10
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id, SUM(c) AS total_c FROM (
           SELECT user_id, COUNT(*) AS c FROM rating_tags GROUP BY user_id
           UNION ALL
           SELECT user_id, COUNT(*) AS c FROM user_folders GROUP BY user_id
         ) GROUP BY user_id HAVING total_c >= 5
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(DISTINCT f1.follower_id) AS cnt
       FROM user_follows f1
       JOIN user_follows f2 ON f2.follower_id = f1.following_id AND f2.following_id = f1.follower_id`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT author_id FROM rating_comments GROUP BY author_id HAVING COUNT(*) >= 3
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM users WHERE telegram_chat_id IS NOT NULL`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM (
         SELECT user_id, SUM(c) AS total_c FROM (
           SELECT user_id, COUNT(*) AS c FROM song_ratings WHERE rating IS NOT NULL AND rating <= 30 GROUP BY user_id
           UNION ALL
           SELECT user_id, COUNT(*) AS c FROM release_ratings WHERE rating IS NOT NULL AND rating <= 30 GROUP BY user_id
         ) GROUP BY user_id HAVING total_c >= 10
       )`
    ),
    db.get<{ cnt: number }>(
      `SELECT COUNT(DISTINCT user_id) AS cnt FROM (
         SELECT sr.user_id, s.artist_id
         FROM song_ratings sr
         JOIN songs s ON s.id = sr.song_id
         WHERE sr.rating IS NOT NULL
         GROUP BY sr.user_id, s.artist_id
         HAVING COUNT(*) >= 50
       )`
    ),
    db.all<{ user_id: number }>(
      `SELECT DISTINCT ua.user_id
       FROM releases r
       JOIN user_artists ua ON ua.artist_id = r.artist_id
       LEFT JOIN release_songs rs ON rs.release_id = r.id
       LEFT JOIN song_ratings sr ON sr.song_id = rs.song_id AND sr.user_id = ua.user_id AND sr.rating IS NOT NULL
       LEFT JOIN release_ratings rr ON rr.release_id = r.id AND rr.user_id = ua.user_id
       WHERE NOT EXISTS (
         SELECT 1 FROM user_hidden_releases uhr WHERE uhr.user_id = ua.user_id AND uhr.release_id = r.id
       )
       GROUP BY ua.user_id, r.id
       HAVING COUNT(DISTINCT rs.song_id) > 0
         AND COUNT(DISTINCT CASE WHEN sr.rating IS NOT NULL THEN rs.song_id END) >= COUNT(DISTINCT rs.song_id)
         AND rr.rating IS NOT NULL`
    ),
    db.all<{
      user_id: number;
      artist_id: number;
      total_tracks: number;
      rated_tracks: number;
      release_rating: number | null;
    }>(
      `SELECT
        ua.user_id,
        r.artist_id,
        COUNT(DISTINCT rs.song_id) AS total_tracks,
        COUNT(DISTINCT CASE WHEN sr.rating IS NOT NULL THEN rs.song_id END) AS rated_tracks,
        rr.rating AS release_rating
       FROM releases r
       JOIN user_artists ua ON ua.artist_id = r.artist_id
       LEFT JOIN release_songs rs ON rs.release_id = r.id
       LEFT JOIN song_ratings sr ON sr.song_id = rs.song_id AND sr.user_id = ua.user_id AND sr.rating IS NOT NULL
       LEFT JOIN release_ratings rr ON rr.release_id = r.id AND rr.user_id = ua.user_id
       WHERE r.category = 'Studio Albums' AND r.is_alt_or_secondary = 0
         AND NOT EXISTS (
           SELECT 1 FROM user_hidden_releases uhr WHERE uhr.user_id = ua.user_id AND uhr.release_id = r.id
         )
       GROUP BY ua.user_id, r.id`
    ),
    db.all<{ user_id: number; rated_at: string }>(
      `SELECT user_id, rated_at FROM song_ratings WHERE rating IS NOT NULL AND rated_at IS NOT NULL
       UNION ALL
       SELECT user_id, rated_at FROM release_ratings WHERE rating IS NOT NULL AND rated_at IS NOT NULL`
    ),
  ]);

  counts.set('track_rater', Number(trackRaterRow?.cnt || 0));
  counts.set('album_collector', Number(albumCollectorRow?.cnt || 0));
  counts.set('artist_explorer', Number(artistExplorerRow?.cnt || 0));
  counts.set('perfectionist_100', Number(perfectionistRow?.cnt || 0));
  counts.set('album_closer', albumCloserRows.length);
  counts.set('music_critic', Number(musicCriticRow?.cnt || 0));
  counts.set('duelist', Number(duelistRow?.cnt || 0));
  counts.set('curator', Number(curatorRow?.cnt || 0));
  counts.set('social_circle', Number(socialCircleRow?.cnt || 0));
  counts.set('commentator', Number(commentatorRow?.cnt || 0));
  counts.set('bot_linked', Number(botLinkedRow?.cnt || 0));
  counts.set('harsh_judge', Number(harshJudgeRow?.cnt || 0));
  counts.set('superfan', Number(superfanRow?.cnt || 0));

  const studioByUserArtist = new Map<
    string,
    { userId: number; albums: { total: number; rated: number; relRating: number | null }[] }
  >();
  for (const r of studioMasterRows) {
    const k = `${r.user_id}:${r.artist_id}`;
    const entry = studioByUserArtist.get(k) || { userId: Number(r.user_id), albums: [] };
    entry.albums.push({
      total: Number(r.total_tracks || 0),
      rated: Number(r.rated_tracks || 0),
      relRating: r.release_rating !== null ? Number(r.release_rating) : null,
    });
    studioByUserArtist.set(k, entry);
  }
  const discographyMasters = new Set<number>();
  for (const [, info] of studioByUserArtist) {
    const totalTracks = info.albums.reduce((s, a) => s + a.total, 0);
    if (info.albums.length < 2 || totalTracks < 15) continue;
    if (info.albums.every((a) => a.total > 0 && a.rated >= a.total && a.relRating !== null)) {
      discographyMasters.add(info.userId);
    }
  }
  counts.set('discography_master', discographyMasters.size);

  const nightCounts = new Map<number, number>();
  const earlyCounts = new Map<number, number>();
  for (const row of timeRows) {
    const h = parseHourFromIso(row.rated_at);
    if (h === null) continue;
    const uid = Number(row.user_id);
    if (h >= 0 && h <= 4) nightCounts.set(uid, (nightCounts.get(uid) || 0) + 1);
    else if (h >= 5 && h <= 8) earlyCounts.set(uid, (earlyCounts.get(uid) || 0) + 1);
  }
  counts.set(
    'night_owl',
    Array.from(nightCounts.values()).filter((v) => v >= 5).length
  );
  counts.set(
    'early_bird',
    Array.from(earlyCounts.values()).filter((v) => v >= 5).length
  );

  const pctMap = new Map<string, number>();
  for (const [k, cnt] of counts) {
    pctMap.set(k, Math.min(100, Math.round((cnt / totalUsers) * 1000) / 10));
  }

  rarityCache = { expiresAt: now + 5 * 60 * 1000, map: pctMap };
  return pctMap;
}

export async function computeUnlockedBadges(db: Db, userId: number): Promise<UnlockedBadge[]> {
  const stats = await gatherUserBadgeStats(db, userId);
  return buildBadgesFromStats(stats).unlocked;
}

export async function checkAndNotifyNewBadges(
  db: Db,
  userId: number,
  onNewBadge: (badge: UnlockedBadge) => Promise<void> | void
): Promise<void> {
  try {
    const userRow = await db.get<{
      telegram_chat_id: string | null;
      telegram_notifications_enabled: number | null;
    }>(
      `SELECT telegram_chat_id, telegram_notifications_enabled FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );
    if (!userRow?.telegram_chat_id || Number(userRow.telegram_notifications_enabled ?? 1) !== 1) {
      return;
    }

    const knownRows = await db.all<{ badge_key: string }>(
      `SELECT badge_key FROM user_known_badges WHERE user_id = ?`,
      [userId]
    );
    const knownSet = new Set(knownRows.map((r) => r.badge_key));
    const current = await computeUnlockedBadges(db, userId);

    const knownToken = (b: UnlockedBadge) => `${b.key}:${b.tier}`;

    if (knownSet.size === 0) {
      const stmts = [
        {
          sql: `INSERT OR IGNORE INTO user_known_badges (user_id, badge_key) VALUES (?, '__seeded__')`,
          args: [userId],
        },
        ...current.map((b) => ({
          sql: `INSERT OR IGNORE INTO user_known_badges (user_id, badge_key) VALUES (?, ?)`,
          args: [userId, knownToken(b)],
        })),
      ];
      await db.batch(stmts);
      return;
    }

    const newlyUnlocked = current.filter(
      (b) => !knownSet.has(knownToken(b)) && !knownSet.has(b.key)
    );
    if (newlyUnlocked.length === 0) return;

    await db.batch(
      newlyUnlocked.map((b) => ({
        sql: `INSERT OR IGNORE INTO user_known_badges (user_id, badge_key) VALUES (?, ?)`,
        args: [userId, knownToken(b)],
      }))
    );

    for (const badge of newlyUnlocked) {
      await onNewBadge(badge);
    }
  } catch {
    // Non-critical notification check
  }
}

export async function resolveUserFlairMap(
  db: Db,
  userIds: number[]
): Promise<Map<number, FlairBadgeDTO>> {
  const uniqueIds = Array.from(new Set(userIds.filter((id) => Number.isInteger(id) && id > 0)));
  const out = new Map<number, FlairBadgeDTO>();
  if (uniqueIds.length === 0) return out;

  const rows = await db.all<{ id: number; flair_badge_key: string | null }>(
    `SELECT id, flair_badge_key
     FROM users
     WHERE id IN (${uniqueIds.map(() => '?').join(',')})
       AND flair_badge_key IS NOT NULL
       AND flair_badge_key != ''`,
    uniqueIds
  );

  await Promise.all(
    rows.map(async (r) => {
      const uid = Number(r.id);
      const key = String(r.flair_badge_key || '');
      if (!key) return;
      const unlocked = await computeUnlockedBadges(db, uid);
      const match = unlocked.find((b) => b.key === key);
      if (match) {
        out.set(uid, {
          key: match.key,
          icon: match.icon,
          tier: match.tier,
          titleUk: match.titleUk,
          titleEn: match.titleEn,
        });
      }
    })
  );

  return out;
}

export async function getUserBadgesPayload(db: Db, userId: number): Promise<UserBadgesPayload> {
  const [stats, userRow, showcaseRows, rarityMap] = await Promise.all([
    gatherUserBadgeStats(db, userId),
    db.get<{ show_badges: number | null; flair_badge_key: string | null }>(
      'SELECT show_badges, flair_badge_key FROM users WHERE id = ?',
      [userId]
    ),
    db.all<{ badge_key: string; sort_order: number }>(
      'SELECT badge_key, sort_order FROM user_badge_showcase WHERE user_id = ? ORDER BY sort_order ASC',
      [userId]
    ),
    getBadgeRarityMap(db),
  ]);

  const { unlocked: rawUnlocked, allBadges: rawAllBadges } = buildBadgesFromStats(stats);
  const attachRarity = (b: UnlockedBadge): UnlockedBadge => ({
    ...b,
    rarityPercent: rarityMap.get(b.key) ?? 0,
  });

  const unlocked = rawUnlocked.map(attachRarity);
  const allBadges = rawAllBadges.map(attachRarity);

  const showBadges =
    userRow?.show_badges === null || userRow?.show_badges === undefined
      ? true
      : Number(userRow.show_badges) === 1;

  const unlockedMap = new Map(unlocked.map((b) => [b.key, b]));
  const rawFlairKey = userRow?.flair_badge_key ? String(userRow.flair_badge_key) : null;
  const matchedFlair = rawFlairKey ? unlockedMap.get(rawFlairKey) || null : null;

  const flairBadge: FlairBadgeDTO | null = matchedFlair
    ? {
        key: matchedFlair.key,
        icon: matchedFlair.icon,
        tier: matchedFlair.tier,
        titleUk: matchedFlair.titleUk,
        titleEn: matchedFlair.titleEn,
      }
    : null;

  if (unlocked.length === 0) {
    return {
      unlocked: [],
      allBadges,
      showcase: [],
      showcaseKeys: [],
      flairKey: null,
      flairBadge: null,
      showBadges,
      maxShowcase: MAX_SHOWCASE_BADGES,
      hasAny: false,
    };
  }

  const validSaved = showcaseRows
    .map((r) => unlockedMap.get(r.badge_key))
    .filter((b): b is UnlockedBadge => Boolean(b))
    .slice(0, MAX_SHOWCASE_BADGES);

  const showcase =
    validSaved.length > 0 ? validSaved : unlocked.slice(0, MAX_SHOWCASE_BADGES);

  return {
    unlocked,
    allBadges,
    showcase,
    showcaseKeys: showcase.map((b) => b.key),
    flairKey: flairBadge ? flairBadge.key : null,
    flairBadge,
    showBadges,
    maxShowcase: MAX_SHOWCASE_BADGES,
    hasAny: true,
  };
}
