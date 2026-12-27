import React, { useEffect, useRef } from 'react';

type Layer = 'far' | 'mid' | 'near';

interface Flake {
  layer: Layer;
  x: number;
  y: number;
  r: number;
  speed: number;
  wind: number;
  sway: number;
  phase: number;
  alpha: number;
  rotation: number;
  spin: number;
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    let raf = 0;
    let frame = 0;
    let t = 0;
    let beat = 0;
    let surfaces: HTMLElement[] = [];
    const depths = new WeakMap<HTMLElement, number>();

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      // Lower pixel density on phones to avoid expensive high-resolution canvas rendering.
      dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const makeFlake = (startAnywhere = true): Flake => {
      const p = Math.random();
      const layer: Layer = p < 0.38 ? 'far' : p > 0.8 ? 'near' : 'mid';
      return {
        layer,
        x: Math.random() * w,
        y: startAnywhere ? Math.random() * h : -8 - Math.random() * 40,
        r: layer === 'far' ? 0.7 + Math.random() * 0.8 :
          layer === 'near' ? 1.8 + Math.random() * 1.4 : 1.1 + Math.random() * 1.1,
        speed: layer === 'far' ? 0.35 + Math.random() * 0.25 :
          layer === 'near' ? 0.9 + Math.random() * 0.55 : 0.55 + Math.random() * 0.4,
        wind: layer === 'far' ? 0.45 : layer === 'near' ? 1.1 : 0.8,
        sway: 0.2 + Math.random() * 0.45,
        phase: Math.random() * 6.28,
        alpha: layer === 'far' ? 0.35 : layer === 'near' ? 0.75 : 0.62,
        rotation: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 0.008,
      };
    };

    const getCount = () => reducedMotion ? 20 : (w < 768 ? 58 : 100);
    resize();
    let flakes = Array.from({ length: getCount() }, () => makeFlake());

    const refreshSurfaces = () => {
      // Limit work on pages with many nested sections.
      surfaces = Array.from(document.querySelectorAll<HTMLElement>(
        'section, article, [data-snow-surface]'
      )).slice(0, 8);
    };
    refreshSurfaces();

    const drawAccumulation = () => {
      for (const el of surfaces) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > h || rect.width < 40) continue;
        const depth = Math.min(7, (depths.get(el) ?? 0) + 0.0015);
        depths.set(el, depth);
        if (depth < 0.35) continue;

        const y = rect.top;
        ctx.fillStyle = 'rgba(240, 248, 252, 0.82)';
        ctx.beginPath();
        ctx.moveTo(rect.left, y + 1);
        const segments = Math.min(24, Math.max(8, Math.floor(rect.width / 55)));
        for (let i = 0; i <= segments; i++) {
          const x = rect.left + rect.width * i / segments;
          const uneven = Math.sin(i * 1.8 + rect.left * 0.01) * depth * 0.18;
          ctx.lineTo(x, y - Math.max(0, depth * 0.55 + uneven));
        }
        ctx.lineTo(rect.right, y + 1);
        ctx.closePath();
        ctx.fill();
      }
    };

    const drawCrystal = (r: number, alpha: number, rotation: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.rotate(rotation);
      ctx.strokeStyle = '#f5fbff';
      ctx.lineWidth = 0.75;
      ctx.lineCap = 'round';
      // Simple six-arm crystal: deliberately lightweight for mobile GPUs.
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.restore();
    };

    const onResize = () => {
      resize();
      flakes = Array.from({ length: getCount() }, () => makeFlake());
      refreshSurfaces();
    };
    window.addEventListener('resize', onResize);

    const render = () => {
      frame++;
      t += 0.012;
      if (frame % 8 === 0) {
        const value = parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--beat') || '0'
        );
        beat = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
      }
      // Layout reads for snow caps happen only occasionally, not every animation frame.
      if (frame % 12 === 0) refreshSurfaces();

      ctx.clearRect(0, 0, w, h);
      const gust = Math.sin(t * 0.65) * 0.35 + Math.sin(t * 1.4) * 0.15 + beat * 0.25;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.012;
        f.rotation += f.spin;
        f.y += f.speed * (reducedMotion ? 0.35 : 1);
        f.x += gust * f.wind + Math.sin(f.phase) * f.sway;

        if (f.y > h + 12) {
          flakes[i] = makeFlake(false);
          continue;
        }
        if (f.x > w + 12) f.x = -10;
        if (f.x < -12) f.x = w + 10;

        ctx.save();
        ctx.translate(f.x, f.y);
        if (f.layer === 'far') {
          ctx.globalAlpha = f.alpha;
          ctx.fillStyle = '#eaf5fb';
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.layer === 'near') {
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, f.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
          drawCrystal(f.r, f.alpha, f.rotation);
        } else {
          drawCrystal(f.r, f.alpha, f.rotation);
        }
        ctx.restore();
      }

      if (frame % 3 === 0) drawAccumulation();
      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 30,
      }}
    />
  );
}
