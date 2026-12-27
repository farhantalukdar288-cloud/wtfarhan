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
  squash: number;
  rotation: number;
  rotSpeed: number;
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Denser snowfall, while keeping the mobile particle count reasonable.
    const getFlakeCount = () => {
      const isMobile = width < 768;
      if (prefersReducedMotion) return isMobile ? 22 : 34;
      return isMobile ? 92 : 156;
    };

    const createFlake = (randomY = true): Flake => {
      const roll = Math.random();
      let layer: Layer = 'mid';
      if (roll < 0.42) layer = 'far';
      else if (roll > 0.76) layer = 'near';

      if (layer === 'far') {
        const r = 0.9 + Math.random() * 1.15;
        return {
          layer,
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -14 - Math.random() * 50,
          r,
          speedY: 0.38 + Math.random() * 0.38,
          windFactor: 0.5,
          swayAmp: 0.2 + Math.random() * 0.24,
          swayFreq: 0.008 + Math.random() * 0.007,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.24 + Math.random() * 0.22,
          squash: 1,
          rotation: 0,
          rotSpeed: 0,
        };
      }

      if (layer === 'near') {
        const r = 3.8 + Math.random() * 2.8;
        return {
          layer,
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -24 - Math.random() * 70,
          r,
          speedY: 1.15 + Math.random() * 0.8,
          windFactor: 1.45,
          swayAmp: 0.65 + Math.random() * 0.55,
          swayFreq: 0.012 + Math.random() * 0.009,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.2 + Math.random() * 0.2,
          squash: 0.78 + Math.random() * 0.22,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.014,
        };
      }

      const r = 1.8 + Math.random() * 1.7;
      return {
        layer,
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -16 - Math.random() * 40,
        r,
        speedY: 0.72 + Math.random() * 0.55,
        windFactor: 0.95,
        swayAmp: 0.4 + Math.random() * 0.4,
        swayFreq: 0.01 + Math.random() * 0.008,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.42 + Math.random() * 0.36,
        squash: 0.86 + Math.random() * 0.14,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.009,
      };
    };

    resizeCanvas();
    let flakes: Flake[] = Array.from({ length: getFlakeCount() }, () => createFlake(true));

    const handleResize = () => {
      const prevWidth = width;
      resizeCanvas();
      const targetCount = getFlakeCount();
      if (flakes.length !== targetCount) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (prevWidth > 0) {
        const ratio = width / prevWidth;
        for (const f of flakes) f.x *= ratio;
      }
    };

    window.addEventListener('resize', handleResize);

    let time = 0;
    let beatValue = 0;
    let frameCount = 0;

    const render = () => {
      time += 0.006;
      frameCount += 1;

      if (frameCount % 4 === 0) {
        const rawBeat = parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--beat') || '0'
        );
        beatValue = Number.isFinite(rawBeat) ? Math.max(0, Math.min(1, rawBeat)) : 0;
      }

      const gust =
        Math.sin(time * 0.7) * 0.4 +
        Math.sin(time * 1.9 + 1.4) * 0.18 +
        beatValue * 0.45;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.swayFreq;
        f.rotation += f.rotSpeed;

        const speedBoost = 1 + beatValue * 0.22;
        f.y += prefersReducedMotion ? f.speedY * 0.35 : f.speedY * speedBoost;
        f.x +=
          (gust * f.windFactor + Math.sin(f.phase) * f.swayAmp) *
          (prefersReducedMotion ? 0.3 : 1);

        if (f.y > height + 28) {
          flakes[i] = createFlake(false);
          continue;
        }
        if (f.x > width + 32) f.x = -24;
        if (f.x < -32) f.x = width + 24;

        const alpha = Math.min(0.94, f.alpha + beatValue * 0.08);

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotation);
        ctx.scale(1, f.squash);

        if (f.layer === 'near') {
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r * 1.45);
          grad.addColorStop(0, `rgba(255, 253, 249, ${alpha})`);
          grad.addColorStop(0.55, `rgba(238, 245, 244, ${alpha * 0.5})`);
          grad.addColorStop(1, 'rgba(238, 245, 244, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, f.r * 1.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = f.layer === 'mid' ? '#f8faf8' : '#e1e9e8';
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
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
