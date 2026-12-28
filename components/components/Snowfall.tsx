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
    let dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1 : 1.25);
    let raf = 0;
    let frame = 0;
    let lastRenderTime = 0;
    let t = 0;
    let beat = 0;

    // A compact height map stores snow that has landed at the bottom of the screen.
    const moundSegments = 120;
    let snowBank = new Float32Array(moundSegments);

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
      snowBank[index] = Math.min(h * 0.10, snowBank[index] + amount);
      if (index > 0) snowBank[index - 1] = Math.min(h * 0.10, snowBank[index - 1] + amount * 0.22);
      if (index < moundSegments - 1) snowBank[index + 1] = Math.min(h * 0.10, snowBank[index + 1] + amount * 0.22);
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

    const getCount = () => (reducedMotion ? 20 : w < 768 ? 58 : 100);

    const applyCanvasSize = (prevW: number) => {
      dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1 : 1.25);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prevW > 0 && prevW !== w) {
        const old = snowBank;
        snowBank = new Float32Array(moundSegments);
        for (let i = 0; i < moundSegments; i++) {
          const from = Math.min(moundSegments - 1, Math.floor((i * old.length) / moundSegments));
          snowBank[i] = old[from] || 0;
        }
      }
    };

    applyCanvasSize(w);
    let flakes: Flake[] = Array.from({ length: getCount() }, () => makeFlake());

    const drawSnowBank = () => {
      let maxDepth = 0;
      for (let i = 0; i < moundSegments; i++) {
        if (snowBank[i] > maxDepth) maxDepth = snowBank[i];
      }
      if (maxDepth < 0.5) return;

      ctx.save();
      const gradient = ctx.createLinearGradient(0, h - maxDepth - 8, 0, h);
      gradient.addColorStop(0, 'rgba(245, 251, 255, 0.62)');
      gradient.addColorStop(0.28, 'rgba(235, 246, 252, 0.42)');
      gradient.addColorStop(1, 'rgba(220, 237, 247, 0.18)');

      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < moundSegments; i++) {
        const x = (i / (moundSegments - 1)) * w;
        const height = bankHeightAt(x);
        ctx.lineTo(x, h - height);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.restore();
    };

    const drawCrystal = (r: number, alpha: number, rotation: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.rotate(rotation);
      ctx.strokeStyle = '#f5fbff';
      ctx.lineWidth = 0.75;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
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
      const prevW = w;
      const prevH = h;
      w = window.innerWidth;
      h = window.innerHeight;

      const widthChanged = Math.abs(w - prevW) > 1;
      const heightChanged = Math.abs(h - prevH) > 1;
      if (!widthChanged && !heightChanged) return;

      applyCanvasSize(widthChanged ? prevW : 0);

      // Only reset flakes on real width changes (e.g. orientation flip);
      // keep existing flakes alive during mobile address-bar height shifts.
      if (widthChanged) {
        flakes = Array.from({ length: getCount() }, () => makeFlake());
      } else {
        const target = getCount();
        if (flakes.length > target) {
          flakes = flakes.slice(0, target);
        } else if (flakes.length < target) {
          while (flakes.length < target) flakes.push(makeFlake(true));
        }
        for (let i = 0; i < flakes.length; i++) {
          if (flakes[i].y > h + 18) flakes[i].y = Math.random() * h;
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (raf) {
          window.cancelAnimationFrame(raf);
          raf = 0;
        }
      } else if (!raf) {
        lastRenderTime = 0;
        raf = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    const render = (now = 0) => {
      raf = window.requestAnimationFrame(render);
      if (document.hidden) return;
      if (now - lastRenderTime < 33) return;
      lastRenderTime = now;

      frame++;
      t += 0.012;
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
            addSnow(f.x, f.layer === 'near' ? 0.12 : 0.08);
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
    };

    raf = window.requestAnimationFrame(render);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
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
        zIndex: 2,
      }}
    />
  );
}
