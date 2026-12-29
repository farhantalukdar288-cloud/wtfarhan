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
  surfaceId: number;
  offsetX: number;
  offsetY: number;
  life: number;
}

interface SnowSurface {
  id: number;
  getRect: () => { left: number; right: number; top: number; bottom: number } | null;
  catchChance: number;
  topOffset: number;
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
    const count = prefersReduced ? 20 : isMobile ? 72 : 125;

    let surfaces: SnowSurface[] = [];

    const buildSurfaces = () => {
      const list: SnowSurface[] = [];
      let nextId = 1;

      // 1. Top Navigation bottom border line
      const navEl = document.querySelector<HTMLElement>('.nav');
      if (navEl) {
        list.push({
          id: nextId++,
          getRect: () => {
            if (!document.body.contains(navEl)) return null;
            const r = navEl.getBoundingClientRect();
            return { left: r.left + 6, right: r.right - 6, top: r.bottom - 1, bottom: r.bottom + 2 };
          },
          catchChance: 0.25,
          topOffset: 0,
        });
      }

      // 2. Hero Heading ("Hey, I'm FARHAN.") — per-line character top edges
      const heroTitle = document.querySelector<HTMLElement>('.hero h1, .inner h1');
      if (heroTitle) {
        const walker = document.createTreeWalker(heroTitle, NodeFilter.SHOW_TEXT);
        let textNode: Node | null;
        while ((textNode = walker.nextNode())) {
          const content = textNode.textContent || '';
          for (let i = 0; i < content.length; i++) {
            if (content[i].trim() === '') continue;
            const charIndex = i;
            const nodeRef = textNode;
            list.push({
              id: nextId++,
              getRect: () => {
                if (!document.body.contains(nodeRef)) return null;
                try {
                  const range = document.createRange();
                  range.setStart(nodeRef, charIndex);
                  range.setEnd(nodeRef, charIndex + 1);
                  const r = range.getBoundingClientRect();
                  if (r.width <= 0 || r.height <= 0) return null;
                  return {
                    left: r.left + 1,
                    right: r.right - 1,
                    top: r.top + r.height * 0.14,
                    bottom: r.top + r.height * 0.24,
                  };
                } catch {
                  return null;
                }
              },
              catchChance: 0.32,
              topOffset: 0,
            });
          }
        }
      }

      // 3. Action Buttons ("Get to know me", "Contact me")
      const buttons = Array.from(document.querySelectorAll<HTMLElement>('.primary, .secondary'));
      for (const btn of buttons) {
        list.push({
          id: nextId++,
          getRect: () => {
            if (!document.body.contains(btn)) return null;
            const r = btn.getBoundingClientRect();
            return { left: r.left + 14, right: r.right - 14, top: r.top, bottom: r.bottom };
          },
          catchChance: 0.42,
          topOffset: 0,
        });
      }

      // 4. All Cards & Containers across pages (01-07, info cards, etc.)
      const cards = Array.from(
        document.querySelectorAll<HTMLElement>(
          '.cards article, .info-card, .contactgrid a, .socialgrid a, .interest-card, .note-copy, .chat-box'
        )
      );
      for (const card of cards) {
        list.push({
          id: nextId++,
          getRect: () => {
            if (!document.body.contains(card)) return null;
            const r = card.getBoundingClientRect();
            return { left: r.left + 10, right: r.right - 10, top: r.top, bottom: r.bottom };
          },
          catchChance: 0.48,
          topOffset: 0,
        });
      }

      // 5. Footer top border line
      const footerEl = document.querySelector<HTMLElement>('footer');
      if (footerEl) {
        list.push({
          id: nextId++,
          getRect: () => {
            if (!document.body.contains(footerEl)) return null;
            const r = footerEl.getBoundingClientRect();
            return { left: r.left + 6, right: r.right - 6, top: r.top, bottom: r.bottom };
          },
          catchChance: 0.35,
          topOffset: 0,
        });
      }

      surfaces = list;
    };

