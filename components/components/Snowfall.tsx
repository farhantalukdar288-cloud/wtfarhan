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

interface AvatarParticle {
  bx: number;
  by: number;
  part: 'head' | 'torso' | 'armL' | 'armR' | 'legL' | 'legR';
  r: number;
  alpha: number;
  sx: number;
  sy: number;
  svx: number;
  svy: number;
  phase: number;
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
    let avatarZoneEl: HTMLElement | null = null;
    let avatarZoneRect: DOMRect | null = null;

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
      avatarZoneEl = document.getElementById('snow-avatar-zone');
      avatarZoneRect = avatarZoneEl ? avatarZoneEl.getBoundingClientRect() : null;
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

    // Snow-Particle Human Avatar for Section 07 ("Check It Out")
    const avatarParticles: AvatarParticle[] = [];
    const addPart = (
      n: number,
      part: AvatarParticle['part'],
      gen: () => { bx: number; by: number }
    ) => {
      for (let i = 0; i < n; i++) {
        const { bx, by } = gen();
        avatarParticles.push({
          bx,
          by,
          part,
          r: 1.15 + Math.random() * 1.1,
          alpha: 0.7 + Math.random() * 0.3,
          sx: 0,
          sy: 0,
          svx: 0,
          svy: 0,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    addPart(22, 'head', () => {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 7.5;
      return { bx: Math.cos(a) * rad, by: -28 + Math.sin(a) * rad };
    });
    addPart(30, 'torso', () => ({
      bx: (Math.random() - 0.5) * 11,
      by: -18 + Math.random() * 22,
    }));
    addPart(11, 'armL', () => ({
      bx: -7 - Math.random() * 3,
      by: -15 + Math.random() * 16,
    }));
    addPart(11, 'armR', () => ({
      bx: 7 + Math.random() * 3,
      by: -15 + Math.random() * 16,
    }));
    addPart(11, 'legL', () => ({
      bx: -3.5 + (Math.random() - 0.5) * 3.5,
      by: 4 + Math.random() * 20,
    }));
    addPart(11, 'legR', () => ({
      bx: 3.5 + (Math.random() - 0.5) * 3.5,
      by: 4 + Math.random() * 20,
    }));

    let avatarRelX = 0.25;
    let avatarDir = 1;
    let walkCycle = 0;

    // Interactive Frost Wipe & Snow Brush on Touch/Move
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

      if (avatarZoneRect) {
        const r = avatarZoneRect;
        if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) {
          const avX = r.left + 36 + avatarRelX * Math.max(40, r.width - 72);
          const avY = r.bottom - 38;
          if (Math.hypot(px - avX, py - avY) < 65) {
            for (let i = 0; i < avatarParticles.length; i++) {
              const p = avatarParticles[i];
              const angle = Math.random() * Math.PI * 2;
              const force = 2.5 + Math.random() * 4.5;
              p.svx += Math.cos(angle) * force;
              p.svy += Math.sin(angle) * force - 1.5;
            }
          }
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

      // Render Walking Snow-Particle Human Avatar inside Section 07 ("Check It Out")
      if (avatarZoneRect) {
        const r = avatarZoneRect;
        if (r.bottom > 0 && r.top < height && r.width > 60) {
          const walkSpan = Math.max(40, r.width - 72);
          const speed = ((isMobile ? 0.55 : 0.75) * dt) / walkSpan;
          avatarRelX += avatarDir * speed;

          if (avatarRelX >= 1) {
            avatarRelX = 1;
            avatarDir = -1;
          } else if (avatarRelX <= 0) {
            avatarRelX = 0;
            avatarDir = 1;
          }

          walkCycle += 0.14 * dt;
          const baseX = r.left + 36 + avatarRelX * walkSpan;
          const bobY = Math.abs(Math.sin(walkCycle)) * -2.2;
          const baseY = r.bottom - 38 + bobY;

          ctx.save();
          ctx.beginPath();
          ctx.rect(r.left + 2, r.top + 2, r.width - 4, r.height - 4);
          ctx.clip();

          const swing = Math.sin(walkCycle);

          for (let i = 0; i < avatarParticles.length; i++) {
            const p = avatarParticles[i];
            p.sx += p.svx;
            p.sy += p.svy;
            p.svx *= 0.86;
            p.svy *= 0.86;
            p.sx *= 0.88;
            p.sy *= 0.88;

            let animX = p.bx;
            let animY = p.by;

            if (p.part === 'legL') {
              const t = Math.max(0, (p.by - 4) / 20);
              animX += swing * 5.5 * t;
              animY -= Math.max(0, swing) * 2.5 * t;
            } else if (p.part === 'legR') {
              const t = Math.max(0, (p.by - 4) / 20);
              animX -= swing * 5.5 * t;
              animY -= Math.max(0, -swing) * 2.5 * t;
            } else if (p.part === 'armL') {
              const t = Math.max(0, (p.by + 15) / 16);
              animX -= swing * 4.5 * t;
            } else if (p.part === 'armR') {
              const t = Math.max(0, (p.by + 15) / 16);
              animX += swing * 4.5 * t;
            }

            animX += avatarDir * (-p.by * 0.06);

            const shimmerX = Math.sin(now * 0.004 + p.phase) * 0.65;
            const shimmerY = Math.cos(now * 0.004 + p.phase) * 0.65;

            const px = baseX + animX + p.sx + shimmerX;
            const py = baseY + animY + p.sy + shimmerY;

            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(245, 250, 255, ${p.alpha.toFixed(2)})`;
            ctx.fill();
          }

          ctx.restore();
        }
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
