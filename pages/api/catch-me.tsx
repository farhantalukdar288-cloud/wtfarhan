import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Clock, Compass, Globe, MapPin, Mail } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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

export default function CatchMe() {
  const [loc, setLoc] = useState<LocationPayload>(FALLBACK_LOCATION);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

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

  useEffect(() => {
    let mounted = true;

    const initOrUpdateMap = async () => {
      if (!mapContainerRef.current) return;
      const L = (await import('leaflet')).default;
      if (!mounted || !mapContainerRef.current) return;

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [loc.lat, loc.lng],
          zoom: 15,
          zoomControl: true,
          attributionControl: false,
        });

        L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            maxZoom: 19,
          }
        ).addTo(map);

        const pinIcon = L.divIcon({
          className: 'catch-pin-wrap',
          html: `<div class="catch-pin-dot"></div><div class="catch-pin-label">${loc.label}</div>`,
          iconSize: [140, 44],
          iconAnchor: [70, 22],
        });

        const marker = L.marker([loc.lat, loc.lng], { icon: pinIcon }).addTo(map);
        mapInstanceRef.current = map;
        markerRef.current = marker;
      } else {
        mapInstanceRef.current.setView([loc.lat, loc.lng], mapInstanceRef.current.getZoom(), {
          animate: true,
        });
        if (markerRef.current) {
          markerRef.current.setLatLng([loc.lat, loc.lng]);
        }
      }
    };

    initOrUpdateMap();

    return () => {
      mounted = false;
    };
  }, [loc.lat, loc.lng, loc.label]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <Head>
        <title>Catch Me — FARHAN</title>
        <meta name="description" content="Live and last-known satellite location view for Farhan." />
        <link rel="manifest" href="/manifest.json" />
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          crossOrigin=""
        />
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
          <Link href="/interests" className="back-link"><ArrowLeft size={15} /> Back to Interest & More</Link>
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

            <div ref={mapContainerRef} className="catch-leaflet-box" />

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
