import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Heart, Send } from 'lucide-react';

interface WallPost {
  id: string;
  alias: string;
  tag: string;
  message: string;
  likes: number;
  createdAt: string;
  country?: string;
  timeZone?: string;
}

const VIBE_TAGS = ['Confession', '3AM Thought', 'Random Fact', 'For Farhan'];
const LIKED_STORAGE_KEY = 'wtfarhan_wall_liked_v1';
const PAGE_SIZE = 24; // keeps the page light on phones
const TILTS = [-2.5, 1.5, -1, 2.5, -1.8, 0.8];

async function callWallApi(httpMethod: string, path: string, body: Record<string, unknown> = {}) {
  const res = await fetch('/api/backend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ httpMethod, path, body }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

// Old posts have no country or time zone, so they show the date only.
function formatStamp(post: WallPost) {
  const date = new Date(post.createdAt);
  if (Number.isNaN(date.getTime())) return '';
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  if (post.timeZone) {
    options.hour = 'numeric';
    options.minute = '2-digit';
    options.timeZone = post.timeZone;
  }
  let text = '';
  try {
    text = date.toLocaleString('en-US', options);
  } catch {
    delete options.timeZone;
    text = date.toLocaleString('en-US', options);
  }
  return post.country ? `${post.country} · ${text}` : text;
}

// The same post always gets the same tilt.
function tiltFor(id: string) {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return TILTS[sum % TILTS.length];
}

export default function SecretWallPage() {
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [alias, setAlias] = useState('');
  const [tag, setTag] = useState(VIBE_TAGS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [newId, setNewId] = useState('');

  useEffect(() => {
    try {
      const savedLikes = JSON.parse(window.localStorage.getItem(LIKED_STORAGE_KEY) || '[]');
      if (Array.isArray(savedLikes)) setLikedIds(savedLikes);
    } catch {
      // Ignore storage errors
    }

    callWallApi('GET', '/api/wall')
      .then((data) => {
        if (Array.isArray(data.posts)) setPosts(data.posts);
      })
      .catch(() => setError('Could not load the wall right now.'))
      .finally(() => setLoading(false));
  }, []);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError('');
    try {
      const data = await callWallApi('POST', '/api/wall', {
        alias: alias.trim() || 'Anonymous',
        tag,
        message: trimmed,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      if (Array.isArray(data.posts)) setPosts(data.posts);
      setNewId(data.post?.id || '');
      setMessage('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.message || 'Could not post right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReact = async (id: string) => {
    if (likedIds.includes(id)) return;

    const nextLiked = [...likedIds, id];
    setLikedIds(nextLiked);
    try {
      window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(nextLiked));
    } catch {
      // Ignore
    }

    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, likes: (p.likes || 0) + 1 } : p)));

    try {
      const data = await callWallApi('PATCH', '/api/wall', { id });
      if (Array.isArray(data.posts)) setPosts(data.posts);
    } catch {
      // Keep optimistic count
    }
  };

  return (
    <>
      <Head>
        <title>Secret Wall — FARHAN</title>
        <meta name="description" content="Leave an anonymous thought on Farhan's wall." />
      </Head>

      <main className="wall-page">
        <section className="brick-wall">
          <Link href="/" className="wall-back">
            <ArrowLeft size={16} /> Back
          </Link>
          <h1 className="wall-title">SECRET WALL</h1>

          {loading ? (
            <p className="wall-info">Loading wall...</p>
          ) : posts.length === 0 ? (
            <p className="wall-info">The wall is empty. Pin the first note.</p>
          ) : (
            <div className="wall-notes">
              {posts.slice(0, visible).map((post) => {
                const isLiked = likedIds.includes(post.id);
                return (
                  <article
                    key={post.id}
                    className={post.id === newId ? 'paper is-new' : 'paper'}
                    style={{ transform: `rotate(${tiltFor(post.id)}deg)` }}
                  >
                    <span className="pin" aria-hidden="true">
                      📍
                    </span>
                    <span className="paper-tag">{post.tag}</span>
                    <p className="paper-text">{post.message}</p>
                    <div className="paper-row">
                      <span>— {post.alias}</span>
                      <button
                        type="button"
                        className="paper-like"
                        onClick={() => handleReact(post.id)}
                        aria-label="Like this note"
                      >
                        <Heart size={14} fill={isLiked ? '#d6336c' : 'none'} color="#d6336c" />
                        {post.likes || 0}
                      </button>
                    </div>
                    <time className="paper-time">{formatStamp(post)}</time>
                  </article>
                );
              })}
            </div>
          )}

          {posts.length > visible && (
            <button type="button" className="wall-more" onClick={() => setVisible(visible + PAGE_SIZE)}>
              Show more notes
            </button>
          )}
        </section>

        <form className="wall-form" onSubmit={handlePost}>
          <div className="wall-tags">
            {VIBE_TAGS.map((item) => (
              <button
                key={item}
                type="button"
                className={tag === item ? 'wall-tag is-active' : 'wall-tag'}
                onClick={() => setTag(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <input
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="Alias (optional)"
            maxLength={36}
          />
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write something honest before you leave..."
            rows={3}
            maxLength={280}
            required
          />
          <div className="wall-send">
            <span>{message.length}/280 • Public &amp; permanent</span>
            <button type="submit" className="primary" disabled={submitting || !message.trim()}>
              {submitting ? 'Pinning...' : 'Pin to Wall'} <Send size={15} />
            </button>
          </div>
          {error && <p className="wall-error">{error}</p>}
        </form>
      </main>

      <style jsx global>{`
        .wall-page {
          position: relative;
          width: 100%;
        }
        .brick-wall {
          min-height: 100vh;
          min-height: 100svh;
          padding: 22px 18px 48px;
          background-color: #8f3b2a;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60'%3E%3Crect width='120' height='60' fill='%23c9b8a6'/%3E%3Cg fill='%239c432f'%3E%3Crect x='2' y='2' width='56' height='26' rx='2'/%3E%3Crect x='-28' y='32' width='56' height='26' rx='2'/%3E%3Crect x='92' y='32' width='56' height='26' rx='2'/%3E%3C/g%3E%3Cg fill='%23883726'%3E%3Crect x='62' y='2' width='56' height='26' rx='2'/%3E%3Crect x='32' y='32' width='56' height='26' rx='2'/%3E%3C/g%3E%3C/svg%3E");
          box-shadow: inset 0 0 90px rgba(0, 0, 0, 0.55);
        }
        .wall-back {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(11, 12, 16, 0.8);
          font-size: 13px;
        }
        .wall-title {
          margin: 18px 0 30px;
          text-align: center;
          color: #fff;
          font-size: clamp(34px, 9vw, 70px);
          text-shadow: 0 4px 0 rgba(0, 0, 0, 0.45);
        }
        .wall-info {
          width: max-content;
          max-width: 100%;
          margin: 60px auto;
          padding: 12px 18px;
          border-radius: 12px;
          background: rgba(11, 12, 16, 0.8);
          text-align: center;
        }
        .wall-notes {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
          gap: 34px 22px;
          max-width: 1180px;
          margin: 0 auto;
          align-items: start;
        }
        .paper {
          position: relative;
          padding: 30px 18px 14px;
          background: #fdfcf7;
          color: #222;
          border-radius: 3px;
          box-shadow: 0 10px 18px rgba(0, 0, 0, 0.4);
        }
        .pin {
          position: absolute;
          top: -14px;
          left: 50%;
          margin-left: -13px;
          font-size: 26px;
        }
        .paper-tag {
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
          text-transform: uppercase;
          color: #8f3b2a;
        }
        .paper-text {
          margin: 10px 0 16px;
          font-size: 16px;
          line-height: 1.55;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        .paper-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          font-size: 13px;
          font-weight: 700;
          overflow-wrap: anywhere;
        }
        .paper-like {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 1px solid #ddd8cc;
          border-radius: 999px;
          background: #fff;
          color: #222;
          padding: 5px 10px;
          cursor: pointer;
        }
        .paper-time {
          display: block;
          margin-top: 10px;
          padding-top: 8px;
          border-top: 1px dashed #d5cfc0;
          font-size: 11px;
          color: #77736a;
        }
        .paper.is-new {
          animation: pin-drop 0.6s ease-out;
        }
        .paper.is-new .pin {
          animation: pin-stab 0.5s 0.4s ease-out backwards;
        }
        @keyframes pin-drop {
          from {
            opacity: 0;
            scale: 1.35;
          }
          to {
            opacity: 1;
            scale: 1;
          }
        }
        @keyframes pin-stab {
          from {
            opacity: 0;
            translate: 0 -28px;
          }
          to {
            opacity: 1;
            translate: 0 0;
          }
        }
        .wall-more {
          display: block;
          margin: 36px auto 0;
          padding: 11px 20px;
          border: 0;
          border-radius: 999px;
          background: #fdfcf7;
          color: #222;
          font-weight: 700;
          cursor: pointer;
        }
        .wall-form {
          display: grid;
          gap: 14px;
          max-width: 700px;
          margin: 0 auto;
          padding: 28px 18px 110px;
        }
        .wall-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .wall-tag {
          padding: 8px 13px;
          border-radius: 999px;
          border: 1px solid #2c2e3c;
          background: #101117;
          color: #9c9ea9;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .wall-tag.is-active {
          border-color: #b7e578;
          color: #b7e578;
        }
        .wall-form input,
        .wall-form textarea {
          width: 100%;
          border: 1px solid #2c2e3c;
          border-radius: 14px;
          background: #090a0e;
          color: #f3f1ec;
          padding: 13px 15px;
          font-family: inherit;
          font-size: 16px;
        }
        .wall-send {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          color: #9c9ea9;
          font-size: 12px;
        }
        .wall-send button {
          border: 0;
          cursor: pointer;
        }
        .wall-send button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .wall-error {
          margin: 0;
          color: #f87171;
          font-size: 13px;
        }
        @media (prefers-reduced-motion: reduce) {
          .paper.is-new,
          .paper.is-new .pin {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}
