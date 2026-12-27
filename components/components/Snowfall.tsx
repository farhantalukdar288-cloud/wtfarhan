import React, { useEffect, useRef } from 'react';

type Layer = 'far' | 'mid' | 'near';

interface Flake {
  layer: Layer;
  x: number;
  y: number;
  r: number;
  speedY: number;
  windFactor: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  rotation: number;
  rotSpeed: number;
  arms: number;
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    let time = 0;
    let beatValue = 0;
    let frame = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const count = () => {
      if (reducedMotion) return width < 768 ? 22 : 34;
      return width < 768 ? 92 : 156;
    };

    const makeFlake = (randomY = true): Flake => {
      const n = Math.random();
      const layer: Layer = n < 0.36 ? 'far' : n > 0.78 ? 'near' : 'mid';
      const r = layer === 'far' ? 0.8 + Math.random() * 1.1 :
        layer === 'near' ? 2.1 + Math.random() * 2.2 : 1.25 + Math.random() * 1.55;

      return {
        layer,
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 60,
        r,
        speedY: layer === 'far' ? 0.35 + Math.random() * 0.35 :
          layer === 'near' ? 1.05 + Math.random() * 0.75 : 0.65 + Math.random() * 0.55,
        windFactor: layer === 'far' ? 0.45 : layer === 'near' ? 1.35 : 0.9,
        swayAmp: layer === 'far' ? 0.18 + Math.random() * 0.2 : 0.35 + Math.random() * 0.45,
        swayFreq: 0.008 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
        alpha: layer === 'far' ? 0.28 + Math.random() * 0.2 :
          layer === 'near' ? 0.48 + Math.random() * 0.34 : 0.55 + Math.random() * 0.3,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
        arms: 6,
      };
    };

    resize();
    let flakes = Array.from({ length: count() }, () => makeFlake());
    const handleResize = () => {
      const oldWidth = width;
      resize();
      flakes = Array.from({ length: count() }, () => makeFlake());
      if (oldWidth > 0) flakes.forEach(f => { f.x *= width / oldWidth; });
    };
    window.addEventListener('resize', handleResize);

    // Snow slowly gathers on the upper edges of page sections.
    // Add data-snow-surface to any other element that should collect snow.
    let surfaces: HTMLElement[] = [];
    const snowDepth = new WeakMap<HTMLElement, number>();
    const refreshSurfaces = () => {
      surfaces = Array.from(document.querySelectorAll<HTMLElement>(
        'section, article, [data-snow-surface]'
      ));
    };

    const drawSnowflake = (r: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#f7fcff';
      ctx.fillStyle = '#f7fcff';
      ctx.lineWidth = Math.max(0.65, r * 0.22);
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(225, 245, 255, 0.45)';
      ctx.shadowBlur = r > 2 ? 4 : 1.5;

      // Six delicate arms with tiny branchlets for a recognisable snow crystal.
      for (let arm = 0; arm < 6; arm++) {
        const a = (Math.PI * 2 * arm) / 6;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(x, y);
        ctx.stroke();

        const bx = Math.cos(a) * r * 0.58;
        const by = Math.sin(a) * r * 0.58;
        const branch = r * 0.28;
        for (const side of [-1, 1]) {
          const ba = a + side * 0.72;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ba) * branch, by + Math.sin(ba) * branch);
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.45, r * 0.12), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawAccumulation = () => {
      for (const el of surfaces) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -20 || rect.top > height + 20 || rect.width < 30) continue;

        const previous = snowDepth.get(el) ?? 0;
        const next = Math.min(10, previous + (reducedMotion ? 0.0007 : 0.0022));
        snowDepth.set(el, next);
        const y = rect.top;
        if (y < -12 || y > height + 12 || next < 0.4) continue;

        ctx.save();
        ctx.shadowColor = 'rgba(215, 237, 248, 0.48)';
        ctx.shadowBlur = 5;
        ctx.fillStyle = 'rgba(239, 248, 252, 0.88)';
        ctx.beginPath();
        ctx.moveTo(rect.left, y + 2);
        const steps = Math.max(8, Math.floor(rect.width / 24));
        for (let i = 0; i <= steps; i++) {
          const x = rect.left + (rect.width * i) / steps;
          const bump = Math.sin(i * 1.71 + rect.left * 0.02) * next * 0.22;
          ctx.lineTo(x, y - Math.max(0, next * 0.58 + bump));
        }
        ctx.lineTo(rect.right, y + 2);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 1;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.beginPath();
        ctx.ellipse(rect.left + 5, y - next * 0.45, 7, Math.max(1, next * 0.34), 0, 0, Math.PI * 2);
        ctx.ellipse(rect.right - 5, y - next * 0.42, 8, Math.max(1, next * 0.3), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    refreshSurfaces();
    let beat = 0;
    const render = () => {
      time += 0.006;
      frame++;
      if (frame % 4 === 0) {
        const raw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--beat') || '0');
        beatValue = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
      }
      if (frame % 45 === 0) refreshSurfaces();

      const gust = Math.sin(time * 0.7) * 0.4 +
        Math.sin(time * 1.9 + 1.4) * 0.18 + beatValue * 0.45;

      ctx.clearRect(0, 0, width, height);
      drawAccumulation();

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.swayFreq;
        f.rotation += f.rotSpeed;
        f.y += f.speedY * (reducedMotion ? 0.35 : 1 + beatValue * 0.18);
        f.x += (gust * f.windFactor + Math.sin(f.phase) * f.swayAmp) * (reducedMotion ? 0.3 : 1);

        if (f.y > height + 24) {
          flakes[i] = makeFlake(false);
          continue;
        }
        if (f.x > width + 24) f.x = -20;
        if (f.x < -24) f.x = width + 20;

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotation);

        if (f.layer === 'far') {
          ctx.globalAlpha = f.alpha;
          ctx.fillStyle = '#eaf4f8';
          ctx.shadowColor = '#d9edf8';
          ctx.shadowBlur = 3;
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.layer === 'near') {
          const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r * 2.1);
          glow.addColorStop(0, `rgba(255,255,255,${f.alpha * 0.38})`);
          glow.addColorStop(0.35, `rgba(245,251,255,${f.alpha * 0.2})`);
          glow.addColorStop(1, 'rgba(245,251,255,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, f.r * 2.1, 0, Math.PI * 2);
          ctx.fill();
          drawSnowflake(f.r, f.alpha);
        } else {
          drawSnowflake(f.r, f.alpha);
        }
        ctx.restore();
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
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
