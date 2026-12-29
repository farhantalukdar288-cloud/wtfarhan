import type { NextApiRequest, NextApiResponse } from 'next';
import crypto from 'crypto';

export interface VisitorNote {
    id: string;
    name: string;
    message: string;
    createdAt: string;
}

export interface MusicTrack {
    id: string;
    title: string;
    subtitle: string;
    url: string;
    createdAt: string;
}

export interface MovieItem {
    id: string;
    title: string;
    subtitle: string;
    url: string;
    createdAt: string;
}

export interface ChatTurn {
    role: 'user' | 'assistant';
    content: string;
    createdAt?: string;
}

export interface DeviceDetails {
    deviceName: string;
    deviceType: string;
    os: string;
    browser: string;
    screen: string;
    language: string;
    timezone: string;
    userAgent: string;
}

export interface ChatSessionRecord {
    id: string;
    startedAt: string;
    updatedAt: string;
    firstQuestion: string;
    device?: DeviceDetails;
    messages: ChatTurn[];
}

export interface VisitStartRecord {
    id: string;
    visitedAt: string;
    ip: string;
    country: string;
    city: string;
    region: string;
    locationLabel: string;
    locationSource: string;
    device: DeviceDetails;
}

export interface WallPost {
    id: string;
    alias: string;
    tag: string;
    message: string;
    likes: number;
    createdAt: string;
}

const NOTES_KEY = 'wtfarhan:visitor_notes_v1';
const MUSIC_KEY = 'wtfarhan:music_tracks_v1';
const MOVIES_KEY = 'wtfarhan:movies_v1';
const CHATS_KEY = 'wtfarhan:chat_sessions_v1';
const VISITS_KEY = 'wtfarhan:chat_visits_v1';
const WALL_KEY = 'wtfarhan:secret_wall_v1';

const DEFAULT_TRACKS: MusicTrack[] = [
    {
        id: 'default-track-1',
        title: 'Playlist 01',
        subtitle: 'Spotify playlist',
        url: 'https://spotify.com',
        createdAt: '2026-04-01T00:00:00.000Z',
    },
    {
        id: 'default-track-2',
        title: 'Playlist 02',
        subtitle: 'Spotify playlist',
        url: 'https://spotify.com',
        createdAt: '2026-04-01T00:01:00.000Z',
    },
    {
        id: 'default-track-3',
        title: 'Playlist 03',
        subtitle: 'Spotify playlist',
        url: 'https://spotify.com',
        createdAt: '2026-04-01T00:02:00.000Z',
    },
    {
        id: 'default-track-4',
        title: 'Playlist 04',
        subtitle: 'Spotify playlist',
        url: 'https://spotify.com',
        createdAt: '2026-04-01T00:03:00.000Z',
    },
];

function getUpstashConfig() {
    const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').replace(/\/+$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
    return { url, token };
}

function hasStorage() {
    const { url, token } = getUpstashConfig();
    return Boolean(url && token);
}

