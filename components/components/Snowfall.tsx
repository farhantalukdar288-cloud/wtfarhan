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
  vy: number;
  bounced: boolean;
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
    let frostTargets: Array<{ left: number; top: number; right: number; bottom: number; age: number }> = [];
    // A compact height map stores snow that has landed at the bottom of the screen.
    const moundSegments = 120;
    let snowBank = new Float32Array(moundSegments);

    const resize = () => {
      const oldWidth = w;
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (oldWidth > 0 && oldWidth !== w) {
        // Preserve the accumulated snow when the viewport changes.
        const old = snowBank;
        snowBank = new Float32Array(moundSegments);
        for (let i = 0; i < moundSegments; i++) {
          const from = Math.min(moundSegments - 1, Math.floor(i * old.length / moundSegments));
          snowBank[i] = old[from] || 0;
        }
      }
    };

    const bankIndex = (x: number) =>
      Math.max(0, Math.min(moundSegments - 1, Math.floor((x / Math.max(1, w)) * moundSegments)));

    const bankHeightAt = (x: number) => {
      const index = bankIndex(x);
      const left = snowBank[Math.max(0, index - 1)];
      const middle = snowBank[index];
      const right = snowBank[Math.min(moundSegments - 1, index + 1)];
      return left * 0.2 + middle * 0.6 + right * 0.2;
    };

    const addSnow = (x: number, amount: number) => {
      const index = bankIndex(x);
      snowBank[index] = Math.min(h * 0.22, snowBank[index] + amount);
      // A little spill into neighboring cells creates a soft, uneven snowdrift.
      if (index > 0) snowBank[index - 1] = Math.min(h * 0.22, snowBank[index - 1] + amount * 0.22);
      if (index < moundSegments - 1) snowBank[index + 1] = Math.min(h * 0.22, snowBank[index + 1] + amount * 0.22);
    };

    const drawSnowBank = () => {
      // Smooth the profile slightly so the snow pile looks naturally accumulated.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < moundSegments; i++) {
        const x = (i / (moundSegments - 1)) * w;
        const height = bankHeightAt(x);
        ctx.lineTo(x, h - height);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(239, 248, 253, 0.92)';
      ctx.shadowColor = 'rgba(218, 239, 250, 0.35)';
      ctx.shadowBlur = 5;
      ctx.fill();

      // A thin bright ridge gives the top edge a soft snowy highlight.
      ctx.beginPath();
      for (let i = 0; i < moundSegments; i++) {
        const x = (i / (moundSegments - 1)) * w;
        const y = h - bankHeightAt(x);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.shadowBlur = 2;
      ctx.stroke();
      ctx.restore();
    };

    const makeFlake = (startAnywhere = true): Flake => {
      const p = Math.random();
      const layer: Layer = p < 0.38 ? 'far' : p > 0.8 ? 'near' : 'mid';
      const speed = layer === 'far' ? 0.35 + Math.random() * 0.25 :
        layer === 'near' ? 0.9 + Math.random() * 0.55 : 0.55 + Math.random() * 0.4;
      return {
        layer,
        x: Math.random() * w,
        y: startAnywhere ? Math.random() * h : -8 - Math.random() * 40,
        r: layer === 'far' ? 0.7 + Math.random() * 0.8 :
          layer === 'near' ? 1.8 + Math.random() * 1.4 : 1.1 + Math.random() * 1.1,
        speed,
        wind: layer === 'far' ? 0.45 : layer === 'near' ? 1.1 : 0.8,
        sway: 0.2 + Math.random() * 0.45,
        phase: Math.random() * 6.28,
        alpha: layer === 'far' ? 0.35 : layer === 'near' ? 0.75 : 0.62,
        rotation: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 0.008,
        vy: speed,
        bounced: false,
      };
    };

    const getCount = () => reducedMotion ? 20 : (w < 768 ? 58 : 100);
    resize();
    let flakes = Array.from({ length: getCount() }, () => makeFlake());

    const refreshFrostTargets = () => {
      frostTargets = Array.from(document.querySelectorAll<HTMLElement>(
        'section, article, [data-snow-surface]'
      )).slice(0, 8).map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          age: 0,
        };
      }).filter((r) => r.right > 0 && r.left < w && r.bottom > 0 && r.top < h);
    };

    const drawFrostEdges = () => {
      // Thin, irregular icy rims around visible sections. Cached rectangles avoid
      // forcing layout calculations on every animation frame.
      for (const r of frostTargets) {
        r.age = Math.min(1, r.age + 0.0012);
        const thickness = 1.2 + r.age * 3.2;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = `rgba(231, 246, 255, ${0.18 + r.age * 0.32})`;
        ctx.lineWidth = thickness;
        ctx.shadowColor = 'rgba(203, 232, 248, 0.32)';
        ctx.shadowBlur = 3;

        // Four separate edge strokes, with small irregular icy variations.
        const drawEdge = (x1: number, y1: number, x2: number, y2: number, seed: number) => {
          const length = Math.hypot(x2 - x1, y2 - y1);
          const steps = Math.max(3, Math.min(34, Math.floor(length / 42)));
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const p = i / steps;
            const wobble = Math.sin(i * 2.13 + seed) * thickness * 0.42;
            const x = x1 + (x2 - x1) * p + (y1 === y2 ? 0 : wobble);
            const y = y1 + (y2 - y1) * p + (y1 === y2 ? wobble : 0);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };

        drawEdge(r.left, r.top, r.right, r.top, 0.7);
        drawEdge(r.left, r.bottom, r.right, r.bottom, 1.9);
        drawEdge(r.left, r.top, r.left, r.bottom, 2.8);
        drawEdge(r.right, r.top, r.right, r.bottom, 4.1);

        // Sparse tiny ice beads along corners, not a solid overlay over content.
        ctx.fillStyle = 'rgba(246, 252, 255, 0.42)';
        for (const [x, y] of [
          [r.left, r.top], [r.right, r.top],
          [r.left, r.bottom], [r.right, r.bottom],
        ]) {
          ctx.beginPath();
          ctx.arc(x, y, thickness * 1.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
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
      refreshFrostTargets();
    };
    window.addEventListener('resize', onResize);
    refreshFrostTargets();

    const render = () => {
      frame++;
      t += 0.012;
      if (frame % 24 === 0) refreshFrostTargets();
      if (frame % 8 === 0) {
        const value = parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--beat') || '0'
        );
        beat = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
      }
      ctx.clearRect(0, 0, w, h);
      const gust = Math.sin(t * 0.65) * 0.35 + Math.sin(t * 1.4) * 0.15 + beat * 0.25;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.012;
        f.rotation += f.spin;
        // Gravity pulls flakes down. A small number bounce upward once on landing,
        // then fall back and settle into the growing snowbank.
        f.vy += f.bounced ? 0.055 : 0;
        f.y += f.vy * (reducedMotion ? 0.45 : 1);
        f.x += gust * f.wind + Math.sin(f.phase) * f.sway;

        const groundY = h - bankHeightAt(f.x);
        if (f.y + f.r >= groundY) {
          if (!f.bounced && Math.random() < 0.16 && !reducedMotion) {
            f.bounced = true;
            f.vy = -(0.9 + Math.random() * 1.2);
            f.y = groundY - f.r - 1;
          } else {
            addSnow(f.x, f.layer === 'near' ? 0.24 : 0.16);
            flakes[i] = makeFlake(false);
            continue;
          }
        }
        if (f.y > h + 18) {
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

      drawSnowBank();
      drawFrostEdges();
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
