import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Clapperboard, ExternalLink, Play, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@appdeploy/client';
import AudioBeatSync from '../components/components/AudioBeatSync';

type Movie = {
    id: string;
    title: string;
    youtubeId: string;
    youtubeUrl: string;
    audioOnly?: boolean;
    createdAt: string;
};

export default function Movies() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [selected, setSelected] = useState<Movie | null>(null);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        api.get('/api/movies')
            .then(response => {
                const items = (response.data.items || []) as Movie[];
                setMovies(items);
                setSelected(items[0] || null);
                setIsPlayingAudio(false);
            })
            .catch(() => setErrorMsg('Could not load On Repeat right now.'))
            .finally(() => setLoading(false));
    }, []);

    function handleSelect(movie: Movie) {
        setSelected(movie);
        setIsPlayingAudio(false);
    }

    const ytHost = ['www', 'youtube', 'com'].join('.');

    return (
        <>
            <Head>
                <title>On Repeat — FARHAN</title>
                <meta name="description" content="YouTube songs and videos collected in Farhan's On Repeat section." />
                <link rel="manifest" href="/manifest.json" />
            </Head>
            <main className="site movies-page">
                <nav className="nav">
                    <Link href="/" className="brand">F<span>•</span></Link>
                    <div className="navlinks">
                        <Link href="/about">About</Link>
                        <Link href="/contact">Contact</Link>
                        <Link href="/socials">Socials</Link>
                    </div>
                </nav>
                <section className="movies-hero">
                    <Link href="/interests" className="back-link"><ArrowLeft size={15} /> Back to Interest & More</Link>
                    <div className="movies-mark"><Clapperboard size={24} /></div>
                    <span className="movies-label">YOUTUBE · SONGS & CLIPS</span>
                    <h1>On <em>Repeat.</em></h1>
                    <p>YouTube songs and videos on heavy rotation. Watch through YouTube’s official player.</p>
                    <AudioBeatSync />
                </section>
                {loading ? (
                    <section className="movies-empty"><Clapperboard size={22} /><span>Loading videos…</span></section>
                ) : errorMsg ? (
                    <section className="movies-empty"><Clapperboard size={22} /><span>{errorMsg}</span></section>
                ) : !movies.length ? (
                    <section className="movies-empty"><Clapperboard size={22} /><span>No videos added yet.</span></section>
                ) : (
                    <section className="movies-content">
                        <article className="movie-feature beat-pulse">
                            <div className="movie-feature-head">
                                <span>{selected?.audioOnly ? 'NOW PLAYING · AUDIO ONLY' : 'NOW PLAYING'}</span>
                                <strong>{selected?.title || 'YouTube video'}</strong>
                            </div>
                            {selected && selected.audioOnly ? (
                                <div style={{ padding: '24px 18px', borderRadius: '14px', border: '1px solid rgba(183, 229, 120, 0.25)', background: 'rgba(183, 229, 120, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', margin: '12px 0' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <Volume2 size={20} color="#b7e578" />
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{isPlayingAudio ? 'Sound ready · Tap again to stop' : 'Tap Play Sound'}</div>
                                            <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>Video hidden · Audio mode</div>
                                        </div>
                                    </div>
                                    <div style={{ position: 'relative', display: 'inline-block', overflow: 'hidden', borderRadius: '999px' }} onClick={() => setIsPlayingAudio(true)}>
                                        <button type="button" className="primary" onClick={() => setIsPlayingAudio(prev => !prev)}>
                                            {isPlayingAudio ? 'Stop' : 'Play Sound'}
                                        </button>
                                        {!isPlayingAudio && (
                                            <iframe
                                                key={`${selected.id}-audio-tap`}
                                                title={selected.title}
                                                src={`https://${ytHost}/embed/${selected.youtubeId}?playsinline=1&rel=0`}
                                                allow="autoplay; encrypted-media"
                                                style={{
                                                    position: 'absolute',
                                                    inset: 0,
                                                    width: '100%',
                                                    height: '100%',
                                                    border: 0,
                                                    opacity: 0.01,
                                                    cursor: 'pointer',
                                                }}
                                            />
                                        )}
                                    </div>
                                    {isPlayingAudio && (
                                        <iframe
                                            key={`${selected.id}-audio-active`}
                                            title={selected.title}
                                            src={`https://${ytHost}/embed/${selected.youtubeId}?autoplay=1&playsinline=1&loop=1&playlist=${selected.youtubeId}`}
                                            allow="autoplay; encrypted-media"
                                            style={{
                                                position: 'fixed',
                                                bottom: 0,
                                                right: 0,
                                                width: '200px',
                                                height: '200px',
                                                border: 0,
                                                opacity: 0.01,
                                                pointerEvents: 'none',
                                            }}
                                        />
                                    )}
                                </div>
                            ) : selected && (
                                <div className="movie-embed-wrap">
                                    <iframe
                                        className="movie-embed"
                                        title={selected.title}
                                        src={`https://${ytHost}/embed/${selected.youtubeId}`}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                        referrerPolicy="strict-origin-when-cross-origin"
                                        allowFullScreen
                                        loading="lazy"
                                    />
                                </div>
                            )}
                            {selected && <a className="movie-open-link" href={selected.youtubeUrl} target="_blank" rel="noreferrer">Open on YouTube <ExternalLink size={14} /></a>}
                        </article>
                        <div className="movie-list">
                            <div className="movie-list-head"><span>ON REPEAT QUEUE</span><span>{movies.length}</span></div>
                            {movies.map((movie, index) => (
                                <button
                                    type="button"
                                    className={`movie-list-item beat-pulse ${selected?.id === movie.id ? 'active' : ''}`}
                                    key={movie.id}
                                    onClick={() => handleSelect(movie)}
                                >
                                    <span className="movie-index">{String(index + 1).padStart(2, '0')}</span>
                                    <span className="movie-list-copy"><strong>{movie.title}</strong><small>{movie.audioOnly ? 'YouTube · Audio Only' : 'YouTube'}</small></span>
                                    <span className="movie-play"><Play size={15} fill="currentColor" /></span>
                                </button>
                            ))}
                            <p className="movie-note">Videos are embedded from YouTube. Playback availability depends on the video owner and YouTube.</p>
                        </div>
                    </section>
                )}
                <footer><span>© 2026 FARHAN</span><span>My little collection.</span></footer>
            </main>
        </>
    );
}
