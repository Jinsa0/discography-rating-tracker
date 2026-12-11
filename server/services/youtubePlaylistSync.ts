import type { Db } from '../db.ts';
import { getValidYouTubeUserToken } from '../routes/player.ts';
import type { PlaylistSyncProgress, PlaylistSyncResult } from './spotifyPlaylistSync.ts';

interface YouTubePlaylistItem {
  id: string;
  snippet?: {
    title?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface YouTubePlaylistTrackRow {
  snippet?: {
    title?: string;
    videoOwnerChannelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
    resourceId?: {
      videoId?: string;
    };
  };
  contentDetails?: {
    videoId?: string;
  };
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'yt-playlist'
  );
}

function normalizeName(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\u0400-\u04ff]+/g, ' ')
    .trim();
}

function cleanYouTubeChannelName(raw: string): string {
  return raw
    .replace(/\s*-\s*topic$/i, '')
    .replace(/\s*vevo$/i, '')
    .replace(/\s*official$/i, '')
    .trim();
}

function cleanYouTubeTitle(raw: string): string {
  return raw
    .replace(/\s*[\(\[]\s*(?:official\s+)?(?:music\s+)?(?:video|audio|lyric\s*video|lyrics|visualizer|hd|4k|mv)\s*[\)\]]/gi, '')
    .replace(/\s*[\(\[]\s*(?:feat\.?|ft\.?|featuring)\b[^\)\]]*[\)\]]/gi, '')
    .replace(/\s*[\(\[]\s*(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?\s*[\)\]]/gi, '')
    .trim();
}

function parseYouTubeArtistAndTitle(
  rawTitle: string,
  channelTitle: string
): { artistName: string; trackTitle: string } {
  const cleanedTitle = cleanYouTubeTitle(rawTitle);
  const cleanedChannel = cleanYouTubeChannelName(channelTitle);

  const sepMatch = cleanedTitle.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (sepMatch) {
    const left = sepMatch[1].trim();
    const right = sepMatch[2].trim();
    if (left.length >= 1 && right.length >= 1) {
      return { artistName: left, trackTitle: right };
    }
  }
  return {
    artistName: cleanedChannel || 'YouTube Music',
    trackTitle: cleanedTitle || rawTitle.trim(),
  };
}

async function fetchYouTubeJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 401 || res.status === 403) {
    let detail = '';
    try {
      const body = await res.text();
      if (body) detail = ` (${body.slice(0, 180)})`;
    } catch {
      // ignore
    }
    throw Object.assign(
      new Error(`YouTube API access denied [${res.status}]${detail}. Please reconnect YouTube Music.`),
      { statusCode: res.status }
    );
  }
  if (!res.ok) {
    throw new Error(`YouTube API error (${res.status}) while fetching playlists`);
  }
  return (await res.json()) as T;
}

export async function ensurePersonalYouTubeArtist(
  db: Db,
  userId: number
): Promise<{
  artistId: number;
  artistSlug: string;
  artistName: string;
  accessToken: string;
}> {
  const tokenInfo = await getValidYouTubeUserToken(db, userId);

  const displayName = (tokenInfo.channelTitle || 'My YouTube Music').trim();
  const avatarUrl = tokenInfo.avatarUrl || null;
  const channelId = tokenInfo.channelId || `user-${userId}`;
  const syntheticSpotifyId = `youtube_user:${userId}:${channelId}`;
  const channelUrl = tokenInfo.channelId
    ? `https://www.youtube.com/channel/${encodeURIComponent(tokenInfo.channelId)}`
    : 'https://music.youtube.com';

  const existing = await db.get<{ id: number; slug: string; name: string }>(
    `SELECT id, slug, name FROM artists
     WHERE platform_provider = 'youtube_music' AND owner_user_id = ?
     LIMIT 1`,
    [userId]
  );

  let artistId: number;
  let artistSlug: string;

  if (existing) {
    artistId = existing.id;
    artistSlug = existing.slug;
    await db.run(
      `UPDATE artists SET name = ?, image_url = ?, spotify_id = ?, spotify_url = ? WHERE id = ?`,
      [displayName, avatarUrl, syntheticSpotifyId, channelUrl, artistId]
    );
  } else {
    artistSlug = `yt-me-${userId}-${slugify(displayName)}`;
    const ins = await db.run(
      `INSERT INTO artists (
        slug, name, image_url, spotify_id, spotify_url,
        artist_kind, platform_provider, owner_user_id, created_at
      ) VALUES (?, ?, ?, ?, ?, 'spotify_user', 'youtube_music', ?, datetime('now'))`,
      [artistSlug, displayName, avatarUrl, syntheticSpotifyId, channelUrl, userId]
    );
    artistId = ins.lastInsertRowid;
  }

  await db.run(
    `INSERT OR IGNORE INTO user_artists (user_id, artist_id, added_at) VALUES (?, ?, datetime('now'))`,
    [userId, artistId]
  );

  return {
    artistId,
    artistSlug,
    artistName: displayName,
    accessToken: tokenInfo.accessToken,
  };
}

