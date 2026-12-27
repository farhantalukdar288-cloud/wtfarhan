import Head from 'next/head';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type LocationPreview = {
    lat: number;
    lng: number;
    label: string;
    isLive: boolean;
};

const DEFAULT_LOC: LocationPreview = {
    lat: 23.8103,
    lng: 90.4125,
    label: 'Dhaka, BD',
    isLive: false,
};

const STORAGE_KEY = 'farhan_catch_me_last_location_v1';

function latLngToTile(lat: number, lng: number, zoom: number) {
    const latRad = (lat * Math.PI) / 180;
    const n = Math.pow(2, zoom);
    const x = Math.floor(((lng + 180) / 360) * n);
    const y = Math.floor(
        ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
    );
    return { x, y, z: zoom };
}

export default function Home() {
    const [loc, setLoc] = useState<LocationPreview>(DEFAULT_LOC);

    useEffect(() => {
        try {
            const cached = window.localStorage.getItem(STORAGE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached) as Partial<LocationPreview>;
                if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
                    setLoc({
                        lat: parsed.lat,
                        lng: parsed.lng,
                        label: parsed.label || DEFAULT_LOC.label,
                        isLive: false,
                    });
                }
            }
        } catch {
            // ignore
        }

        let cancelled = false;
        fetch('/api/location', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (!data || cancelled) return;
                if (typeof data.lat === 'number' && typeof data.lng === 'number') {
                    const next: LocationPreview = {
                        lat: data.lat,
                        lng: data.lng,
                        label: data.label || DEFAULT_LOC.label,
                        isLive: Boolean(data.isLive),
                    };
                    setLoc(next);
                    try {
                        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
                    } catch {
                        // ignore
                    }
                }
            })
            .catch(() => {
                // keep cached/default offline
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const tileUrl = useMemo(() => {
        const t = latLngToTile(loc.lat, loc.lng, 15);
        return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${t.z}/${t.y}/${t.x}`;
    }, [loc.lat, loc.lng]);

    return (
        <>
            <Head>
                <title>FARHAN — My World</title>
                <meta name="description" content="A personal corner of the internet for Farhan Talukdar." />
                <link rel="manifest" href="/manifest.json" />
            </Head>
            <main className="site">
                <nav className="nav">
                    <div className="navlinks">
                        <Link href="/about">About</Link>
                        <Link href="/contact">Contact</Link>
                        <Link href="/socials">Socials</Link>
                    </div>
                </nav>
                <section className="hero">
                    <div className="eyebrow"><Sparkles size={15} /> PERSONAL SPACE</div>
                    <h1>Hey, I’m <em>FARHAN.</em></h1>
                    <p className="lead">Welcome to my little corner of the internet — everything here is about me, my links, and the places you can find me online.</p>
                    <div className="actions">
                        <Link href="/about" className="primary">Get to know me <ArrowRight size={18} /></Link>
                        <Link href="/contact" className="secondary">Contact me</Link>
                    </div>
                </section>
                <section className="cards">
                    <article><span className="num">01</span><h2>Chat With My AI</h2><p>Ask my AI about me, my interests, favourites and the story behind this little website.</p><Link href="/chat">Chat now →</Link></article>
                    <article><span className="num">02</span><h2>Who I am</h2><p>A personal profile with my story, interests and what I’m working toward.</p><Link href="/about">Explore →</Link></article>
                    <article><span className="num">03</span><h2>Reach me</h2><p>My public contact details in one simple, easy-to-share place.</p><Link href="/contact">Contact →</Link></article>
                    <article><span className="num">04</span><h2>Find me</h2><p>My social profiles and other public accounts, all together.</p><Link href="/socials">Socials →</Link></article>
                    <article><span className="num">05</span><h2>A Note From Me</h2><p>A small, honest note about why I made this little corner of the internet.</p><Link href="/note">Read my note →</Link></article>
                    <article><span className="num">06</span><h2>Interest & More</h2><p>A closer look at the things I keep coming back to — beyond the usual profile.</p><Link href="/interests">Open the space →</Link></article>
                    <article className="catch-home-card">
                        <span className="num">07</span>
                        <h2>Catch Me</h2>
                        <div className="catch-mini-map">
                            <img src={tileUrl} alt="" loading="lazy" />
                            <span className="catch-mini-pin" />
                            <span className="catch-mini-tag">{loc.label} · {loc.isLive ? 'LIVE' : 'LAST KNOWN'}</span>
                        </div>
                        <p>Satellite view &amp; latest synced base, even when offline.</p>
                        <Link href="/catch-me">Open satellite view →</Link>
                    </article>
                </section>
                <footer><span>© 2026 FARHAN</span><span>Made for my world.</span></footer>
            </main>
        </>
    );
}
