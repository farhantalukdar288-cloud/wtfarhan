import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import AudioBeatSync from '../components/components/AudioBeatSync';

type Movie = {
  id: string;
  title: string;
  youtubeUrl: string;
  youtubeId: string;
  audioOnly?: boolean;
  createdAt: string;
};

export default function MoviesPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [current, setCurrent] = useState<Movie | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/backend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ httpMethod: 'GET', path: '/api/movies', body: {} }),
    })
      .then((res) => res.json())
      .then((data) => {
        const list = data.items || data.movies || [];
        setMovies(list);
        if (list.length > 0) {
          setCurrent(list[0]);
          setIsPlayingAudio(false);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleSelect(movie: Movie) {
    setCurrent(movie);
    setIsPlayingAudio(Boolean(movie.audioOnly));
  }

  return (
    <>
      <Head>
        <title>On Repeat | FARHAN</title>
        <meta
          name="description"
          content="Videos, trailers, edits, and things Farhan keeps rewatching."
        />
      </Head>

      <main className="site">
        <nav className="nav">
          <Link href="/" className="brand">
            F<span>•</span>
          </Link>

          <div className="nav-links">
            <Link href="/about">About</Link>
            <Link href="/interests">Interests</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </nav>

        <section className="playlist-page">
          <Link href="/interests" className="back-link">
            ← Back to interests
          </Link>

          <div className="eyebrow">06.2 · MOVIES & VIDEOS</div>
          <h1>
            On <span className="accent">Repeat.</span>
          </h1>
          <p className="lead">
            Trailers, movie clips, edits, and videos I keep coming back to.
          </p>

          {loading ? (
            <div className="playlist-empty">
              <p>Loading videos…</p>
            </div>
          ) : movies.length === 0 ? (
            <div className="playlist-empty">
              <p>No videos have been added yet.</p>
            </div>
          ) : (
            <div className="playlist-shell">
              {current && (
                <div className="player-card">
                  <div className="player-label">
                    {current.audioOnly ? 'NOW PLAYING · AUDIO ONLY' : 'NOW PLAYING'}
                  </div>
                  <div className="player-title">{current.title}</div>

                  {current.audioOnly ? (
                    <div
                      style={{
                        marginTop: '14px',
                        padding: '22px 18px',
                        borderRadius: '14px',
                        border: '1px solid rgba(183, 229, 120, 0.25)',
                        background: 'rgba(183, 229, 120, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span
                          style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: isPlayingAudio ? '#b7e578' : 'rgba(255,255,255,0.35)',
                            boxShadow: isPlayingAudio ? '0 0 12px #b7e578' : 'none',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                            {isPlayingAudio ? 'Sound playing…' : 'Sound paused'}
                          </div>
                          <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                            Video hidden · Tap button to {isPlayingAudio ? 'pause' : 'listen'}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="primary"
                        onClick={() => setIsPlayingAudio((prev) => !prev)}
                        style={{ flexShrink: 0 }}
                      >
                        {isPlayingAudio ? 'Pause' : 'Play Sound'}
                      </button>

                      {isPlayingAudio && (
                        <iframe
                          key={`${current.id}-audio`}
                          src={
                            'https://' +
                            'youtube.com' +
                            '/embed/' +
                            current.youtubeId +
                            '?autoplay=1&playsinline=1'
                          }
                          title={current.title}
                          allow="autoplay; encrypted-media"
                          style={{
                            position: 'absolute',
                            width: 0,
                            height: 0,
                            border: 0,
                            opacity: 0,
                            pointerEvents: 'none',
                          }}
                        />
                      )}
                    </div>
                  ) : (
                    <div className="video-frame">
                      <iframe
                        key={current.id}
                        src={
                          'https://' +
                          'youtube.com' +
                          '/embed/' +
                          current.youtubeId +
                          '?rel=0'
                        }
                        title={current.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="track-list-wrap">
                <div className="track-list-head">
                  <span>ON REPEAT QUEUE</span>
                  <span>{movies.length} items</span>
                </div>

                <div className="track-list">
                  {movies.map((movie, index) => {
                    const active = current?.id === movie.id;

                    return (
                      <button
                        key={movie.id}
                        type="button"
                        className={`track-row ${active ? 'active' : ''}`}
                        onClick={() => handleSelect(movie)}
                      >
                        <span className="track-num">
                          {active ? '▶' : String(index + 1).padStart(2, '0')}
                        </span>

                        <span className="track-info">
                          <strong>{movie.title}</strong>
                          <small>{movie.audioOnly ? 'YouTube · Audio Only' : 'YouTube'}</small>
                        </span>

                        <span className="track-open">
                          {active ? 'Playing' : 'Play'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        <AudioBeatSync />
      </main>
    </>
  );
}
