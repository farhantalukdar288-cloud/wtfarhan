import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  landed: boolean;
  cardIndex: number;
  offsetX: number;
  life: number;
}

interface CardRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  el: HTMLElement;
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const isMobile = width < 768;
    const count = prefersReduced ? 18 : isMobile ? 65 : 115;

    let cardRects: CardRect[] = [];

    const updateCardRects = () => {
      const cards = Array.from(document.querySelectorAll<HTMLElement>('.cards article'));
      cardRects = cards.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          left: r.left + 8,
          right: r.right - 8,
          top: r.top,
          bottom: r.bottom,
          el,
        };
      });
    };

    const createFlake = (initial = false): Flake => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -10 - Math.random() * 60,
      r: isMobile ? 0.9 + Math.random() * 1.9 : 1.0 + Math.random() * 2.2,
      vy: 0.45 + Math.random() * 0.95,
      vx: -0.18 + Math.random() * 0.36,
      swayAmp: 0.28 + Math.random() * 0.65,
      swayFreq: 0.004 + Math.random() * 0.008,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.4 + Math.random() * 0.5,
      landed: false,
      cardIndex: -1,
      offsetX: 0,
      life: 180 + Math.random() * 220,
    });

    const flakes: Flake[] = Array.from({ length: count }, () => createFlake(true));

    const wipeSnowAt = (px: number, py: number) => {
      const radius = isMobile ? 48 : 65;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const dx = f.x - px;
        const dy = f.y - py;
        if (dx * dx + dy * dy < radius * radius) {
          f.landed = false;
          f.cardIndex = -1;
          f.vy = 1.6 + Math.random() * 2.2;
          f.vx = (dx >= 0 ? 1 : -1) * (1.2 + Math.random() * 2.0);
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        wipeSnowAt(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        wipeSnowAt(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      wipeSnowAt(e.clientX, e.clientY);
    };

    const onScroll = () => {
      updateCardRects();
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      updateCardRects();
    };

    updateCardRects();
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let paused = false;
    let frameCount = 0;

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const render = (now: number) => {
      if (paused) return;

      const dt = Math.min((now - lastTime) / 16.667, 2.2);
      if (isMobile && now - lastTime < 30) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastTime = now;

      frameCount++;
      if (frameCount % 25 === 0) {
        updateCardRects();
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (f.landed && f.cardIndex >= 0 && cardRects[f.cardIndex]) {
          const card = cardRects[f.cardIndex];
          f.x = card.left + f.offsetX;
          f.y = card.top - f.r * 0.4;
          f.life -= dt;

          if (f.life <= 0 || card.top < -20 || card.top > height + 20) {
            f.landed = false;
            f.cardIndex = -1;
            f.vy = 0.9;
          }
        } else {
          f.phase += f.swayFreq * dt * 16;
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(f.phase) * f.swayAmp) * dt;

          if (f.vy > 0 && f.y > 0 && f.y < height) {
            for (let c = 0; c < cardRects.length; c++) {
              const card = cardRects[c];
              if (
                f.x >= card.left &&
                f.x <= card.right &&
                f.y >= card.top - 2 &&
                f.y <= card.top + 6 &&
                Math.random() < 0.45
              ) {
                f.landed = true;
                f.cardIndex = c;
                f.offsetX = f.x - card.left;
                f.life = 220 + Math.random() * 240;
                break;
              }
            }
          }

          if (f.y > height + 10) {
            Object.assign(f, createFlake(false));
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.landed
          ? `rgba(255, 255, 255, ${Math.min(1, f.alpha + 0.35).toFixed(2)})`
          : `rgba(238, 245, 255, ${f.alpha.toFixed(2)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', onVisibility);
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