    const createFlake = (initial = false): Flake => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -10 - Math.random() * 50,
      r: isMobile ? 0.9 + Math.random() * 1.85 : 1.0 + Math.random() * 2.1,
      vy: 0.45 + Math.random() * 0.9,
      vx: -0.16 + Math.random() * 0.32,
      swayAmp: 0.25 + Math.random() * 0.6,
      swayFreq: 0.004 + Math.random() * 0.008,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.42 + Math.random() * 0.48,
      landed: false,
      surfaceId: -1,
      offsetX: 0,
      offsetY: 0,
      life: 260 + Math.random() * 260,
    });

    const flakes: Flake[] = Array.from({ length: count }, () => createFlake(true));

    // Interactive Touch / Swipe wipes snow off any surface cleanly
    const wipeSnowAt = (px: number, py: number) => {
      const radius = isMobile ? 46 : 62;
      const rSq = radius * radius;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const dx = f.x - px;
        const dy = f.y - py;
        if (dx * dx + dy * dy < rSq) {
          f.landed = false;
          f.surfaceId = -1;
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

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      buildSurfaces();
    };

    // Build surfaces after initial layout settles
    buildSurfaces();
    const settleTimer = window.setTimeout(buildSurfaces, 450);

    // Rebuild surfaces smoothly if route changes (Next.js SPA navigation)
    const observer = new MutationObserver(() => {
      buildSurfaces();
    });
    const appRoot = document.getElementById('__next') || document.body;
    observer.observe(appRoot, { childList: true, subtree: false });

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let paused = false;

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
      if (isMobile && now - lastTime < 28) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastTime = now;

      // Sync exact real-time rects every frame (prevents scroll glitch/jitter)
      const activeRects = new Map<number, { left: number; right: number; top: number; bottom: number }>();
      for (let s = 0; s < surfaces.length; s++) {
        const surf = surfaces[s];
        const rect = surf.getRect();
        if (rect && rect.right > rect.left) {
          activeRects.set(surf.id, rect);
        }
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (f.landed && f.surfaceId !== -1) {
          const rect = activeRects.get(f.surfaceId);
          if (!rect) {
            // Surface no longer exists (e.g., navigated to another page)
            f.landed = false;
            f.surfaceId = -1;
            f.vy = 0.85;
          } else {
            // Lock tightly to surface position during scroll (zero glitch/reset)
            f.x = rect.left + f.offsetX;
            f.y = rect.top + f.offsetY - f.r * 0.35;
            f.life -= dt;

            if (f.life <= 0) {
              f.landed = false;
              f.surfaceId = -1;
              f.vy = 0.85;
            }
          }
        } else {
          f.phase += f.swayFreq * dt * 16;
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(f.phase) * f.swayAmp) * dt;

          if (f.vy > 0 && f.y > -20 && f.y < height + 20) {
            for (let s = 0; s < surfaces.length; s++) {
              const surf = surfaces[s];
              const rect = activeRects.get(surf.id);
              if (!rect) continue;

              if (
                f.x >= rect.left &&
                f.x <= rect.right &&
                f.y >= rect.top - 2 &&
                f.y <= rect.top + 5 &&
                Math.random() < surf.catchChance
              ) {
                f.landed = true;
                f.surfaceId = surf.id;
                f.offsetX = f.x - rect.left;
                f.offsetY = surf.topOffset;
                f.life = 280 + Math.random() * 280;
                break;
              }
            }
          }

          if (f.y > height + 12) {
            Object.assign(f, createFlake(false));
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;
        }

        // Only draw flakes currently inside viewport
        if (f.y >= -15 && f.y <= height + 15) {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = f.landed
            ? `rgba(255, 255, 255, ${Math.min(1, f.alpha + 0.38).toFixed(2)})`
            : `rgba(238, 245, 255, ${f.alpha.toFixed(2)})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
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
