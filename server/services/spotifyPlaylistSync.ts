import type { Db } from '../db.ts';
import { getValidSpotifyUserToken } from '../routes/player.ts';

interface SpotifyPlaylistItem {
  id: string;
  name: string;
  description?: string | null;
  images?: Array<{ url?: string }>;
  external_urls?: { spotify?: string };
  owner?: { id?: string; display_name?: string };
  tracks?: { total?: number };
}

interface SpotifyTrackObject {
  id?: string | null;
  type?: string;
  name?: string;
  duration_ms?: number | null;
  explicit?: boolean;
  external_urls?: { spotify?: string };
  album?: {
    images?: Array<{ url?: string }>;
  };
  artists?: Array<{ name?: string }>;
}

interface SpotifyPlaylistTrackItem {
  is_local?: boolean;
  item?: SpotifyTrackObject | null;
  track?: SpotifyTrackObject | null;
}

export interface PlaylistSyncProgress {
  percent: number;
  stage: string;
  processedReleases: number;
  totalReleases: number;
}

export interface PlaylistSyncResult {
  artistId: number;
  artistSlug: string;
  artistName: string;
  addedReleases: number;
  addedSongs: number;
  totalPlaylists: number;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'playlist'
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

function normalizeTrackTitleForMatch(input: string): string {
  let s = input.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  // Strip harmless edition/remaster/feat suffixes while keeping real version tags (live, acoustic, remix, demo, etc.)
  s = s
    .replace(/\s*[\(\[]\s*(?:feat\.?|ft\.?|featuring)\b[^\)\]]*[\)\]]/gi, '')
    .replace(/\s*[\(\[]\s*(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?\s*[\)\]]/gi, '')
    .replace(/\s*-\s*(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?$/gi, '')
    .replace(/\s*[\(\[]\s*(?:album|single|original|explicit|clean|bonus)\s*(?:version|track|edit)?\s*[\)\]]/gi, '')
    .replace(/\s*-\s*(?:album|single|original)\s*(?:version|edit)$/gi, '');
  return normalizeName(s);
}

async function fetchSpotifyJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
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
    const path = (() => {
      try {
        return new URL(url).pathname;
      } catch {
        return url;
      }
    })();
    throw Object.assign(
      new Error(`Spotify playlist access denied [${res.status} ${path}]${detail}. Please reconnect your Spotify Premium account.`),
      { statusCode: res.status, code: 'SPOTIFY_SCOPE_UPGRADE_REQUIRED' }
    );
  }
  if (!res.ok) {
    throw new Error(`Spotify API error (${res.status}) while fetching playlists`);
  }
  return (await res.json()) as T;
}

/**
 * When a regular artist's discography song is imported with a spotify_id,
 * merge any previously created playlist-only song (belonging to a spotify_user artist)
 * into the canonical discography song so ratings, notes, tags, and playlist links are unified.
 */
