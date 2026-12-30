import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Clapperboard, ExternalLink, Play, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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

declare global {
    interface Window {
        YT: any;
        onYouTubeIframeAPIReady: () => void;
    }
}

export default function Movies() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [selected, setSelected] = useState<Movie | null>(null);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const playerRef = useRef<any>(null);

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

    useEffect(() => {
        if (!selected?.audioOnly) {
            setIsPlayingAudio(false);
            if (playerRef.current) {
                try { playerRef.current.destroy(); } catch {}
                playerRef.current = null;
            }
            return;
        }

        let cancelled = false;

        function initPlayer() {
            if (cancelled || !window.YT || !window.YT.Player) return;
            if (playerRef.current) {
                try { playerRef.current.destroy(); } catch {}
                playerRef.current = null;
            }
            playerRef.current = new window.YT.Player('yt-audio-player', {
                height: '200',
                width: '200',
                videoId: selected?.youtubeId,
                playerVars: {
                    playsinline: 1,
                    loop: 1,
                    playlist: selected?.youtubeId,
                    rel: 0,
                },
                events: {
                    onStateChange: (event: any) => {
                        if (event.data === 1) setIsPlayingAudio(true);
                        if (event.data === 2 || event.data === 0) setIsPlayingAudio(false);
                    },
                },
            });
        }

        if (window.YT && window.YT.Player) {
            initPlayer();
        } else {
            const existing = document.getElementById('yt-iframe-api');
            if (!existing) {
                const tag = document.createElement('script');
                tag.id = 'yt-iframe-api';
                tag.src = 'https://' + ['www', 'youtube', 'com'].join('.') + '/iframe_api';
                document.body.appendChild(tag);
            }
            window.onYouTubeIframeAPIReady = () => initPlayer();
        }

        return () => {
            cancelled = true;
        };
    }, [selected]);

    function handleSelect(movie: Movie) {
        setSelected(movie);
        setIsPlayingAudio(false);
    }

    function toggleAudio() {
        const player = playerRef.current;
        if (!player) return;
        if (isPlayingAudio) {
            player.pauseVideo();
            setIsPlayingAudio(false);
        } else {
            player.unMute();
            player.setVolume(100);
            player.playVideo();
            setIsPlayingAudio(true);
        }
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
                                            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{isPlayingAudio ? 'Sound playing…' : 'Tap Play Sound'}</div>
                                            <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>Video hidden · Audio mode</div>
                                        </div>
                                    </div>
                                    <button type="button" className="primary" onClick={toggleAudio}>
                                        {isPlayingAudio ? 'Pause' : 'Play Sound'}
                                    </button>
                                    <div style={{ position: 'fixed', bottom: 0, right: 0, width: '200px', height: '200px', opacity: 0.001, pointerEvents: 'none', zIndex: -1 }}>
                                        <div id="yt-audio-player" />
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
