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
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        api.get('/api/movies')
            .then(response => {
                const items = (response.data.items || []) as Movie[];
                setMovies(items);
                setSelected(items[0] || null);
            })
            .catch(() => setErrorMsg('Could not load On Repeat right now.'))
            .finally(() => setLoading(false));
    }, []);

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
                                <div style={{ margin: '12px 0', borderRadius: '14px', border: '1px solid rgba(183, 229, 120, 0.25)', background: 'rgba(183, 229, 120, 0.05)', padding: '12px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '0.85rem', opacity: 0.85 }}>
                                        <Volume2 size={16} color="#b7e578" />
                                        <span>Compact Audio Bar · Tap play below</span>
                                    </div>
                                    <div style={{ width: '100%', height: '56px', overflow: 'hidden', borderRadius: '10px', background: '#000' }}>
                                        <iframe
                                            key={`${selected.id}-audio`}
                                            title={selected.title}
                                            src={`https://${ytHost}/embed/${selected.youtubeId}?playsinline=1&rel=0&modestbranding=1`}
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            style={{ width: '100%', height: '240px', marginTop: '-184px', border: 0, display: 'block' }}
                                        />
                                    </div>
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
                                    onClick={() => setSelected(movie)}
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