export async function mergePlaylistSongsIntoCanonicalSong(
  db: Db,
  canonicalSongId: number,
  spotifyId: string | null | undefined
): Promise<void> {
  const spId = (spotifyId || '').trim();
  if (!spId) return;

  const duplicates = await db.all<{ id: number }>(
    `SELECT s.id
     FROM songs s
     INNER JOIN artists a ON a.id = s.artist_id
     WHERE s.spotify_id = ?
       AND s.id != ?
       AND a.artist_kind = 'spotify_user'`,
    [spId, canonicalSongId]
  );

  for (const dup of duplicates) {
    const dupId = dup.id;

    // 1. Re-link release_songs (playlists) to canonicalSongId
    const links = await db.all<{
      release_id: number;
      track_number: number;
      disc_number: number;
      track_title_on_release: string | null;
      spotify_track_id_on_release: string | null;
    }>(
      `SELECT release_id, track_number, disc_number, track_title_on_release, spotify_track_id_on_release
       FROM release_songs WHERE song_id = ?`,
      [dupId]
    );
    for (const lnk of links) {
      await db.run(
        `INSERT OR IGNORE INTO release_songs
          (release_id, song_id, track_number, disc_number, track_title_on_release, spotify_track_id_on_release)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          lnk.release_id,
          canonicalSongId,
          lnk.track_number,
          lnk.disc_number,
          lnk.track_title_on_release,
          lnk.spotify_track_id_on_release,
        ]
      );
    }
    await db.run('DELETE FROM release_songs WHERE song_id = ?', [dupId]);

    // 2. Migrate song_ratings (only if user hasn't already rated canonicalSongId)
    await db.run(
      `INSERT OR IGNORE INTO song_ratings (user_id, song_id, rating, rank_order, updated_at, rated_at, criteria_json)
       SELECT user_id, ?, rating, rank_order, updated_at, rated_at, criteria_json
       FROM song_ratings WHERE song_id = ?`,
      [canonicalSongId, dupId]
    );

    // 3. Migrate notes
    await db.run(
      `INSERT OR IGNORE INTO notes (user_id, target_type, target_id, content_enc, updated_at)
       SELECT user_id, 'song', ?, content_enc, updated_at
       FROM notes WHERE target_type = 'song' AND target_id = ?`,
      [canonicalSongId, dupId]
    );
    await db.run("DELETE FROM notes WHERE target_type = 'song' AND target_id = ?", [dupId]);

    // 4. Migrate release_best_tracks
    await db.run(
      `UPDATE OR IGNORE release_best_tracks SET song_id = ? WHERE song_id = ?`,
      [canonicalSongId, dupId]
    );

    // 5. Delete duplicate playlist-only song
    await db.run('DELETE FROM songs WHERE id = ?', [dupId]);
  }
}

export async function ensurePersonalSpotifyArtist(
  db: Db,
  userId: number
): Promise<{
  artistId: number;
  artistSlug: string;
  artistName: string;
  spotifyUserId: string;
  accessToken: string;
}> {
  const tokenInfo = await getValidSpotifyUserToken(db, userId);
  if (!tokenInfo.isPremium) {
    throw Object.assign(new Error('Spotify Premium subscription is required to add your Spotify account.'), {
      statusCode: 403,
      code: 'SPOTIFY_PREMIUM_REQUIRED',
    });
  }
  if (!tokenInfo.scopes.split(/\s+/).includes('playlist-read-private')) {
    throw Object.assign(
      new Error('Please reconnect Spotify in Settings to grant playlist read permissions.'),
      { statusCode: 403, code: 'SPOTIFY_SCOPE_UPGRADE_REQUIRED' }
    );
  }

  // Fetch fresh /v1/me profile
  const me = await fetchSpotifyJson<{
    id: string;
    display_name?: string;
    email?: string;
    images?: Array<{ url?: string }>;
    external_urls?: { spotify?: string };
  }>('https://api.spotify.com/v1/me', tokenInfo.accessToken);

  const spotifyUserId = me.id || tokenInfo.spotifyUserId || '';
  if (!spotifyUserId) {
    throw new Error('Could not determine Spotify user ID');
  }
  const displayName = (me.display_name || tokenInfo.displayName || me.email || 'My Spotify').trim();
  const avatarUrl = me.images?.[0]?.url || tokenInfo.avatarUrl || null;
  const spotifyUrl = me.external_urls?.spotify || `https://open.spotify.com/user/${encodeURIComponent(spotifyUserId)}`;
  const syntheticSpotifyId = `spotify_user:${userId}:${spotifyUserId}`;

  const existing = await db.get<{ id: number; slug: string; name: string }>(
    `SELECT id, slug, name FROM artists WHERE artist_kind = 'spotify_user' AND owner_user_id = ? LIMIT 1`,
    [userId]
  );

  let artistId: number;
  let artistSlug: string;

  if (existing) {
    artistId = existing.id;
    artistSlug = existing.slug;
    await db.run(
      `UPDATE artists SET name = ?, image_url = ?, spotify_id = ?, spotify_url = ? WHERE id = ?`,
      [displayName, avatarUrl, syntheticSpotifyId, spotifyUrl, artistId]
    );
  } else {
    artistSlug = `spotify-me-${userId}-${slugify(displayName)}`;
    const ins = await db.run(
      `INSERT INTO artists (
        slug, name, image_url, spotify_id, spotify_url, artist_kind, owner_user_id, created_at
      ) VALUES (?, ?, ?, ?, ?, 'spotify_user', ?, datetime('now'))`,
      [artistSlug, displayName, avatarUrl, syntheticSpotifyId, spotifyUrl, userId]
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
    spotifyUserId,
    accessToken: tokenInfo.accessToken,
  };
}

export async function syncPersonalSpotifyPlaylists(
  db: Db,
  userId: number,
  onProgress?: (p: PlaylistSyncProgress) => void
): Promise<PlaylistSyncResult> {
  onProgress?.({
    percent: 5,
    stage: 'Connecting to Spotify…',
    processedReleases: 0,
    totalReleases: 0,
  });

  const { artistId, artistSlug, artistName, spotifyUserId, accessToken } =
    await ensurePersonalSpotifyArtist(db, userId);

  onProgress?.({
    percent: 12,
    stage: 'Loading your Spotify playlists…',
    processedReleases: 0,
    totalReleases: 0,
  });

  // 1. Fetch all user playlists (paginated) and filter to owned playlists only
  const ownedPlaylists: SpotifyPlaylistItem[] = [];
  let nextUrl: string | null = 'https://api.spotify.com/v1/me/playlists?limit=50';
  let pageCount = 0;
  while (nextUrl && pageCount < 20) {
    pageCount++;
    const page = await fetchSpotifyJson<{
      items?: SpotifyPlaylistItem[];
      next?: string | null;
    }>(nextUrl, accessToken);
    for (const pl of page.items || []) {
      if (pl?.id && pl.owner?.id === spotifyUserId) {
        ownedPlaylists.push(pl);
      }
    }
    nextUrl = page.next || null;
  }

  const totalPlaylists = ownedPlaylists.length;
  let addedReleases = 0;
  let addedSongs = 0;
  const activePlaylistSpotifyIds = new Set<string>();

  // Cache canonical artists and their songs for fast Level-3 (artist + normalized title) matching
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
    artistNames: string[],
    trackTitle: string
  ): Promise<number | null> {
    const targetNormTitle = normalizeTrackTitleForMatch(trackTitle);
    if (!targetNormTitle) return null;

    const candidateArtistIds = new Set<number>();
    for (const rawName of artistNames) {
      const k = normalizeName(rawName);
      const ids = artistIdsByNormName.get(k);
      if (ids) {
        for (const id of ids) candidateArtistIds.add(id);
      }
    }
    if (candidateArtistIds.size === 0) return null;

    for (const caId of candidateArtistIds) {
      let cached = canonicalSongsCache.get(caId);
      if (!cached) {
        const rows = await db.all<{ id: number; title: string; is_alt_or_secondary: number }>(
          `SELECT id, title, is_alt_or_secondary FROM songs WHERE artist_id = ?`,
          [caId]
        );
        cached = rows.map((r) => ({
          id: r.id,
          normTitle: normalizeTrackTitleForMatch(r.title),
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

  for (let idx = 0; idx < ownedPlaylists.length; idx++) {
    const pl = ownedPlaylists[idx];
    activePlaylistSpotifyIds.add(pl.id);

    const pct = 15 + Math.round(((idx + 1) / Math.max(1, totalPlaylists)) * 78);
    onProgress?.({
      percent: Math.min(93, pct),
      stage: `Syncing playlist: ${pl.name}`,
      processedReleases: idx + 1,
      totalReleases: totalPlaylists,
    });

    const coverUrl = pl.images?.[0]?.url || null;
    const plSpotifyUrl = pl.external_urls?.spotify || `https://open.spotify.com/playlist/${pl.id}`;

    const existingRel = await db.get<{ id: number }>(
      `SELECT id FROM releases WHERE artist_id = ? AND spotify_id = ? LIMIT 1`,
      [artistId, pl.id]
    );

    let releaseId: number;
    if (existingRel) {
      releaseId = existingRel.id;
      await db.run(
        `UPDATE releases SET title = ?, cover_url = ?, spotify_url = ? WHERE id = ?`,
        [pl.name || 'Untitled Playlist', coverUrl, plSpotifyUrl, releaseId]
      );
    } else {
      const relSlug = `pl-${userId}-${pl.id.toLowerCase()}`;
      const insRel = await db.run(
        `INSERT INTO releases (
          artist_id, slug, title, category, release_type,
          release_date, release_year, cover_url, spotify_id, spotify_url,
          is_alt_or_secondary, is_verified, verification_note
        ) VALUES (?, ?, ?, 'Playlists', 'playlist', NULL, NULL, ?, ?, ?, 0, 1, 'Imported from Spotify account')`,
        [artistId, relSlug, pl.name || 'Untitled Playlist', coverUrl, pl.id, plSpotifyUrl]
      );
      releaseId = insRel.lastInsertRowid;
      addedReleases++;
    }

    // 2. Fetch playlist items (paginated) — Spotify 2026 API uses /items with `item` (fallback `track`)
    const playlistTracks: SpotifyTrackObject[] = [];
    let tracksUrl: string | null = `https://api.spotify.com/v1/playlists/${encodeURIComponent(
      pl.id
    )}/items?limit=100`;
    let trackPages = 0;
    while (tracksUrl && trackPages < 20) {
      trackPages++;
      const tPage = await fetchSpotifyJson<{
        items?: SpotifyPlaylistTrackItem[];
        next?: string | null;
      }>(tracksUrl, accessToken);
      for (const row of tPage.items || []) {
        if (!row || row.is_local) continue;
        const tr = row.item ?? row.track;
        if (!tr) continue;
        if (tr.type && tr.type !== 'track') continue;
        if (!tr.id || !tr.name) continue;
        playlistTracks.push(tr);
      }
      tracksUrl = tPage.next || null;
    }

    // 3. Replace release_songs for this playlist (without touching song_ratings!)
    await db.run('DELETE FROM release_songs WHERE release_id = ?', [releaseId]);

    const seenTrackIdsInPlaylist = new Set<string>();
    let trackNumber = 0;

    for (const tr of playlistTracks) {
      const trackSpotifyId = tr.id!;
      if (seenTrackIdsInPlaylist.has(trackSpotifyId)) continue;
      seenTrackIdsInPlaylist.add(trackSpotifyId);
      trackNumber++;

      const trackArtistNames = (tr.artists || [])
        .map((a) => (a.name || '').trim())
        .filter(Boolean);
      const origArtistName = trackArtistNames.join(', ') || artistName;
      const trackCover = tr.album?.images?.[0]?.url || coverUrl;
      const trackUrl = tr.external_urls?.spotify || `https://open.spotify.com/track/${trackSpotifyId}`;

      // Level 1: Direct match in songs.spotify_id (prefer canonical artist_kind='artist')
      const directMatch = await db.get<{ id: number; artist_kind: string }>(
        `SELECT s.id, a.artist_kind
         FROM songs s
         INNER JOIN artists a ON a.id = s.artist_id
         WHERE s.spotify_id = ?
         ORDER BY CASE WHEN a.artist_kind = 'artist' THEN 0 ELSE 1 END, s.id ASC
         LIMIT 1`,
        [trackSpotifyId]
      );

      let canonicalSongId: number | null =
        directMatch && directMatch.artist_kind === 'artist' ? directMatch.id : null;

      // Level 2: Match in release_songs.spotify_track_id_on_release (catches Deluxe / Extended / Single editions)
      if (!canonicalSongId) {
        const releaseTrackMatch = await db.get<{ id: number }>(
          `SELECT s.id
           FROM release_songs rs
           INNER JOIN songs s ON s.id = rs.song_id
           INNER JOIN artists a ON a.id = s.artist_id
           WHERE rs.spotify_track_id_on_release = ?
             AND a.artist_kind = 'artist'
           ORDER BY s.id ASC
           LIMIT 1`,
          [trackSpotifyId]
        );
        if (releaseTrackMatch) {
          canonicalSongId = releaseTrackMatch.id;
        }
      }

      // Level 3: Fallback match by canonical artist name + normalized track title
      if (!canonicalSongId && trackArtistNames.length > 0) {
        canonicalSongId = await findCanonicalSongByArtistAndTitle(trackArtistNames, tr.name!);
      }

      let songId: number;
      if (canonicalSongId) {
        songId = canonicalSongId;
        // Auto-merge any previously created spotify_user duplicate for this trackSpotifyId
        await mergePlaylistSongsIntoCanonicalSong(db, canonicalSongId, trackSpotifyId);
      } else if (directMatch) {
        songId = directMatch.id;
      } else {
        const canonicalKey = `sp_pl:${artistId}:${trackSpotifyId}`;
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
              spotify_id, spotify_url, is_explicit, is_verified, verification_note,
              original_artist_name
            ) VALUES (?, ?, ?, NULL, 'Playlists', 0, ?, ?, ?, ?, ?, ?, 1, 'Imported from Spotify playlist', ?)`,
            [
              artistId,
              canonicalKey,
              tr.name!.trim(),
              releaseId,
              tr.duration_ms ?? null,
              trackCover,
              trackSpotifyId,
              trackUrl,
              tr.explicit ? 1 : 0,
              origArtistName,
            ]
          );
          songId = insSong.lastInsertRowid;
          addedSongs++;
        }
      }

      await db.run(
        `INSERT OR IGNORE INTO release_songs (
          release_id, song_id, track_number, disc_number, track_title_on_release, spotify_track_id_on_release
        ) VALUES (?, ?, ?, 1, ?, ?)`,
        [releaseId, songId, trackNumber, tr.name!.trim(), trackSpotifyId]
      );
    }
  }

  // 4. Auto-hide playlists that were deleted in Spotify (without deleting ratings!)
  const allDbPlaylists = await db.all<{ id: number; spotify_id: string | null }>(
    `SELECT id, spotify_id FROM releases WHERE artist_id = ?`,
    [artistId]
  );
  for (const rel of allDbPlaylists) {
    if (rel.spotify_id && !activePlaylistSpotifyIds.has(rel.spotify_id)) {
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