export async function syncPersonalYouTubePlaylists(
  db: Db,
  userId: number,
  onProgress?: (p: PlaylistSyncProgress) => void
): Promise<PlaylistSyncResult> {
  onProgress?.({
    percent: 5,
    stage: 'Connecting to YouTube Music…',
    processedReleases: 0,
    totalReleases: 0,
  });

  const { artistId, artistSlug, artistName, accessToken } =
    await ensurePersonalYouTubeArtist(db, userId);

  onProgress?.({
    percent: 12,
    stage: 'Loading your YouTube playlists…',
    processedReleases: 0,
    totalReleases: 0,
  });

  // 1. Fetch all owned playlists (paginated)
  const playlists: YouTubePlaylistItem[] = [];
  let pageToken: string | undefined;
  let pageCount = 0;
  do {
    pageCount++;
    const url = new URL('https://www.googleapis.com/youtube/v3/playlists');
    url.searchParams.set('part', 'snippet,contentDetails');
    url.searchParams.set('mine', 'true');
    url.searchParams.set('maxResults', '50');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const page = await fetchYouTubeJson<{
      items?: YouTubePlaylistItem[];
      nextPageToken?: string;
    }>(url.toString(), accessToken);
    for (const pl of page.items || []) {
      if (pl?.id) playlists.push(pl);
    }
    pageToken = page.nextPageToken;
  } while (pageToken && pageCount < 20);

  // Cache canonical artists and their songs for Level-2 (artist + normalized title) matching
  const canonicalArtists = await db.all<{ id: number; name: string }>(
    `SELECT id, name FROM artists WHERE artist_kind = 'artist'`
  );
  const artistIdsByNormName = new Map<string, number[]>();
  for (const ca of canonicalArtists) {
    const k = normalizeName(ca.name);
    if (!k) continue;
    const list = artistIdsByNormName.get(k) || [];
    list.push(ca.id);
    artistIdsByNormName.set(k, list);
  }
  const canonicalSongsCache = new Map<
    number,
    Array<{ id: number; normTitle: string; isAlt: number }>
  >();

  async function findCanonicalSongByArtistAndTitle(
    parsedArtist: string,
    parsedTitle: string
  ): Promise<number | null> {
    const targetNormTitle = normalizeName(parsedTitle);
    const targetNormArtist = normalizeName(parsedArtist);
    if (!targetNormTitle || !targetNormArtist) return null;

    const candidateArtistIds = artistIdsByNormName.get(targetNormArtist);
    if (!candidateArtistIds || candidateArtistIds.length === 0) return null;

    for (const caId of candidateArtistIds) {
      let cached = canonicalSongsCache.get(caId);
      if (!cached) {
        const rows = await db.all<{ id: number; title: string; is_alt_or_secondary: number }>(
          `SELECT id, title, is_alt_or_secondary FROM songs WHERE artist_id = ?`,
          [caId]
        );
        cached = rows.map((r) => ({
          id: r.id,
          normTitle: normalizeName(cleanYouTubeTitle(r.title)),
          isAlt: Number(r.is_alt_or_secondary || 0),
        }));
        canonicalSongsCache.set(caId, cached);
      }
      const exactPrimary = cached.find((c) => c.normTitle === targetNormTitle && c.isAlt === 0);
      if (exactPrimary) return exactPrimary.id;
      const exactAny = cached.find((c) => c.normTitle === targetNormTitle);
      if (exactAny) return exactAny.id;
    }
    return null;
  }

  const totalPlaylists = playlists.length;
  let addedReleases = 0;
  let addedSongs = 0;
  const activePlaylistIds = new Set<string>();

  for (let idx = 0; idx < playlists.length; idx++) {
    const pl = playlists[idx];
    const plKey = `yt_pl:${pl.id}`;
    activePlaylistIds.add(plKey);

    const plTitle = (pl.snippet?.title || 'Untitled Playlist').trim();
    const coverUrl =
      pl.snippet?.thumbnails?.high?.url ||
      pl.snippet?.thumbnails?.medium?.url ||
      pl.snippet?.thumbnails?.default?.url ||
      null;
    const plUrl = `https://music.youtube.com/playlist?list=${encodeURIComponent(pl.id)}`;

    const pct = 15 + Math.round(((idx + 1) / Math.max(1, totalPlaylists)) * 78);
    onProgress?.({
      percent: Math.min(93, pct),
      stage: `Syncing playlist: ${plTitle}`,
      processedReleases: idx + 1,
      totalReleases: totalPlaylists,
    });

    const existingRel = await db.get<{ id: number }>(
      `SELECT id FROM releases WHERE artist_id = ? AND spotify_id = ? LIMIT 1`,
      [artistId, plKey]
    );

    let releaseId: number;
    if (existingRel) {
      releaseId = existingRel.id;
      await db.run(
        `UPDATE releases SET title = ?, cover_url = ?, spotify_url = ? WHERE id = ?`,
        [plTitle, coverUrl, plUrl, releaseId]
      );
    } else {
      const relSlug = `ytpl-${userId}-${pl.id.toLowerCase().replace(/[^a-z0-9_-]/g, '')}`;
      const insRel = await db.run(
        `INSERT INTO releases (
          artist_id, slug, title, category, release_type,
          release_date, release_year, cover_url, spotify_id, spotify_url,
          is_alt_or_secondary, is_verified, verification_note
        ) VALUES (?, ?, ?, 'Playlists', 'playlist', NULL, NULL, ?, ?, ?, 0, 1, 'Imported from YouTube Music')`,
        [artistId, relSlug, plTitle, coverUrl, plKey, plUrl]
      );
      releaseId = insRel.lastInsertRowid;
      addedReleases++;
    }

    // 2. Fetch playlist items (paginated)
    const items: YouTubePlaylistTrackRow[] = [];
    let itemPageToken: string | undefined;
    let itemPages = 0;
    do {
      itemPages++;
      const iUrl = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
      iUrl.searchParams.set('part', 'snippet,contentDetails');
      iUrl.searchParams.set('playlistId', pl.id);
      iUrl.searchParams.set('maxResults', '50');
      if (itemPageToken) iUrl.searchParams.set('pageToken', itemPageToken);

      const iPage = await fetchYouTubeJson<{
        items?: YouTubePlaylistTrackRow[];
        nextPageToken?: string;
      }>(iUrl.toString(), accessToken);
      for (const row of iPage.items || []) {
        const vid = row.contentDetails?.videoId || row.snippet?.resourceId?.videoId;
        const title = row.snippet?.title || '';
        if (!vid || !title || title === 'Deleted video' || title === 'Private video') continue;
        items.push(row);
      }
      itemPageToken = iPage.nextPageToken;
    } while (itemPageToken && itemPages < 20);

    // 3. Replace release_songs (without touching song_ratings!)
    await db.run('DELETE FROM release_songs WHERE release_id = ?', [releaseId]);

    const seenVideoIds = new Set<string>();
    let trackNumber = 0;

    for (const row of items) {
      const videoId = (row.contentDetails?.videoId || row.snippet?.resourceId?.videoId || '').trim();
      if (!videoId || seenVideoIds.has(videoId)) continue;
      seenVideoIds.add(videoId);
      trackNumber++;

      const rawTitle = (row.snippet?.title || '').trim();
      const rawChannel = (row.snippet?.videoOwnerChannelTitle || '').trim();
      const { artistName: parsedArtist, trackTitle: parsedTitle } = parseYouTubeArtistAndTitle(
        rawTitle,
        rawChannel
      );
      const trackCover =
        row.snippet?.thumbnails?.high?.url ||
        row.snippet?.thumbnails?.medium?.url ||
        row.snippet?.thumbnails?.default?.url ||
        coverUrl;

      // Level 1: Match by songs.youtube_id (prefer canonical artist_kind='artist')
      const ytMatch = await db.get<{ id: number; artist_kind: string }>(
        `SELECT s.id, a.artist_kind
         FROM songs s
         INNER JOIN artists a ON a.id = s.artist_id
         WHERE s.youtube_id = ?
         ORDER BY CASE WHEN a.artist_kind = 'artist' THEN 0 ELSE 1 END, s.id ASC
         LIMIT 1`,
        [videoId]
      );

      let canonicalSongId: number | null =
        ytMatch && ytMatch.artist_kind === 'artist' ? ytMatch.id : null;

      // Level 2: Match by normalized artist name + normalized title
      if (!canonicalSongId) {
        canonicalSongId = await findCanonicalSongByArtistAndTitle(parsedArtist, parsedTitle);
      }

      let songId: number;
      if (canonicalSongId) {
        songId = canonicalSongId;
      } else if (ytMatch) {
        songId = ytMatch.id;
      } else {
        const canonicalKey = `yt_pl:${artistId}:${videoId}`;
        const existingByKey = await db.get<{ id: number }>(
          'SELECT id FROM songs WHERE canonical_key = ? LIMIT 1',
          [canonicalKey]
        );
        if (existingByKey) {
          songId = existingByKey.id;
        } else {
          const insSong = await db.run(
            `INSERT INTO songs (
              artist_id, canonical_key, title, version_tag, category,
              is_alt_or_secondary, primary_release_id, duration_ms, cover_url,
              spotify_id, spotify_url, youtube_id, is_explicit, is_verified,
              verification_note, original_artist_name
            ) VALUES (?, ?, ?, NULL, 'Playlists', 0, ?, NULL, ?, NULL, NULL, ?, 0, 1, 'Imported from YouTube Music', ?)`,
            [artistId, canonicalKey, parsedTitle, releaseId, trackCover, videoId, parsedArtist]
          );
          songId = insSong.lastInsertRowid;
          addedSongs++;
        }
      }

      await db.run(
        `INSERT OR IGNORE INTO release_songs (
          release_id, song_id, track_number, disc_number, track_title_on_release, spotify_track_id_on_release
        ) VALUES (?, ?, ?, 1, ?, NULL)`,
        [releaseId, songId, trackNumber, parsedTitle]
      );
    }
  }

  // 4. Auto-hide playlists deleted in YouTube (preserving ratings)
  const allDbPlaylists = await db.all<{ id: number; spotify_id: string | null }>(
    `SELECT id, spotify_id FROM releases WHERE artist_id = ?`,
    [artistId]
  );
  for (const rel of allDbPlaylists) {
    if (rel.spotify_id && !activePlaylistIds.has(rel.spotify_id)) {
      await db.run(
        `INSERT OR IGNORE INTO user_hidden_releases (user_id, release_id, created_at)
         VALUES (?, ?, datetime('now'))`,
        [userId, rel.id]
      );
    }
  }

  await db.run(`UPDATE artists SET last_synced_at = datetime('now') WHERE id = ?`, [artistId]);

  onProgress?.({
    percent: 100,
    stage: 'Done!',
    processedReleases: totalPlaylists,
    totalReleases: totalPlaylists,
  });

  return {
    artistId,
    artistSlug,
    artistName,
    addedReleases,
    addedSongs,
    totalPlaylists,
  };
}
