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
    };

    const onTouchMove = (e: TouchEvent) => {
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

          // Slowly melt or fall off if card scrolls off screen
          if (f.life <= 0 || card.top < -20 || card.top > height + 20) {
            f.landed = false;
            f.cardIndex = -1;
            f.vy = 0.9;
          }
        } else {
          f.phase += f.swayFreq * dt * 16;
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(f.phase) * f.swayAmp) * dt;

          // Collision detection with top edge of 01-06 cards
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
import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  drift: number;
}

interface PileCap {
  el: HTMLElement;
  rect: DOMRect;
  heights: Float32Array;
  cols: number;
}

interface AvatarParticle {
  // Normalized base offset relative to avatar center
  bx: number;
  by: number;
  part: "head" | "torso" | "armL" | "armR" | "legL" | "legR";
  r: number;
  alpha: number;
  // Current scatter offset when touched
  sx: number;
  sy: number;
  svx: number;
  svy: number;
  phase: number;
}

const COL_WIDTH = 4;
const MAX_PILE = 12;

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const isMobile = width < 768;
    const FLAKE_COUNT = isMobile ? 65 : 120;

    let caps: PileCap[] = [];
    let avatarZoneEl: HTMLElement | null = null;
    let avatarZoneRect: DOMRect | null = null;

    const buildCaps = () => {
      const oldMap = new Map<HTMLElement, Float32Array>();
      for (const c of caps) oldMap.set(c.el, c.heights);

      const elements = Array.from(
        document.querySelectorAll<HTMLElement>(".cards article")
      );
      caps = elements.map((el) => {
        const rect = el.getBoundingClientRect();
        const cols = Math.max(4, Math.floor(rect.width / COL_WIDTH));
        const prev = oldMap.get(el);
        const heights = new Float32Array(cols);
        if (prev) {
          for (let i = 0; i < Math.min(prev.length, cols); i++) {
            heights[i] = prev[i];
          }
        }
        return { el, rect, heights, cols };
      });

      avatarZoneEl = document.getElementById("snow-avatar-zone");
      avatarZoneRect = avatarZoneEl ? avatarZoneEl.getBoundingClientRect() : null;
    };

    const updateRects = () => {
      for (const c of caps) {
        c.rect = c.el.getBoundingClientRect();
      }
      if (avatarZoneEl) {
        avatarZoneRect = avatarZoneEl.getBoundingClientRect();
      }
    };

    buildCaps();

    const flakes: Flake[] = Array.from({ length: FLAKE_COUNT }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.9,
      vy: 0.45 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.25,
      alpha: 0.35 + Math.random() * 0.45,
      drift: Math.random() * Math.PI * 2,
    }));

    // Build Snow-Particle Human Avatar (~95 particles for ultra-smooth mobile FPS)
    const avatarParticles: AvatarParticle[] = [];
    const addPart = (
      count: number,
      part: AvatarParticle["part"],
      gen: () => { bx: number; by: number }
    ) => {
      for (let i = 0; i < count; i++) {
        const { bx, by } = gen();
        avatarParticles.push({
          bx,
          by,
          part,
          r: 1.15 + Math.random() * 1.1,
          alpha: 0.65 + Math.random() * 0.35,
          sx: 0,
          sy: 0,
          svx: 0,
          svy: 0,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    // Head (circle around y = -28)
    addPart(22, "head", () => {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 7.5;
      return { bx: Math.cos(a) * rad, by: -28 + Math.sin(a) * rad };
    });

    // Torso (y = -18 to +4)
    addPart(30, "torso", () => ({
      bx: (Math.random() - 0.5) * 11,
      by: -18 + Math.random() * 22,
    }));

    // Left & Right Arms
    addPart(11, "armL", () => ({
      bx: -7 - Math.random() * 3,
      by: -15 + Math.random() * 16,
    }));
    addPart(11, "armR", () => ({
      bx: 7 + Math.random() * 3,
      by: -15 + Math.random() * 16,
    }));

    // Left & Right Legs (y = +4 to +24)
    addPart(11, "legL", () => ({
      bx: -3.5 + (Math.random() - 0.5) * 3.5,
      by: 4 + Math.random() * 20,
    }));
    addPart(11, "legR", () => ({
      bx: 3.5 + (Math.random() - 0.5) * 3.5,
      by: 4 + Math.random() * 20,
    }));

    // Avatar walking state inside section 07
    let avatarRelX = 0.25; // 0..1 inside card width
    let avatarDir = 1; // 1 = right, -1 = left
    let walkCycle = 0;

    // Touch / pointer swipe clears snow caps AND scatters avatar particles
    const clearAt = (clientX: number, clientY: number) => {
      for (const c of caps) {
        const r = c.rect;
        if (
          clientX >= r.left - 24 &&
          clientX <= r.right + 24 &&
          clientY >= r.top - 26 &&
          clientY <= r.top + 32
        ) {
          const centerCol = Math.floor((clientX - r.left) / COL_WIDTH);
          for (let offset = -7; offset <= 7; offset++) {
            const idx = centerCol + offset;
            if (idx >= 0 && idx < c.cols) {
              const factor = Math.abs(offset) / 8;
              c.heights[idx] *= factor * 0.4;
            }
          }
        }
      }

      // Scatter snow avatar particles if touched near the avatar
      if (avatarZoneRect) {
        const r = avatarZoneRect;
        if (
          clientX >= r.left &&
          clientX <= r.right &&
          clientY >= r.top &&
          clientY <= r.bottom
        ) {
          const avScreenX = r.left + 36 + avatarRelX * Math.max(40, r.width - 72);
          const avScreenY = r.bottom - 34;
          const dist = Math.hypot(clientX - avScreenX, clientY - avScreenY);
          if (dist < 65) {
            for (const p of avatarParticles) {
              const angle = Math.random() * Math.PI * 2;
              const force = 2.5 + Math.random() * 4.5;
              p.svx += Math.cos(angle) * force;
              p.svy += Math.sin(angle) * force - 1.5;
            }
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => clearAt(e.clientX, e.clientY);
    const onPointerDown = (e: PointerEvent) => clearAt(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      for (let i = 0; i < e.touches.length; i++) {
        clearAt(e.touches[i].clientX, e.touches[i].clientY);
      }
    };
    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      buildCaps();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("scroll", updateRects, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let frameId = 0;
    let lastTime = 0;
    const TARGET_INTERVAL = 1000 / 30; // Smooth 30fps cap for mobile battery & CPU

    const render = (now: number) => {
      frameId = requestAnimationFrame(render);
      if (now - lastTime < TARGET_INTERVAL) return;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // 1. Falling snow & card-top accumulation
      for (const f of flakes) {
        f.drift += 0.015;
        f.x += f.vx + Math.sin(f.drift) * 0.25;
        f.y += f.vy;

        if (f.x < -5) f.x = width + 5;
        if (f.x > width + 5) f.x = -5;

        let landed = false;
        for (const c of caps) {
          const r = c.rect;
          if (r.bottom < 0 || r.top > height) continue;
          if (f.x >= r.left + 4 && f.x <= r.right - 4) {
            const col = Math.floor((f.x - r.left) / COL_WIDTH);
            if (col >= 0 && col < c.cols) {
              const surfaceY = r.top - c.heights[col];
              if (f.y >= surfaceY - 1 && f.y <= r.top + 6) {
                if (c.heights[col] < MAX_PILE) {
                  c.heights[col] = Math.min(MAX_PILE, c.heights[col] + 0.55);
                  if (col > 0) c.heights[col - 1] = Math.min(MAX_PILE, c.heights[col - 1] + 0.25);
                  if (col < c.cols - 1) c.heights[col + 1] = Math.min(MAX_PILE, c.heights[col + 1] + 0.25);
                }
                landed = true;
                break;
              }
            }
          }
        }

        if (landed || f.y > height + 5) {
          f.y = -6 - Math.random() * 20;
          f.x = Math.random() * width;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 243, 255, ${f.alpha})`;
        ctx.fill();
      }

      // 2. Render soft snow pile on card tops
      for (const c of caps) {
        const r = c.rect;
        if (r.bottom < -20 || r.top > height + 20) continue;

        let hasSnow = false;
        for (let i = 0; i < c.cols; i++) {
          if (c.heights[i] > 0.3) {
            hasSnow = true;
            break;
          }
        }
        if (!hasSnow) continue;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(r.left + 6, r.top + 1);
        for (let i = 0; i < c.cols; i++) {
          const px = r.left + i * COL_WIDTH + COL_WIDTH * 0.5;
          const py = r.top - c.heights[i];
          ctx.lineTo(px, py);
        }
        ctx.lineTo(r.right - 6, r.top + 1);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, r.top - MAX_PILE, 0, r.top + 2);
        grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        grad.addColorStop(1, "rgba(210, 228, 250, 0.55)");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }

      // 3. Render Walking Snow-Particle Human Avatar inside Section 07 ("Check It Out")
      if (avatarZoneRect) {
        const r = avatarZoneRect;
        if (r.bottom > 0 && r.top < height && r.width > 60) {
          const walkSpan = Math.max(40, r.width - 72);
          const speed = (isMobile ? 0.55 : 0.75) / walkSpan;
          avatarRelX += avatarDir * speed;

          if (avatarRelX >= 1) {
            avatarRelX = 1;
            avatarDir = -1;
          } else if (avatarRelX <= 0) {
            avatarRelX = 0;
            avatarDir = 1;
          }

          walkCycle += 0.14;
          const baseX = r.left + 36 + avatarRelX * walkSpan;
          const bobY = Math.abs(Math.sin(walkCycle)) * -2.2;
          const baseY = r.bottom - 34 + bobY;

          ctx.save();
          // Clip strictly inside the 07 card bounds
          ctx.beginPath();
          ctx.roundRect(r.left + 2, r.top + 2, r.width - 4, r.height - 4, 14);
          ctx.clip();

          // Subtle snowy ground line under the avatar's feet
          const groundGrad = ctx.createLinearGradient(r.left, r.bottom - 10, r.right, r.bottom);
          groundGrad.addColorStop(0, "rgba(235, 243, 255, 0.05)");
          groundGrad.addColorStop(0.5, "rgba(235, 243, 255, 0.22)");
          groundGrad.addColorStop(1, "rgba(235, 243, 255, 0.05)");
          ctx.fillStyle = groundGrad;
          ctx.fillRect(r.left, r.bottom - 8, r.width, 8);

          const swing = Math.sin(walkCycle);

          for (const p of avatarParticles) {
            // Spring back if scattered by touch
            p.sx += p.svx;
            p.sy += p.svy;
            p.svx *= 0.86;
            p.svy *= 0.86;
            p.sx *= 0.88;
            p.sy *= 0.88;

            let animX = p.bx;
            let animY = p.by;

            // Limb walking motion
            if (p.part === "legL") {
              const t = Math.max(0, (p.by - 4) / 20);
              animX += swing * 5.5 * t;
              animY -= Math.max(0, swing) * 2.5 * t;
            } else if (p.part === "legR") {
              const t = Math.max(0, (p.by - 4) / 20);
              animX -= swing * 5.5 * t;
              animY -= Math.max(0, -swing) * 2.5 * t;
            } else if (p.part === "armL") {
              const t = Math.max(0, (p.by + 15) / 16);
              animX -= swing * 4.5 * t;
            } else if (p.part === "armR") {
              const t = Math.max(0, (p.by + 15) / 16);
              animX += swing * 4.5 * t;
            }

            // Slight forward lean in walking direction
            animX += avatarDir * (-p.by * 0.06);

            // Micro shimmer so it feels made of live snow particles
            const shimmerX = Math.sin(now * 0.004 + p.phase) * 0.65;
            const shimmerY = Math.cos(now * 0.004 + p.phase) * 0.65;

            const px = baseX + animX + p.sx + shimmerX;
            const py = baseY + animY + p.sy + shimmerY;

            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(240, 247, 255, ${p.alpha})`;
            ctx.fill();
          }

          ctx.restore();
        }
      }
    };

    frameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("scroll", updateRects);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 40,
      }}
    />
  );
}
