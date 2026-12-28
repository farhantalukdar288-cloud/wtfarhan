import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Clock, Compass, Globe, MapPin, Mail } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type LocationPayload = {
  lat: number;
  lng: number;
  label: string;
  area: string;
  altitudeMsl: number;
  updatedAt: string;
  isLive: boolean;
};

const FALLBACK_LOCATION: LocationPayload = {
  lat: 23.8103,
  lng: 90.4125,
  label: 'Dhaka, BD',
  area: 'DHAKA · BANGLADESH',
  altitudeMsl: 12,
  updatedAt: '2026-12-27T07:00:00.000Z',
  isLive: false,
};

const STORAGE_KEY = 'farhan_catch_me_last_location_v1';

function formatCoords(lat: number, lng: number) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
}

function latLngToTile(lat: number, lng: number, zoom: number) {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y, z: zoom };
}

export default function CatchMe() {
  const [loc, setLoc] = useState<LocationPayload>(FALLBACK_LOCATION);

  useEffect(() => {
    try {
      const cached = window.localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as LocationPayload;
        if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          setLoc({ ...parsed, isLive: false });
        }
      }
    } catch {
      // ignore storage errors
    }

    let cancelled = false;

    const fetchLocation = async () => {
      try {
        const res = await fetch('/api/location', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as Partial<LocationPayload>;
        if (typeof data.lat !== 'number' || typeof data.lng !== 'number') return;

        const nextLoc: LocationPayload = {
          lat: data.lat,
          lng: data.lng,
          label: data.label || FALLBACK_LOCATION.label,
          area: data.area || FALLBACK_LOCATION.area,
          altitudeMsl: typeof data.altitudeMsl === 'number' ? data.altitudeMsl : FALLBACK_LOCATION.altitudeMsl,
          updatedAt: data.updatedAt || new Date().toISOString(),
          isLive: Boolean(data.isLive),
        };

        if (!cancelled) {
          setLoc(nextLoc);
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLoc));
          } catch {
            // ignore
          }
        }
      } catch {
        // stay on cached/fallback when offline
      }
    };

    fetchLocation();
    const timer = window.setInterval(fetchLocation, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const tiles = useMemo(() => {
    const base = latLngToTile(loc.lat, loc.lng, 15);
    const list: { key: string; url: string }[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = base.x + dx;
        const ty = base.y + dy;
        list.push({
          key: `${base.z}-${tx}-${ty}`,
          url: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${base.z}/${ty}/${tx}`,
        });
      }
    }
    return list;
  }, [loc.lat, loc.lng]);

  return (
    <>
      <Head>
        <title>Catch Me — FARHAN</title>
        <meta name="description" content="Live and last-known satellite location view for Farhan." />
        <link rel="manifest" href="/manifest.json" />
      </Head>
      <main className="site catch-page">
        <nav className="nav">
          <Link href="/" className="brand">F<span>•</span></Link>
          <div className="navlinks">
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/socials">Socials</Link>
          </div>
        </nav>

        <section className="catch-hero">
          <Link href="/interests" className="back-link"><ArrowLeft size={15} /> Back to Interest &amp; More</Link>
          <h1>Catch <em>Me.</em></h1>
          <p>Real Earth Satellite View — shows latest synced location even when offline.</p>
        </section>

        <section className="catch-card catch-map-card beat-pulse">
          <div className="catch-map-head">
            <div>
              <h2>Real Earth Satellite View</h2>
              <small>LIVE SATELLITE TILE · ESRI IMAGERY</small>
            </div>
            <span className="catch-pill">
              {loc.isLive ? 'SATELLITE CAM ACTIVE' : 'LAST KNOWN · OFFLINE'}
            </span>
          </div>

          <div className="catch-map-frame">
            <div className="catch-hud-top">
              <span>GPS: {formatCoords(loc.lat, loc.lng)}</span>
              <span>{loc.isLive ? '● LIVE' : '● CACHED'}</span>
            </div>

            <div className="catch-tile-stage">
              <div className="catch-tile-grid">
                {tiles.map(t => (
                  <img key={t.key} src={t.url} alt="" loading="lazy" />
                ))}
              </div>
              <div className="catch-pin-overlay">
                <div className="catch-pin-dot" />
                <div className="catch-pin-label">{loc.label}</div>
              </div>
            </div>

            <div className="catch-hud-bottom">
              <span>ALTITUDE: {loc.altitudeMsl}m MSL</span>
              <span>LOCK: {loc.area}</span>
            </div>
          </div>
        </section>

        <section className="catch-stack">
          <article className="catch-info-card beat-pulse">
            <MapPin size={18} />
            <div>
              <strong>Current Base</strong>
              <p>{loc.label} ({loc.area})</p>
            </div>
          </article>

          <article className="catch-info-card beat-pulse">
            <Clock size={18} />
            <div>
              <strong>Timezone &amp; Last Sync</strong>
              <p>BST (UTC+6) · {new Date(loc.updatedAt).toLocaleString()}</p>
            </div>
          </article>

          <article className="catch-info-card beat-pulse">
            <Globe size={18} />
            <div>
              <strong>Availability</strong>
              <p>Open to collaborations, builds &amp; async chats</p>
            </div>
          </article>

          <Link href="/contact" className="catch-info-card catch-link-card beat-pulse">
            <Mail size={18} />
            <div>
              <strong>Direct Signal</strong>
              <p>Send a message from the Contact page</p>
            </div>
            <Compass size={16} />
          </Link>
        </section>

        <footer><span>© 2026 FARHAN</span><span>Catch me around.</span></footer>
      </main>
    </>
  );
}