async function getJson<T>(key: string, fallback: T): Promise<T> {
    const { url, token } = getUpstashConfig();
    if (!url || !token) return fallback;
    try {
        const res = await fetch(`${url}/get/${encodeURIComponent(key)}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
        });
        if (!res.ok) return fallback;
        const data = await res.json();
        if (typeof data?.result !== 'string' || !data.result) return fallback;
        return JSON.parse(data.result) as T;
    } catch {
        return fallback;
    }
}

async function setJson<T>(key: string, value: T): Promise<boolean> {
    const { url, token } = getUpstashConfig();
    if (!url || !token) return false;
    try {
        const res = await fetch(`${url}/set/${encodeURIComponent(key)}`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(JSON.stringify(value)),
        });
        return res.ok;
    } catch {
        return false;
    }
}

function cleanText(value: unknown, max: number) {
    return typeof value === 'string'
        ? value.replace(/\r\n/g, '\n').trim().slice(0, max)
        : '';
}

function getExpectedAdminToken() {
    const password = process.env.ADMIN_PASSWORD || '';
    if (!password) return '';
    return crypto.createHash('sha256').update(`wtfarhan:${password}`).digest('hex');
}

function isAuthorized(req: NextApiRequest) {
    const expected = getExpectedAdminToken();
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!expected || !token || token.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

function isAllowedSpotifyUrl(raw: string) {
    try {
        const url = new URL(raw);
        if (url.protocol !== 'https:') return false;
        if (url.hostname !== 'spotify.com') return false;
        return /^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show)\/[a-zA-Z0-9]+/.test(url.pathname);
    } catch {
        return false;
    }
}

function isAllowedMovieUrl(raw: string) {
    try {
        const url = new URL(raw);
        if (url.protocol !== 'https:') return false;
        const host = url.hostname.replace(/^www\./, '');
        return host === 'youtube.com' || host === 'youtu.be' || host === 'youtube.com';
    } catch {
        return false;
    }
}

function cleanDevice(raw: unknown): DeviceDetails {
    const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    return {
        deviceName: cleanText(source.deviceName, 120) || 'Unknown Device',
        deviceType: cleanText(source.deviceType, 40) || 'Unknown',
        os: cleanText(source.os, 60) || 'Unknown OS',
        browser: cleanText(source.browser, 60) || 'Unknown Browser',
        screen: cleanText(source.screen, 40) || 'Unknown',
        language: cleanText(source.language, 30) || 'Unknown',
        timezone: cleanText(source.timezone, 80) || 'Unknown',
        userAgent: cleanText(source.userAgent, 320),
    };
}

function firstHeader(req: NextApiRequest, names: string[]) {
    for (const name of names) {
        const value = req.headers[name];
        if (typeof value === 'string' && value.trim()) return value.trim();
        if (Array.isArray(value) && value[0]?.trim()) return value[0].trim();
    }
    return '';
}

function decodeHeader(value: string) {
    if (!value) return '';
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

function getNetworkDetails(req: NextApiRequest) {
    const forwarded = firstHeader(req, ['x-forwarded-for', 'x-real-ip', 'cf-connecting-ip']);
    const ip = forwarded.split(',')[0]?.trim() || req.socket.remoteAddress || 'Unknown';
    const country = decodeHeader(firstHeader(req, ['x-vercel-ip-country', 'cf-ipcountry']));
    const city = decodeHeader(firstHeader(req, ['x-vercel-ip-city']));
    const region = decodeHeader(firstHeader(req, ['x-vercel-ip-country-region']));
    const parts = [city, region, country].filter(Boolean);
    return {
        ip: cleanText(ip, 80) || 'Unknown',
        country: cleanText(country, 80),
        city: cleanText(city, 80),
        region: cleanText(region, 80),
        locationLabel: cleanText(parts.join(', '), 180) || 'Approximate location unavailable',
    };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    const resource = typeof req.query.resource === 'string' ? req.query.resource : '';

    if (resource === 'login') {
        if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
        const expected = getExpectedAdminToken();
        if (!expected) return res.status(503).json({ error: 'ADMIN_PASSWORD is not set in Vercel environment variables.' });
        const password = typeof req.body?.password === 'string' ? req.body.password : '';
        const provided = crypto.createHash('sha256').update(`wtfarhan:${password}`).digest('hex');
        if (!crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) {
            return res.status(401).json({ error: 'Wrong password.' });
        }
        return res.status(200).json({ token: expected });
    }

    if (resource === 'notes') {
        if (req.method === 'POST') {
            if (!hasStorage()) return res.status(503).json({ error: 'Notes storage is not configured yet.' });
            const name = cleanText(req.body?.name, 50) || 'Anonymous';
            const message = cleanText(req.body?.message, 700);
            if (!message) return res.status(400).json({ error: 'Please write a short note first.' });

            const existing = await getJson<VisitorNote[]>(NOTES_KEY, []);
            const note: VisitorNote = {
                id: `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
                name,
                message,
                createdAt: new Date().toISOString(),
            };
            await setJson(NOTES_KEY, [note, ...existing].slice(0, 200));
            return res.status(201).json({ ok: true });
        }

        if (req.method === 'GET') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            if (!hasStorage()) return res.status(200).json({ notes: [], configured: false });
            const notes = await getJson<VisitorNote[]>(NOTES_KEY, []);
            return res.status(200).json({ notes, configured: true });
        }

        if (req.method === 'DELETE') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            const id = cleanText(req.body?.id || req.query.id, 80);
            if (!id) return res.status(400).json({ error: 'Note ID is required.' });
            const existing = await getJson<VisitorNote[]>(NOTES_KEY, []);
            const updated = existing.filter((note) => note.id !== id);
            await setJson(NOTES_KEY, updated);
            return res.status(200).json({ ok: true, notes: updated });
        }

        return res.status(405).json({ error: 'Method not allowed.' });
    }

    if (resource === 'wall') {
        if (req.method === 'GET') {
            if (!hasStorage()) return res.status(200).json({ posts: [], configured: false });
            const posts = await getJson<WallPost[]>(WALL_KEY, []);
            return res.status(200).json({ posts: Array.isArray(posts) ? posts : [], configured: true });
        }

        if (req.method === 'POST') {
            if (!hasStorage()) return res.status(503).json({ error: 'Wall storage is not configured yet.' });
            const alias = cleanText(req.body?.alias, 36) || 'Anonymous';
            const allowedTags = ['Confession', '3AM Thought', 'Random Fact', 'For Farhan'];
            const rawTag = cleanText(req.body?.tag, 24);
            const tag = allowedTags.includes(rawTag) ? rawTag : '3AM Thought';
            const message = cleanText(req.body?.message, 280);
            if (!message) return res.status(400).json({ error: 'Write something first.' });

            const existing = await getJson<WallPost[]>(WALL_KEY, []);
            const post: WallPost = {
                id: `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
                alias,
                tag,
                message,
                likes: 0,
                createdAt: new Date().toISOString(),
            };
            const updated = [post, ...(Array.isArray(existing) ? existing : [])].slice(0, 150);
            await setJson(WALL_KEY, updated);
            return res.status(201).json({ ok: true, post, posts: updated });
        }

        if (req.method === 'PATCH') {
            if (!hasStorage()) return res.status(503).json({ error: 'Wall storage is not configured yet.' });
            const id = cleanText(req.body?.id, 80);
            if (!id) return res.status(400).json({ error: 'Post ID is required.' });
            const existing = await getJson<WallPost[]>(WALL_KEY, []);
            const updated = (Array.isArray(existing) ? existing : []).map((p) =>
                p.id === id ? { ...p, likes: Math.min(9999, (p.likes || 0) + 1) } : p
            );
            await setJson(WALL_KEY, updated);
            return res.status(200).json({ ok: true, posts: updated });
        }

        if (req.method === 'DELETE') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            const id = cleanText(req.body?.id || req.query.id, 80);
            if (!id) return res.status(400).json({ error: 'Post ID is required.' });
            const existing = await getJson<WallPost[]>(WALL_KEY, []);
            const updated = (Array.isArray(existing) ? existing : []).filter((p) => p.id !== id);
            await setJson(WALL_KEY, updated);
            return res.status(200).json({ ok: true, posts: updated });
        }

        return res.status(405).json({ error: 'Method not allowed.' });
    }

    if (resource === 'music') {
        if (req.method === 'GET') {
            if (!hasStorage()) return res.status(200).json({ tracks: DEFAULT_TRACKS, configured: false });
            const stored = await getJson<MusicTrack[] | null>(MUSIC_KEY, null);
            const tracks = Array.isArray(stored) ? stored : DEFAULT_TRACKS;
            return res.status(200).json({ tracks, configured: true });
        }

        if (req.method === 'POST') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            if (!hasStorage()) return res.status(503).json({ error: 'Music storage is not configured yet.' });
            const title = cleanText(req.body?.title, 90);
            const subtitle = cleanText(req.body?.subtitle, 90) || 'Spotify pick';
            const url = cleanText(req.body?.url, 400);
            if (!title) return res.status(400).json({ error: 'Please enter a track or playlist title.' });
            if (!isAllowedSpotifyUrl(url)) return res.status(400).json({ error: 'Please paste a valid https://spotify.com... link.' });

            const stored = await getJson<MusicTrack[] | null>(MUSIC_KEY, null);
            const existing = Array.isArray(stored) ? stored : DEFAULT_TRACKS;
            const track: MusicTrack = {
                id: `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
                title,
                subtitle,
                url,
                createdAt: new Date().toISOString(),
            };
            const updated = [track, ...existing].slice(0, 60);
            await setJson(MUSIC_KEY, updated);
            return res.status(201).json({ ok: true, tracks: updated });
        }

        if (req.method === 'DELETE') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            const id = cleanText(req.body?.id || req.query.id, 80);
            if (!id) return res.status(400).json({ error: 'Track ID is required.' });
            const stored = await getJson<MusicTrack[] | null>(MUSIC_KEY, null);
            const existing = Array.isArray(stored) ? stored : DEFAULT_TRACKS;
            const updated = existing.filter((track) => track.id !== id);
            await setJson(MUSIC_KEY, updated);
            return res.status(200).json({ ok: true, tracks: updated });
        }

        return res.status(405).json({ error: 'Method not allowed.' });
    }

    if (resource === 'movies') {
        if (req.method === 'GET') {
            if (!hasStorage()) return res.status(200).json({ movies: [], configured: false });
            const movies = await getJson<MovieItem[]>(MOVIES_KEY, []);
            return res.status(200).json({ movies: Array.isArray(movies) ? movies : [], configured: true });
        }

        if (req.method === 'POST') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            if (!hasStorage()) return res.status(503).json({ error: 'Movies storage is not configured yet.' });
            const title = cleanText(req.body?.title, 100);
            const subtitle = cleanText(req.body?.subtitle, 90) || 'Movie pick';
            const url = cleanText(req.body?.url, 400);
            if (!title) return res.status(400).json({ error: 'Please enter a movie title.' });
            if (!isAllowedMovieUrl(url)) return res.status(400).json({ error: 'Please paste a valid YouTube movie or trailer link.' });

            const movies = await getJson<MovieItem[]>(MOVIES_KEY, []);
            const movie: MovieItem = {
                id: `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
                title,
                subtitle,
                url,
                createdAt: new Date().toISOString(),
            };
            const updated = [movie, ...(Array.isArray(movies) ? movies : [])].slice(0, 60);
            await setJson(MOVIES_KEY, updated);
            return res.status(201).json({ ok: true, movies: updated });
        }

        if (req.method === 'DELETE') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            const id = cleanText(req.body?.id || req.query.id, 80);
            if (!id) return res.status(400).json({ error: 'Movie ID is required.' });
            const movies = await getJson<MovieItem[]>(MOVIES_KEY, []);
            const updated = (Array.isArray(movies) ? movies : []).filter((movie) => movie.id !== id);
            await setJson(MOVIES_KEY, updated);
            return res.status(200).json({ ok: true, movies: updated });
        }

        return res.status(405).json({ error: 'Method not allowed.' });
    }

    if (resource === 'chat') {
        if (req.method === 'POST') {
            if (!hasStorage()) return res.status(200).json({ ok: false, configured: false });
            const sessionId = cleanText(req.body?.sessionId, 80);
            if (!sessionId) return res.status(400).json({ error: 'Session ID is required.' });
            const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
            const messages: ChatTurn[] = rawMessages
                .filter((m: unknown): m is { role?: unknown; content?: unknown } => Boolean(m && typeof m === 'object'))
                .map((m) => ({
                    role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
                    content: cleanText(m.content, 1500),
                }))
                .filter((m) => Boolean(m.content))
                .slice(-30);

            if (!messages.length) return res.status(200).json({ ok: true });

            const device = cleanDevice(req.body?.device);
            const sessions = await getJson<ChatSessionRecord[]>(CHATS_KEY, []);
            const existing = sessions.find((s) => s.id === sessionId);
            const firstUserMessage = messages.find((m) => m.role === 'user')?.content || 'Chat started';
            const now = new Date().toISOString();
            const record: ChatSessionRecord = {
                id: sessionId,
                startedAt: existing?.startedAt || now,
                updatedAt: now,
                firstQuestion: existing?.firstQuestion || firstUserMessage.slice(0, 120),
                device: device.deviceName !== 'Unknown Device' ? device : existing?.device || device,
                messages,
            };
            const updated = [record, ...sessions.filter((s) => s.id !== sessionId)].slice(0, 120);
            await setJson(CHATS_KEY, updated);
            return res.status(200).json({ ok: true });
        }

        if (req.method === 'GET') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            if (!hasStorage()) return res.status(200).json({ sessions: [], configured: false });
            const sessions = await getJson<ChatSessionRecord[]>(CHATS_KEY, []);
            return res.status(200).json({ sessions, configured: true });
        }

        if (req.method === 'DELETE') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            const id = cleanText(req.body?.id || req.query.id, 80);
            if (!id) return res.status(400).json({ error: 'Session ID is required.' });
            const sessions = await getJson<ChatSessionRecord[]>(CHATS_KEY, []);
            const updated = sessions.filter((s) => s.id !== id);
            await setJson(CHATS_KEY, updated);
            return res.status(200).json({ ok: true, sessions: updated });
        }

        return res.status(405).json({ error: 'Method not allowed.' });
    }

    if (resource === 'visits') {
        if (req.method === 'POST') {
            if (!hasStorage()) return res.status(503).json({ error: 'Visit storage is not configured yet.' });
            const device = cleanDevice(req.body?.device);
            const network = getNetworkDetails(req);
            const browserLocation = cleanText(req.body?.browserLocation, 140);
            const locationSource = browserLocation
                ? 'Device location permission'
                : network.locationLabel !== 'Approximate location unavailable'
                ? 'Network / IP region'
                : 'Unavailable';
            const visits = await getJson<VisitStartRecord[]>(VISITS_KEY, []);
            const visit: VisitStartRecord = {
                id: `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
                visitedAt: new Date().toISOString(),
                ip: network.ip,
                country: network.country,
                city: network.city,
                region: network.region,
                locationLabel: browserLocation || network.locationLabel,
                locationSource,
                device,
            };
            const updated = [visit, ...(Array.isArray(visits) ? visits : [])].slice(0, 150);
            await setJson(VISITS_KEY, updated);
            return res.status(201).json({ ok: true, visit });
        }

        if (req.method === 'GET') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            if (!hasStorage()) return res.status(200).json({ visits: [], configured: false });
            const visits = await getJson<VisitStartRecord[]>(VISITS_KEY, []);
            return res.status(200).json({ visits: Array.isArray(visits) ? visits : [], configured: true });
        }

        if (req.method === 'DELETE') {
            if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized.' });
            const id = cleanText(req.body?.id || req.query.id, 80);
            if (!id) return res.status(400).json({ error: 'Visit ID is required.' });
            const visits = await getJson<VisitStartRecord[]>(VISITS_KEY, []);
            const updated = (Array.isArray(visits) ? visits : []).filter((visit) => visit.id !== id);
            await setJson(VISITS_KEY, updated);
            return res.status(200).json({ ok: true, visits: updated });
        }

        return res.status(405).json({ error: 'Method not allowed.' });
    }

    return res.status(404).json({ error: 'Unknown resource.' });
}
