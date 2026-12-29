import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Heart, Send, Trash2 } from 'lucide-react';

interface WallPost {
  id: string;
  alias: string;
  tag: string;
  message: string;
  likes: number;
  createdAt: string;
}

const VIBE_TAGS = ['Confession', '3AM Thought', 'Random Fact', 'For Farhan'];
const LIKED_STORAGE_KEY = 'wtfarhan_wall_liked_v1';

async function callWallApi(httpMethod: string, path: string, body: Record<string, unknown> = {}) {
  const res = await fetch('/api/backend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ httpMethod, path, body }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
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
  const [adminPassword, setAdminPassword] = useState('');

  useEffect(() => {
    try {
      // Check common localStorage keys used by admin-notes page
      const savedPass =
        window.localStorage.getItem('farhan_admin_password') ||
        window.localStorage.getItem('admin_password') ||
        window.sessionStorage.getItem('farhan_admin_password') ||
        '';
      setAdminPassword(savedPass);

      const savedLikes = JSON.parse(window.localStorage.getItem(LIKED_STORAGE_KEY) || '[]');
      if (Array.isArray(savedLikes)) setLikedIds(savedLikes);
    } catch {
      // Ignore storage errors
    }

    callWallApi('GET', '/api/wall')
      .then((data) => {
        if (Array.isArray(data.posts)) {
          setPosts(data.posts);
        }
      })
      .catch(() => {})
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
      });
      if (Array.isArray(data.posts)) {
        setPosts(data.posts);
      }
      setMessage('');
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

    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, likes: (p.likes || 0) + 1 } : p))
    );

    try {
      const data = await callWallApi('PATCH', '/api/wall', { id });
      if (Array.isArray(data.posts)) {
        setPosts(data.posts);
      }
    } catch {
      // Keep optimistic count
    }
  };

  const handleDelete = async (id: string) => {
    const pass = adminPassword || window.prompt('Enter admin password to delete:') || '';
    if (!pass) return;
    try {
      await callWallApi('DELETE', `/api/wall/${id}`, { password: pass });
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err?.message || 'Wrong password');
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <>
      <Head>
        <title>Secret Wall — FARHAN</title>
        <meta name="description" content="Leave an anonymous thought on Farhan's wall." />
      </Head>

      <main className="site">
        <div style={{ paddingTop: '28px' }}>
          <Link href="/" className="back-link" style={{ marginBottom: 0 }}>
            <ArrowLeft size={16} /> Back
          </Link>
        </div>

        <section style={{ padding: '44px 0 68px', maxWidth: '880px', width: '100%', margin: '0 auto' }}>
          <span
            style={{
              display: 'inline-block',
              color: '#b7e578',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '2.4px',
              marginBottom: '12px',
            }}
          >
            SHARED ARCHIVE WALL
          </span>

          <h1
            style={{
              fontSize: 'clamp(40px, 7vw, 72px)',
              lineHeight: 0.98,
              letterSpacing: '-3px',
              margin: '0 0 14px',
            }}
          >
            SECRET <em style={{ fontStyle: 'normal', color: '#b7e578' }}>WALL</em>
          </h1>

          <p style={{ color: '#9c9ea9', fontSize: '16px', lineHeight: 1.6, margin: '0 0 32px' }}>
            Drop an anonymous note, confession, or 3AM thought. Everyone who visits after you will see it here.
          </p>

          <form
            onSubmit={handlePost}
            style={{
              padding: '24px',
              borderRadius: '24px',
              border: '1px solid #2b2d3b',
              background: 'linear-gradient(155deg, #151721, #0e0f15)',
              display: 'grid',
              gap: '16px',
              marginBottom: '36px',
            }}
          >
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {VIBE_TAGS.map((item) => {
                const active = tag === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTag(item)}
                    style={{
                      padding: '7px 13px',
                      borderRadius: '999px',
                      border: active ? '1px solid #b7e578' : '1px solid #2c2e3c',
                      background: active ? 'rgba(183, 229, 120, 0.14)' : '#101117',
                      color: active ? '#b7e578' : '#9c9ea9',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {item}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="Alias (optional — defaults to Anonymous)"
              maxLength={36}
              style={{
                width: '100%',
                border: '1px solid #2c2e3c',
                borderRadius: '14px',
                background: '#090a0e',
                color: '#f3f1ec',
                padding: '12px 15px',
                fontSize: '14px',
                outline: 'none',
              }}
            />

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write something honest before you leave..."
              rows={3}
              maxLength={280}
              required
              style={{
                width: '100%',
                border: '1px solid #2c2e3c',
                borderRadius: '14px',
                background: '#090a0e',
                color: '#f3f1ec',
                padding: '13px 15px',
                fontSize: '15px',
                outline: 'none',
                resize: 'vertical',
                fontFamily: 'inherit',
              }}
            />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <span style={{ color: '#6f717f', fontSize: '11px' }}>
                {message.length}/280 • Public & permanent
              </span>

              <button
                type="submit"
                disabled={submitting || !message.trim()}
                className="primary"
                style={{
                  border: 0,
                  cursor: submitting || !message.trim() ? 'not-allowed' : 'pointer',
                  opacity: submitting || !message.trim() ? 0.5 : 1,
                  padding: '12px 20px',
                  fontSize: '14px',
                }}
              >
                {submitting ? 'Posting...' : 'Pin to Wall'} <Send size={15} />
              </button>
            </div>

            {error && (
              <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{error}</p>
            )}
          </form>

          {loading ? (
            <p style={{ color: '#9c9ea9', textAlign: 'center', padding: '32px 0', fontSize: '14px' }}>
              Loading wall...
            </p>
          ) : posts.length === 0 ? (
            <div
              style={{
                padding: '44px 24px',
                borderRadius: '24px',
                border: '1px dashed #323442',
                background: 'rgba(19, 20, 27, 0.55)',
                textAlign: 'center',
              }}
            >
              <p
                style={{
                  color: '#f3f1ec',
                  fontSize: 'clamp(17px, 4vw, 21px)',
                  fontWeight: 600,
                  lineHeight: 1.5,
                  margin: 0,
                }}
              >
                “No one has ever visited this site ’cause it’s mine — so be the first one.”
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '16px',
              }}
            >
              {posts.map((post) => {
                const isLiked = likedIds.includes(post.id);
                return (
                  <article
                    key={post.id}
                    style={{
                      padding: '22px',
                      borderRadius: '22px',
                      border: '1px solid #252733',
                      background: '#13141b',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '16px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' }}>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 800,
                            letterSpacing: '1.4px',
                            color: '#b7e578',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            background: 'rgba(183, 229, 120, 0.1)',
                          }}
                        >
                          {post.tag}
                        </span>
                        <span style={{ color: '#6f717f', fontSize: '11px' }}>
                          {formatDate(post.createdAt)}
                        </span>
                      </div>

                      <p
                        style={{
                          color: '#f3f1ec',
                          fontSize: '15px',
                          lineHeight: 1.6,
                          margin: 0,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                        }}
                      >
                        {post.message}
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '12px',
                        borderTop: '1px solid #252733',
                      }}
                    >
                      <span style={{ color: '#9c9ea9', fontSize: '12px', fontWeight: 600 }}>
                        — {post.alias}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleReact(post.id)}
                          aria-label="React to note"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 11px',
                            borderRadius: '999px',
                            border: isLiked ? '1px solid rgba(183, 229, 120, 0.5)' : '1px solid #2c2e3c',
                            background: isLiked ? 'rgba(183, 229, 120, 0.12)' : '#0e0f14',
                            color: isLiked ? '#b7e578' : '#9c9ea9',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: isLiked ? 'default' : 'pointer',
                          }}
                        >
                          <Heart size={13} fill={isLiked ? '#b7e578' : 'none'} />
                          {post.likes || 0}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(post.id)}
                          aria-label="Delete post (Admin)"
                          title="Admin Delete"
                          style={{
                            display: 'grid',
                            placeItems: 'center',
                            width: '30px',
                            height: '30px',
                            borderRadius: '999px',
                            border: '1px solid #2c2e3c',
                            background: '#0e0f14',
                            color: '#6f717f',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer>
          <span>© 2026 FARHAN</span>
          <span>Made for my world.</span>
        </footer>
      </main>
    </>
  );
}
