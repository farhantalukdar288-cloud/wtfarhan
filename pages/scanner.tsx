import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Fingerprint, RotateCcw } from 'lucide-react';

interface ScanResult {
  title: string;
  tag: string;
  note: string;
}

const SCAN_RESULTS: ScanResult[] = [
  {
    title: '98% Curiously Lost',
    tag: 'RANDOM VISITOR',
    note: 'Came here randomly, stayed longer than planned. Respect.',
  },
  {
    title: '93% Low-Battery Human',
    tag: 'SOCIAL ENERGY: 12%',
    note: 'Running on 12% social energy and late-night playlists.',
  },
  {
    title: '94% Procrastinator',
    tag: 'VERIFIED STATUS',
    note: 'Opened this website instead of doing the one important thing you’re supposed to do.',
  },
];

export default function VibeScannerPage() {
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [aborted, setAborted] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastIndexRef = useRef<number>(-1);

  const SCAN_DURATION = 2200;

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const pickUniqueResult = () => {
    let idx = Math.floor(Math.random() * SCAN_RESULTS.length);
    if (idx === lastIndexRef.current && SCAN_RESULTS.length > 1) {
      idx = (idx + 1) % SCAN_RESULTS.length;
    }
    lastIndexRef.current = idx;
    return SCAN_RESULTS[idx];
  };

  const handlePressStart = () => {
    if (result) return;
    setAborted(false);
    setScanning(true);
    startTimeRef.current = performance.now();

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, Math.round((elapsed / SCAN_DURATION) * 100));
      setProgress(pct);

      if (pct >= 100) {
        setScanning(false);
        setResult(pickUniqueResult());
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([30, 40, 60]);
        }
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    stopLoop();
    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePressEnd = () => {
    if (!scanning) return;
    stopLoop();
    setScanning(false);
    if (progress < 100) {
      setAborted(true);
      setProgress(0);
    }
  };

  const handleReset = () => {
    stopLoop();
    setResult(null);
    setScanning(false);
    setAborted(false);
    setProgress(0);
  };

  useEffect(() => {
    return () => stopLoop();
  }, []);

  const getLiveStatusText = () => {
    if (aborted) return 'Too scared to finish? Hold until 100%.';
    if (!scanning) return 'Place and hold your thumb to scan your current energy.';
    if (progress < 35) return 'Reading pulse & browser history...';
    if (progress < 72) return 'Detecting overthinking levels...';
    return 'Verifying sleep schedule...';
  };

  return (
    <>
      <Head>
        <title>Vibe Scanner — FARHAN</title>
        <meta name="description" content="Biometric truth check inside Farhan's archive." />
      </Head>

      <main className="site" style={{ justifyContent: 'space-between' }}>
        <div style={{ paddingTop: '28px' }}>
          <Link href="/" className="back-link" style={{ marginBottom: 0 }}>
            <ArrowLeft size={16} /> Back
          </Link>
        </div>

        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '24px 0 48px',
            flex: 1,
          }}
        >
          <span
            style={{
              color: '#b7e578',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '2.4px',
              marginBottom: '12px',
            }}
          >
            BIOMETRIC TRUTH CHECK
          </span>

          <h1
            style={{
              fontSize: 'clamp(36px, 7vw, 62px)',
              lineHeight: 1.02,
              letterSpacing: '-2.5px',
              margin: '0 0 14px',
            }}
          >
            VIBE <em style={{ fontStyle: 'normal', color: '#b7e578' }}>SCANNER</em>
          </h1>

          <p
            style={{
              color: aborted ? '#f87171' : '#9c9ea9',
              fontSize: '15px',
              maxWidth: '380px',
              minHeight: '44px',
              margin: '0 0 32px',
              lineHeight: 1.55,
              transition: 'color 0.25s ease',
            }}
          >
            {getLiveStatusText()}
          </p>

          {!result ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
              <button
                type="button"
                onPointerDown={handlePressStart}
                onPointerUp={handlePressEnd}
                onPointerLeave={handlePressEnd}
                onPointerCancel={handlePressEnd}
                onContextMenu={(e) => e.preventDefault()}
                aria-label="Hold thumb to scan vibe"
                style={{
                  position: 'relative',
                  width: '148px',
                  height: '148px',
                  borderRadius: '36px',
                  border: scanning
                    ? '1.5px solid #b7e578'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                  background: scanning
                    ? 'radial-gradient(circle, rgba(183, 229, 120, 0.14) 0%, #13141b 75%)'
                    : '#13141b',
                  color: scanning ? '#b7e578' : '#c7c8d0',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  boxShadow: scanning
                    ? '0 0 36px rgba(183, 229, 120, 0.22)'
                    : '0 18px 40px rgba(0, 0, 0, 0.4)',
                  transform: scanning ? 'scale(0.96)' : 'scale(1)',
                  transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent',
                  touchAction: 'none',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: `${progress}%`,
                    background: 'rgba(183, 229, 120, 0.12)',
                    pointerEvents: 'none',
                  }}
                />

                {scanning && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '14px',
                      right: '14px',
                      top: `${100 - progress}%`,
                      height: '2px',
                      background: '#b7e578',
                      boxShadow: '0 0 12px #b7e578',
                      pointerEvents: 'none',
                    }}
                  />
                )}

                <Fingerprint size={64} strokeWidth={1.5} style={{ position: 'relative', zIndex: 2 }} />
              </button>

              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  letterSpacing: '1.8px',
                  color: scanning ? '#b7e578' : '#6f717f',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {scanning ? `SCANNING ${progress}%` : 'HOLD THUMB'}
              </span>
            </div>
          ) : (
            <div
              style={{
                width: '100%',
                maxWidth: '410px',
                padding: '28px 24px',
                borderRadius: '24px',
                border: '1px solid rgba(183, 229, 120, 0.45)',
                background: 'linear-gradient(155deg, #161822, #101117)',
                boxShadow: '0 22px 50px rgba(0, 0, 0, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                animation: 'aestheticRise 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 800,
                  letterSpacing: '2px',
                  color: '#b7e578',
                  padding: '5px 11px',
                  borderRadius: '999px',
                  background: 'rgba(183, 229, 120, 0.1)',
                }}
              >
                {result.tag}
              </span>

              <h2
                style={{
                  fontSize: 'clamp(26px, 6vw, 34px)',
                  letterSpacing: '-1px',
                  margin: '4px 0 0',
                  color: '#f3f1ec',
                }}
              >
                {result.title}
              </h2>

              <p
                style={{
                  color: '#9c9ea9',
                  fontSize: '14px',
                  lineHeight: 1.55,
                  margin: '0 0 14px',
                }}
              >
                {result.note}
              </p>

              <button
                type="button"
                onClick={handleReset}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 20px',
                  borderRadius: '999px',
                  border: '1px solid #2c2e3c',
                  background: '#13141b',
                  color: '#b7e578',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={14} /> Scan Again
              </button>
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
