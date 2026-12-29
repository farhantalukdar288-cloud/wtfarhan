import type { NextApiRequest, NextApiResponse } from 'next';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '20090401';

function extractSpotifyTrackId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/spotify\.com\/(?:intl-[a-z]+\/)?track\/([a-zA-Z0-9]+)/i);
  if (match && match[1]) return match[1];
  const uriMatch = url.match(/spotify:track:([a-zA-Z0-9]+)/i);
  if (uriMatch && uriMatch[1]) return uriMatch[1];
  return null;
}

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/i,
    /[?&]v=([a-zA-Z0-9_-]{11})/i,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

async function kvGetByPrefix(prefix: string): Promise<any[]> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return [];
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/kv_store?key=like.${encodeURIComponent(prefix + '%')}&select=key,value`,
    {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    }
  );
  if (!res.ok) return [];
  const rows = await res.json();
  return Array.isArray(rows) ? rows.map((r: any) => r.value) : [];
}

async function kvSet(key: string, value: any): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return false;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/kv_store`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({ key, value }),
  });
  return res.ok;
}

async function kvDelete(key: string): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return false;
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/kv_store?key=eq.${encodeURIComponent(key)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    }
  );
  return res.ok;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { httpMethod = 'GET', path = '', body = {} } = req.body || {};
  const cleanPath = String(path).split('?')[0].replace(/\/+$/, '');
  const method = String(httpMethod).toUpperCase();

  try {
    if (cleanPath === '/api/health') {
      return res.status(200).json({ ok: true });
    }

    if (cleanPath === '/api/admin' && method === 'POST') {
      if (body.password !== ADMIN_PASSWORD) {
        return res.status(401).json({ error: 'Incorrect admin password.' });
      }
      const notes = await kvGetByPrefix('note:');
      notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return res.status(200).json({ ok: true, notes });
    }

    if (cleanPath === '/api/notes') {
      if (method === 'GET') {
        const notes = await kvGetByPrefix('note:');
        notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return res.status(200).json({ items: notes });
      }
      if (method === 'POST') {
        const name = String(body.name || 'Anonymous').trim().slice(0, 60);
        const message = String(body.message || '').trim().slice(0, 1000);
        if (!message) return res.status(400).json({ error: 'Message is required.' });
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const item = { id, name: name || 'Anonymous', message, createdAt: new Date().toISOString() };
        await kvSet(`note:${id}`, item);
        return res.status(200).json({ ok: true, item });
      }
    }

    if (cleanPath.startsWith('/api/notes/') && method === 'DELETE') {
      if (body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized.' });
      const id = cleanPath.replace('/api/notes/', '');
      await kvDelete(`note:${id}`);
      return res.status(200).json({ ok: true });
    }

    if (cleanPath === '/api/music') {
      if (method === 'GET') {
        const tracks = await kvGetByPrefix('track:');
        tracks.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return res.status(200).json({ items: tracks });
      }
      if (method === 'POST') {
        if (body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized.' });
        const spotifyUrl = String(body.url || body.spotifyUrl || '').trim();
        const trackId = extractSpotifyTrackId(spotifyUrl);
        if (!trackId) return res.status(400).json({ error: 'Invalid Spotify track link.' });

        let title = String(body.title || '').trim();
        if (!title) {
          try {
            const oembedRes = await fetch(
              'https://spotify.com' + encodeURIComponent(spotifyUrl)
            );
            if (oembedRes.ok) {
              const oembed = await oembedRes.json();
              if (oembed.title) title = oembed.title;
            }
          } catch {}
        }
        if (!title) title = 'Spotify Track';

        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const item = {
          id,
          title,
          spotifyUrl,
          trackId,
          embedUrl: 'https://spotify.com' + trackId + '?utm_source=generator&theme=0',
          createdAt: new Date().toISOString(),
        };
        await kvSet(`track:${id}`, item);
        return res.status(200).json({ ok: true, item });
      }
    }

    if (cleanPath.startsWith('/api/music/') && method === 'DELETE') {
      if (body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized.' });
      const id = cleanPath.replace('/api/music/', '');
      await kvDelete(`track:${id}`);
      return res.status(200).json({ ok: true });
    }

    if (cleanPath === '/api/movies') {
      if (method === 'GET') {
        const movies = await kvGetByPrefix('movie:');
        movies.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return res.status(200).json({ items: movies });
      }
      if (method === 'POST') {
        if (body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized.' });
        const youtubeUrl = String(body.url || body.youtubeUrl || '').trim();
        const videoId = extractYouTubeId(youtubeUrl);
        if (!videoId) return res.status(400).json({ error: 'Invalid YouTube video link.' });

        const title = String(body.title || 'YouTube Video').trim().slice(0, 120);
        const audioOnly = Boolean(body.audioOnly);
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const item = {
          id,
          title: title || 'YouTube Video',
          youtubeUrl,
          videoId,
          embedUrl: 'https://youtube.com' + videoId,
          audioOnly,
          createdAt: new Date().toISOString(),
        };
        await kvSet(`movie:${id}`, item);
        return res.status(200).json({ ok: true, item });
      }
    }

    if (cleanPath.startsWith('/api/movies/') && method === 'DELETE') {
      if (body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized.' });
      const id = cleanPath.replace('/api/movies/', '');
      await kvDelete(`movie:${id}`);
      return res.status(200).json({ ok: true });
    }

    if (cleanPath === '/api/wall') {
      if (method === 'GET') {
        const posts = await kvGetByPrefix('wall:');
        posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return res.status(200).json({ items: posts });
      }
      if (method === 'POST') {
        const alias = String(body.alias || 'Anonymous').trim().slice(0, 32) || 'Anonymous';
        const tag = String(body.tag || 'Random Fact').trim().slice(0, 24);
        const message = String(body.message || '').trim().slice(0, 280);
        if (!message) return res.status(400).json({ error: 'Thought cannot be empty.' });

        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const item = { id, alias, tag, message, hearts: 0, createdAt: new Date().toISOString() };
        await kvSet(`wall:${id}`, item);
        return res.status(200).json({ ok: true, item });
      }
    }

    if (cleanPath.startsWith('/api/wall/') && cleanPath.endsWith('/heart') && method === 'POST') {
      const id = cleanPath.replace('/api/wall/', '').replace('/heart', '');
      const posts = await kvGetByPrefix('wall:');
      const target = posts.find((p: any) => p.id === id);
      if (target) {
        target.hearts = (Number(target.hearts) || 0) + 1;
        await kvSet(`wall:${id}`, target);
      }
      return res.status(200).json({ ok: true, item: target });
    }

    if (cleanPath.startsWith('/api/wall/') && method === 'DELETE') {
      if (body.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized.' });
      const id = cleanPath.replace('/api/wall/', '');
      await kvDelete(`wall:${id}`);
      return res.status(200).json({ ok: true });
    }

    if (cleanPath === '/api/visit' || cleanPath === '/api/visits') {
      return res.status(200).json({ ok: true });
    }

    return res.status(404).json({ error: `Unknown endpoint: ${cleanPath}` });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Internal server error' });
  }
}
