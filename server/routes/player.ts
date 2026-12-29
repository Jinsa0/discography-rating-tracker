import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { getUserSetting, setUserSetting, type Db } from '../db.ts';
import { getSpotifyCredentials } from '../services/spotifyApi.ts';
import { createRateLimiter, getPublicOrigin, timingSafeStringEqual } from '../services/security.ts';
import { attachUserMiddleware, requireAuth } from './auth.ts';

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const SPOTIFY_OAUTH_STATE_COOKIE = 'dtr_spotify_oauth_state';
const YOUTUBE_OAUTH_STATE_COOKIE = 'dtr_youtube_oauth_state';
const YOUTUBE_OAUTH_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';
const SPOTIFY_OAUTH_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-read-collaborative',
].join(' ');

export function extractYoutubeVideoId(input: string): string | null {
  const raw = String(input || '').trim();
  if (!raw) return null;
  if (YT_ID_RE.test(raw)) return raw;

  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
    const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
    return YT_ID_RE.test(seg) ? seg : null;
  }

  if (
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com')
  ) {
    const vParam = parsed.searchParams.get('v') || '';
    if (YT_ID_RE.test(vParam)) return vParam;
    const match = parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})(?:[/?#]|$)/);
    if (match?.[1] && YT_ID_RE.test(match[1])) return match[1];
  }

  return null;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function getRequestOrigin(req: Request): string {
  return getPublicOrigin(req);
}

async function resolveYoutubeVideoIdOnline(artistName: string, songTitle: string): Promise<string | null> {
  const queryText = `${artistName} ${songTitle} official audio`.trim();
  const ytApiKey = (process.env.YOUTUBE_API_KEY || '').trim();

  if (ytApiKey) {
    try {
      const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      apiUrl.searchParams.set('part', 'id');
      apiUrl.searchParams.set('type', 'video');
      apiUrl.searchParams.set('maxResults', '1');
      apiUrl.searchParams.set('q', queryText);
      apiUrl.searchParams.set('key', ytApiKey);
      const res = await fetch(apiUrl.toString(), {
        signal: AbortSignal.timeout(5500),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          items?: Array<{ id?: { videoId?: string } }>;
        };
        const vid = data.items?.[0]?.id?.videoId || '';
        if (YT_ID_RE.test(vid)) return vid;
      }
    } catch {
      // Fall back to public HTML search below
    }
  }

  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(queryText)}`;
    const res = await fetch(searchUrl, {
      signal: AbortSignal.timeout(5500),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    if (match?.[1] && YT_ID_RE.test(match[1])) {
      return match[1];
    }
  } catch {
    return null;
  }

  return null;
}

export async function clearSpotifyOAuthSettings(db: Db, userId: number): Promise<void> {
  const keys = [
    'spotify_oauth_access_token',
    'spotify_oauth_refresh_token',
    'spotify_oauth_expires_at',
    'spotify_oauth_product',
    'spotify_oauth_display_name',
    'spotify_oauth_user_id',
    'spotify_oauth_avatar_url',
    'spotify_oauth_scopes',
  ];
  for (const key of keys) {
    await db.run('DELETE FROM user_settings WHERE user_id = ? AND key = ?', [userId, key]);
  }
}

export async function getValidSpotifyUserToken(
  db: Db,
  userId: number
): Promise<{
  accessToken: string;
  isPremium: boolean;
  product: string;
  scopes: string;
  spotifyUserId: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}> {
  let accessToken = await getUserSetting(db, userId, 'spotify_oauth_access_token');
  const refreshToken = await getUserSetting(db, userId, 'spotify_oauth_refresh_token');
  const expiresAtStr = await getUserSetting(db, userId, 'spotify_oauth_expires_at');
  const product = ((await getUserSetting(db, userId, 'spotify_oauth_product')) || 'free').toLowerCase();
  const scopes = (await getUserSetting(db, userId, 'spotify_oauth_scopes')) || '';
  const spotifyUserId = (await getUserSetting(db, userId, 'spotify_oauth_user_id')) || null;
  const displayName = (await getUserSetting(db, userId, 'spotify_oauth_display_name')) || null;
  const avatarUrl = (await getUserSetting(db, userId, 'spotify_oauth_avatar_url')) || null;
  const expiresAt = Number(expiresAtStr || 0);

  if (!accessToken && !refreshToken) {
    throw Object.assign(new Error('Spotify account not connected'), { statusCode: 401 });
  }

  if (!accessToken || Date.now() >= expiresAt - 60_000) {
    if (!refreshToken) {
      throw Object.assign(new Error('Spotify token expired'), { statusCode: 401 });
    }
    const creds = await getSpotifyCredentials(db, userId);
    if (!creds) {
      throw Object.assign(new Error('Missing Spotify client credentials'), { statusCode: 400 });
    }
    const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
    const refreshRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });
    if (!refreshRes.ok) {
      throw Object.assign(new Error('Failed to refresh Spotify token'), { statusCode: 401 });
    }
    const refreshData = (await refreshRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };
    accessToken = refreshData.access_token;
    const newExpiresAt = Date.now() + Number(refreshData.expires_in || 3600) * 1000;
    await setUserSetting(db, userId, 'spotify_oauth_access_token', accessToken);
    if (refreshData.refresh_token) {
      await setUserSetting(db, userId, 'spotify_oauth_refresh_token', refreshData.refresh_token);
    }
    if (refreshData.scope) {
      await setUserSetting(db, userId, 'spotify_oauth_scopes', refreshData.scope);
    }
    await setUserSetting(db, userId, 'spotify_oauth_expires_at', String(newExpiresAt));
  }

  return {
    accessToken,
    isPremium: product === 'premium',
    product,
    scopes,
    spotifyUserId,
    displayName,
    avatarUrl,
  };
}

export async function clearYouTubeOAuthSettings(db: Db, userId: number): Promise<void> {
  const keys = [
    'youtube_oauth_access_token',
    'youtube_oauth_refresh_token',
    'youtube_oauth_expires_at',
    'youtube_oauth_channel_id',
    'youtube_oauth_channel_title',
    'youtube_oauth_avatar_url',
  ];
  for (const key of keys) {
    await db.run('DELETE FROM user_settings WHERE user_id = ? AND key = ?', [userId, key]);
  }
}

export async function getValidYouTubeUserToken(
  db: Db,
  userId: number
): Promise<{
  accessToken: string;
  channelId: string | null;
  channelTitle: string | null;
  avatarUrl: string | null;
}> {
  let accessToken = await getUserSetting(db, userId, 'youtube_oauth_access_token');
  const refreshToken = await getUserSetting(db, userId, 'youtube_oauth_refresh_token');
  const expiresAtStr = await getUserSetting(db, userId, 'youtube_oauth_expires_at');
  const channelId = (await getUserSetting(db, userId, 'youtube_oauth_channel_id')) || null;
  const channelTitle = (await getUserSetting(db, userId, 'youtube_oauth_channel_title')) || null;
  const avatarUrl = (await getUserSetting(db, userId, 'youtube_oauth_avatar_url')) || null;
  const expiresAt = Number(expiresAtStr || 0);

  if (!accessToken && !refreshToken) {
    throw Object.assign(new Error('YouTube Music account not connected'), { statusCode: 401 });
  }

  if (!accessToken || Date.now() >= expiresAt - 60_000) {
    if (!refreshToken) {
      throw Object.assign(new Error('YouTube token expired. Please reconnect YouTube Music.'), {
        statusCode: 401,
      });
    }
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
    if (!clientId || !clientSecret) {
      throw Object.assign(new Error('Google OAuth is not configured on the server'), {
        statusCode: 400,
      });
    }
    const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    if (!refreshRes.ok) {
      throw Object.assign(new Error('Failed to refresh YouTube token. Please reconnect.'), {
        statusCode: 401,
      });
    }
    const data = (await refreshRes.json()) as { access_token: string; expires_in?: number };
    accessToken = data.access_token;
    const newExpiresAt = Date.now() + Number(data.expires_in || 3600) * 1000;
    await setUserSetting(db, userId, 'youtube_oauth_access_token', accessToken);
    await setUserSetting(db, userId, 'youtube_oauth_expires_at', String(newExpiresAt));
  }

  return { accessToken, channelId, channelTitle, avatarUrl };
}

export function createPlayerRouter(getDbFn: () => Promise<Db>): Router {
  const router = Router();
  const youtubeResolveRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    max: 30,
    message: 'Забагато запитів на пошук YouTube-відео. Зачекайте хвилину.',
  });

  // Resolve (or return cached) YouTube video ID for a song
  router.post('/youtube/resolve/:songId', attachUserMiddleware(getDbFn), requireAuth, youtubeResolveRateLimit, async (req: Request, res: Response) => {
    try {
      const songId = Number(req.params.songId);
      if (!Number.isInteger(songId) || songId <= 0) {
        return res.status(400).json({ error: 'Invalid songId' });
      }
      const db = await getDbFn();
      const row = (await db.get(
        `SELECT s.id, s.title, s.youtube_id, COALESCE(s.original_artist_name, a.name) AS artist_name
         FROM songs s
         JOIN artists a ON a.id = s.artist_id
         WHERE s.id = ?`,
        [songId]
      )) as { id: number; title: string; youtube_id: string | null; artist_name: string } | undefined;

      if (!row) {
        return res.status(404).json({ error: 'Song not found' });
      }
      if (row.youtube_id && YT_ID_RE.test(row.youtube_id)) {
        return res.json({ youtubeId: row.youtube_id, cached: true });
      }

      const resolved = await resolveYoutubeVideoIdOnline(row.artist_name, row.title);
      if (resolved) {
        await db.run('UPDATE songs SET youtube_id = ? WHERE id = ?', [resolved, songId]);
        return res.json({ youtubeId: resolved, cached: false });
      }

      return res.json({ youtubeId: null, cached: false });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to resolve YouTube video',
      });
    }
  });

  // Manually set or clear YouTube URL / Video ID for a song
  router.put('/youtube/:songId', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const songId = Number(req.params.songId);
      if (!Number.isInteger(songId) || songId <= 0) {
        return res.status(400).json({ error: 'Invalid songId' });
      }
      const db = await getDbFn();
      const userId = req.user!.id;
      const songRow = await db.get<{
        id: number;
        youtube_id: string | null;
        owner_user_id: number | null;
        in_library: number;
      }>(
        `SELECT
          s.id,
          s.youtube_id,
          a.owner_user_id,
          (
            EXISTS (SELECT 1 FROM user_artists ua WHERE ua.artist_id = s.artist_id AND ua.user_id = ?)
            OR EXISTS (SELECT 1 FROM song_ratings sr WHERE sr.song_id = s.id AND sr.user_id = ?)
          ) AS in_library
         FROM songs s
         JOIN artists a ON a.id = s.artist_id
         WHERE s.id = ?`,
        [userId, userId, songId]
      );
      if (!songRow) {
        return res.status(404).json({ error: 'Song not found' });
      }
      if (!songRow.in_library && !req.user!.isAdmin) {
        return res.status(403).json({ error: 'Цей трек відсутній у вашій бібліотеці.' });
      }
      const isPersonalOwner = songRow.owner_user_id !== null && Number(songRow.owner_user_id) === userId;
      if (songRow.youtube_id && !req.user!.isAdmin && !isPersonalOwner) {
        return res.status(403).json({
          error: 'Перезаписувати вже задане YouTube-відео для спільного треку може лише адміністратор.',
        });
      }

      const raw = String(req.body?.urlOrId ?? '').trim();
      if (!raw) {
        await db.run('UPDATE songs SET youtube_id = NULL WHERE id = ?', [songId]);
        return res.json({ ok: true, youtubeId: null });
      }

      const parsed = extractYoutubeVideoId(raw);
      if (!parsed) {
        return res.status(400).json({
          error: 'Invalid YouTube URL or 11-character video ID',
        });
      }

      await db.run('UPDATE songs SET youtube_id = ? WHERE id = ?', [parsed, songId]);
      return res.json({ ok: true, youtubeId: parsed });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save YouTube ID',
      });
    }
  });

  // Spotify User OAuth status
  router.get('/spotify/status', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const db = await getDbFn();
      const userId = req.user!.id;
      const creds = await getSpotifyCredentials(db, userId);
      const accessToken = await getUserSetting(db, userId, 'spotify_oauth_access_token');
      const refreshToken = await getUserSetting(db, userId, 'spotify_oauth_refresh_token');
      const product = (await getUserSetting(db, userId, 'spotify_oauth_product')) || null;
      const displayName = (await getUserSetting(db, userId, 'spotify_oauth_display_name')) || null;
      const spotifyUserId = (await getUserSetting(db, userId, 'spotify_oauth_user_id')) || null;
      const spotifyAvatarUrl = (await getUserSetting(db, userId, 'spotify_oauth_avatar_url')) || null;
      const scopes = (await getUserSetting(db, userId, 'spotify_oauth_scopes')) || '';
      const connected = Boolean(accessToken || refreshToken);
      const redirectUri = `${getRequestOrigin(req)}/api/player/spotify/callback`;
      const personalArtist = await db.get<{ id: number }>(
        `SELECT a.id FROM artists a
         INNER JOIN user_artists ua ON ua.artist_id = a.id
         WHERE ua.user_id = ? AND a.artist_kind = 'spotify_user' AND a.owner_user_id = ?
         LIMIT 1`,
        [userId, userId]
      );

      return res.json({
        configured: creds !== null,
        connected,
        isPremium: connected && product === 'premium',
        product,
        displayName,
        redirectUri,
        hasPlaylistScope: connected && scopes.split(/\s+/).includes('playlist-read-private'),
        spotifyUserId,
        spotifyAvatarUrl,
        personalSpotifyArtistId: personalArtist?.id ?? null,
      });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load Spotify OAuth status',
      });
    }
  });

  // Begin Spotify User OAuth flow
  router.get('/spotify/connect', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const db = await getDbFn();
      const userId = req.user!.id;
      const creds = await getSpotifyCredentials(db, userId);
      if (!creds) {
        return res.redirect('/settings?spotify_oauth=missing_credentials');
      }

      const state = crypto.randomBytes(24).toString('hex');
      const redirectUri = `${getRequestOrigin(req)}/api/player/spotify/callback`;
      const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';

      res.cookie(SPOTIFY_OAUTH_STATE_COOKIE, `${userId}:${state}`, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isSecure,
        maxAge: 10 * 60 * 1000,
        path: '/api/player/spotify',
      });

      const authUrl = new URL('https://accounts.spotify.com/authorize');
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('client_id', creds.clientId);
      authUrl.searchParams.set('scope', SPOTIFY_OAUTH_SCOPES);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('state', state);
      authUrl.searchParams.set('show_dialog', 'true');

      return res.redirect(authUrl.toString());
    } catch {
      return res.redirect('/settings?spotify_oauth=error');
    }
  });

  // Spotify User OAuth callback
  router.get('/spotify/callback', attachUserMiddleware(getDbFn), async (req: Request, res: Response) => {
    try {
      if (req.query.error) {
        return res.redirect(`/settings?spotify_oauth=${encodeURIComponent(String(req.query.error))}`);
      }
      const code = String(req.query.code || '').trim();
      const state = String(req.query.state || '').trim();
      const cookies = parseCookies(req.headers.cookie);
      const cookieVal = cookies[SPOTIFY_OAUTH_STATE_COOKIE] || '';
      const [cookieUidStr, cookieState] = cookieVal.split(':');
      const userId = req.user?.id || 0;

      res.clearCookie(SPOTIFY_OAUTH_STATE_COOKIE, { path: '/api/player/spotify' });

      if (
        !code ||
        !state ||
        !cookieState ||
        !userId ||
        Number(cookieUidStr) !== userId ||
        !timingSafeStringEqual(state, cookieState)
      ) {
        return res.redirect('/settings?spotify_oauth=invalid_state');
      }

      const db = await getDbFn();
      const creds = await getSpotifyCredentials(db, userId);
      if (!creds) {
        return res.redirect('/settings?spotify_oauth=missing_credentials');
      }

      const redirectUri = `${getRequestOrigin(req)}/api/player/spotify/callback`;
      const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
      const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basic}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
        }),
      });

      if (!tokenRes.ok) {
        return res.redirect('/settings?spotify_oauth=token_error');
      }

      const tokenData = (await tokenRes.json()) as {
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      };
      const expiresAt = Date.now() + Number(tokenData.expires_in || 3600) * 1000;

      let product = 'free';
      let displayName = '';
      let spotifyUserId = '';
      let avatarUrl = '';
      try {
        const meRes = await fetch('https://api.spotify.com/v1/me', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        if (meRes.ok) {
          const meData = (await meRes.json()) as {
            id?: string;
            product?: string;
            display_name?: string;
            email?: string;
            images?: Array<{ url?: string }>;
          };
          const rawProduct = meData.product ? String(meData.product).toLowerCase() : '';
          if (rawProduct === 'free' || rawProduct === 'open') {
            product = 'free';
          } else if (rawProduct) {
            product = rawProduct;
          } else {
            // Spotify Development Mode apps may omit `product` from /v1/me even for Premium/Family accounts.
            // Probe /v1/me/player to distinguish Premium from Free; only mark 'free' on explicit 403.
            try {
              const probeRes = await fetch('https://api.spotify.com/v1/me/player', {
                headers: { Authorization: `Bearer ${tokenData.access_token}` },
              });
              product = probeRes.status === 403 ? 'free' : 'premium';
            } catch {
              product = 'premium';
            }
          }
          displayName = meData.display_name || meData.email || '';
          spotifyUserId = String(meData.id || '');
          avatarUrl = meData.images?.[0]?.url || '';
        }
      } catch {
        // Non-fatal; user still connected
      }

      await setUserSetting(db, userId, 'spotify_oauth_access_token', tokenData.access_token);
      if (tokenData.refresh_token) {
        await setUserSetting(db, userId, 'spotify_oauth_refresh_token', tokenData.refresh_token);
      }
      await setUserSetting(db, userId, 'spotify_oauth_expires_at', String(expiresAt));
      await setUserSetting(db, userId, 'spotify_oauth_product', product);
      await setUserSetting(db, userId, 'spotify_oauth_display_name', displayName);
      if (spotifyUserId) {
        await setUserSetting(db, userId, 'spotify_oauth_user_id', spotifyUserId);
      }
      await setUserSetting(db, userId, 'spotify_oauth_avatar_url', avatarUrl);
      await setUserSetting(db, userId, 'spotify_oauth_scopes', tokenData.scope || SPOTIFY_OAUTH_SCOPES);

      const premiumParam = product === 'premium' ? '&is_premium=1' : '';
      return res.redirect(`/settings?tab=integrations&spotify_oauth=ok${premiumParam}`);
    } catch {
      return res.redirect('/settings?spotify_oauth=error');
    }
  });

  // Get valid (refreshed if needed) Spotify user access token for Web Playback SDK
  router.get('/spotify/token', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const db = await getDbFn();
      const userId = req.user!.id;
      let accessToken = await getUserSetting(db, userId, 'spotify_oauth_access_token');
      const refreshToken = await getUserSetting(db, userId, 'spotify_oauth_refresh_token');
      const expiresAtStr = await getUserSetting(db, userId, 'spotify_oauth_expires_at');
      const product = (await getUserSetting(db, userId, 'spotify_oauth_product')) || 'free';
      const expiresAt = Number(expiresAtStr || 0);

      if (!accessToken && !refreshToken) {
        return res.status(401).json({ error: 'Spotify account not connected' });
      }

      if (!accessToken || Date.now() >= expiresAt - 60_000) {
        if (!refreshToken) {
          return res.status(401).json({ error: 'Spotify token expired' });
        }
        const creds = await getSpotifyCredentials(db, userId);
        if (!creds) {
          return res.status(400).json({ error: 'Missing Spotify client credentials' });
        }
        const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
        const refreshRes = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basic}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
          }),
        });
        if (!refreshRes.ok) {
          return res.status(401).json({ error: 'Failed to refresh Spotify token' });
        }
        const refreshData = (await refreshRes.json()) as {
          access_token: string;
          refresh_token?: string;
          expires_in?: number;
        };
        accessToken = refreshData.access_token;
        const newExpiresAt = Date.now() + Number(refreshData.expires_in || 3600) * 1000;
        await setUserSetting(db, userId, 'spotify_oauth_access_token', accessToken);
        if (refreshData.refresh_token) {
          await setUserSetting(db, userId, 'spotify_oauth_refresh_token', refreshData.refresh_token);
        }
        await setUserSetting(db, userId, 'spotify_oauth_expires_at', String(newExpiresAt));
      }

      return res.json({
        accessToken,
        isPremium: product === 'premium',
      });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to retrieve Spotify token',
      });
    }
  });

  // Disconnect Spotify User OAuth
  router.delete('/spotify/disconnect', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const db = await getDbFn();
      await clearSpotifyOAuthSettings(db, req.user!.id);
      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to disconnect Spotify OAuth',
      });
    }
  });

  // YouTube Music OAuth status
  router.get('/youtube/status', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const db = await getDbFn();
      const userId = req.user!.id;
      const configured = Boolean((process.env.GOOGLE_CLIENT_ID || '').trim() && (process.env.GOOGLE_CLIENT_SECRET || '').trim());
      const accessToken = await getUserSetting(db, userId, 'youtube_oauth_access_token');
      const refreshToken = await getUserSetting(db, userId, 'youtube_oauth_refresh_token');
      const channelTitle = (await getUserSetting(db, userId, 'youtube_oauth_channel_title')) || null;
      const channelId = (await getUserSetting(db, userId, 'youtube_oauth_channel_id')) || null;
      const avatarUrl = (await getUserSetting(db, userId, 'youtube_oauth_avatar_url')) || null;
      const connected = Boolean(accessToken || refreshToken);
      const redirectUri = `${getRequestOrigin(req)}/api/player/youtube/callback`;
      const personalArtist = await db.get<{ id: number }>(
        `SELECT a.id FROM artists a
         INNER JOIN user_artists ua ON ua.artist_id = a.id
         WHERE ua.user_id = ? AND a.platform_provider = 'youtube_music' AND a.owner_user_id = ?
         LIMIT 1`,
        [userId, userId]
      );

      return res.json({
        configured,
        connected,
        channelTitle,
        channelId,
        avatarUrl,
        redirectUri,
        personalYoutubeArtistId: personalArtist?.id ?? null,
      });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load YouTube OAuth status',
      });
    }
  });

  // Begin YouTube Music OAuth flow
  router.get('/youtube/connect', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
      const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
      if (!clientId || !clientSecret) {
        return res.redirect('/settings?tab=integrations&youtube_oauth=missing_credentials');
      }

      const userId = req.user!.id;
      const state = crypto.randomBytes(24).toString('hex');
      const redirectUri = `${getRequestOrigin(req)}/api/player/youtube/callback`;
      const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';

      res.cookie(YOUTUBE_OAUTH_STATE_COOKIE, `${userId}:${state}`, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isSecure,
        maxAge: 10 * 60 * 1000,
        path: '/api/player/youtube',
      });

      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('scope', YOUTUBE_OAUTH_SCOPE);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('state', state);
      authUrl.searchParams.set('access_type', 'offline');
      authUrl.searchParams.set('prompt', 'consent');

      return res.redirect(authUrl.toString());
    } catch {
      return res.redirect('/settings?tab=integrations&youtube_oauth=error');
    }
  });

  // YouTube Music OAuth callback
  router.get('/youtube/callback', attachUserMiddleware(getDbFn), async (req: Request, res: Response) => {
    try {
      if (req.query.error) {
        return res.redirect(`/settings?tab=integrations&youtube_oauth=${encodeURIComponent(String(req.query.error))}`);
      }
      const code = String(req.query.code || '').trim();
      const state = String(req.query.state || '').trim();
      const cookies = parseCookies(req.headers.cookie);
      const cookieVal = cookies[YOUTUBE_OAUTH_STATE_COOKIE] || '';
      const [cookieUidStr, cookieState] = cookieVal.split(':');
      const userId = req.user?.id || 0;

      res.clearCookie(YOUTUBE_OAUTH_STATE_COOKIE, { path: '/api/player/youtube' });

      if (
        !code ||
        !state ||
        !cookieState ||
        !userId ||
        Number(cookieUidStr) !== userId ||
        !timingSafeStringEqual(state, cookieState)
      ) {
        return res.redirect('/settings?tab=integrations&youtube_oauth=invalid_state');
      }

      const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
      const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
      if (!clientId || !clientSecret) {
        return res.redirect('/settings?tab=integrations&youtube_oauth=missing_credentials');
      }

      const redirectUri = `${getRequestOrigin(req)}/api/player/youtube/callback`;
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret,
        }),
      });

      if (!tokenRes.ok) {
        return res.redirect('/settings?tab=integrations&youtube_oauth=token_error');
      }

      const tokenData = (await tokenRes.json()) as {
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
      };
      const expiresAt = Date.now() + Number(tokenData.expires_in || 3600) * 1000;

      let channelId = '';
      let channelTitle = 'My YouTube Music';
      let avatarUrl = '';
      try {
        const chRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        if (chRes.ok) {
          const chData = (await chRes.json()) as {
            items?: Array<{
              id?: string;
              snippet?: {
                title?: string;
                thumbnails?: { high?: { url?: string }; default?: { url?: string } };
              };
            }>;
          };
          const ch = chData.items?.[0];
          if (ch) {
            channelId = ch.id || '';
            channelTitle = ch.snippet?.title || channelTitle;
            avatarUrl = ch.snippet?.thumbnails?.high?.url || ch.snippet?.thumbnails?.default?.url || '';
          }
        }
      } catch {
        // Non-fatal
      }

      const db = await getDbFn();
      await setUserSetting(db, userId, 'youtube_oauth_access_token', tokenData.access_token);
      if (tokenData.refresh_token) {
        await setUserSetting(db, userId, 'youtube_oauth_refresh_token', tokenData.refresh_token);
      }
      await setUserSetting(db, userId, 'youtube_oauth_expires_at', String(expiresAt));
      if (channelId) {
        await setUserSetting(db, userId, 'youtube_oauth_channel_id', channelId);
      }
      await setUserSetting(db, userId, 'youtube_oauth_channel_title', channelTitle);
      await setUserSetting(db, userId, 'youtube_oauth_avatar_url', avatarUrl);

      return res.redirect('/settings?tab=integrations&youtube_oauth=ok');
    } catch {
      return res.redirect('/settings?tab=integrations&youtube_oauth=error');
    }
  });

  // Disconnect YouTube Music OAuth
  router.delete('/youtube/disconnect', attachUserMiddleware(getDbFn), requireAuth, async (req: Request, res: Response) => {
    try {
      const db = await getDbFn();
      await clearYouTubeOAuthSettings(db, req.user!.id);
      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to disconnect YouTube Music OAuth',
      });
    }
  });

  return router;
}
