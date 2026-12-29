import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number; // Document-space Y (so scrolling never glitches or resets!)
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  landed: boolean;
  life: number;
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
    const count = prefersReduced ? 22 : isMobile ? 85 : 145;

    // Offscreen document-space pixel collision map for ACTUAL TEXT GLYPHS ONLY
    const SCALE = isMobile ? 1 : 1.5; // High precision glyph sampling
    let docWidth = width;
    let docHeight = Math.max(height, document.documentElement.scrollHeight);
    let mapW = Math.max(1, Math.floor(docWidth * SCALE));
    let mapH = Math.max(1, Math.floor(docHeight * SCALE));
    let textMask = new Uint8Array(mapW * mapH);

    const buildTextCollisionMap = () => {
      docWidth = window.innerWidth;
      docHeight = Math.max(
        window.innerHeight,
        document.documentElement.scrollHeight,
        document.body ? document.body.scrollHeight : 0
      );
      mapW = Math.max(1, Math.floor(docWidth * SCALE));
      mapH = Math.max(1, Math.floor(docHeight * SCALE));

      const offCanvas = document.createElement('canvas');
      offCanvas.width = mapW;
      offCanvas.height = mapH;
      const octx = offCanvas.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      octx.clearRect(0, 0, mapW, mapH);
      octx.save();
      octx.scale(SCALE, SCALE);
      octx.fillStyle = '#ffffff';
      octx.textBaseline = 'alphabetic';

      const scrollX = window.scrollX || window.pageXOffset || 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;

      // Walk ONLY visible text nodes inside main content (ignore hidden/script/style)
      const root = document.querySelector('main') || document.body;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const range = document.createRange();

      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.textContent;
        if (!text || !text.trim()) continue;

        const parentEl = node.parentElement;
        if (!parentEl) continue;

        const tag = parentEl.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;

        const style = window.getComputedStyle(parentEl);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          parseFloat(style.opacity) === 0
        ) {
          continue;
        }

        const fontSize = parseFloat(style.fontSize) || 16;
        // Skip tiny micro-labels so snow interacts realistically with readable text
        if (fontSize < 12) continue;

        octx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

        // Sample word/character positions accurately using Range rects
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch.trim() === '') continue;

          try {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const rect = range.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) continue;

            const docX = rect.left + scrollX;
            // Approximate alphabetic baseline inside the character's line box
            const docBaselineY = rect.top + scrollY + rect.height * 0.78;
            octx.fillText(ch, docX, docBaselineY);
          } catch {
            // Ignore detached text nodes
          }
        }
      }

      octx.restore();

      const imgData = octx.getImageData(0, 0, mapW, mapH).data;
      const newMask = new Uint8Array(mapW * mapH);
      for (let i = 0, p = 3; i < newMask.length; i++, p += 4) {
        // Alpha threshold: solid letter glyph pixel = 1, empty air = 0
        newMask[i] = imgData[p] > 95 ? 1 : 0;
      }
      textMask = newMask;
    };

    const isSolidAt = (docX: number, docY: number): boolean => {
      const mx = Math.floor(docX * SCALE);
      const my = Math.floor(docY * SCALE);
      if (mx < 0 || mx >= mapW || my < 0 || my >= mapH) return false;
      return textMask[my * mapW + mx] === 1;
    };

    // Build initial map and rebuild once fonts/layout settle
    buildTextCollisionMap();
    const settleTimer1 = window.setTimeout(buildTextCollisionMap, 350);
    const settleTimer2 = window.setTimeout(buildTextCollisionMap, 1100);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        buildTextCollisionMap();
      });
    }

    const observer = new MutationObserver(() => {
      window.setTimeout(buildTextCollisionMap, 120);
    });
    const appRoot = document.getElementById('__next') || document.body;
    observer.observe(appRoot, { childList: true, subtree: false });

    const createFlake = (initial = false): Flake => {
      const sy = window.scrollY || window.pageYOffset || 0;
      return {
        x: Math.random() * width,
        y: initial ? sy + Math.random() * height : sy - 10 - Math.random() * 60,
        r: isMobile ? 0.95 + Math.random() * 1.75 : 1.05 + Math.random() * 1.95,
        vy: 0.45 + Math.random() * 0.85,
        vx: -0.15 + Math.random() * 0.3,
        swayAmp: 0.24 + Math.random() * 0.55,
        swayFreq: 0.004 + Math.random() * 0.008,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
        landed: false,
        life: 320 + Math.random() * 320,
      };
    };

    const flakes: Flake[] = Array.from({ length: count }, () => createFlake(true));

    // Touch / Swipe brushes snow off letters cleanly
    const wipeSnowAt = (clientX: number, clientY: number) => {
      const sx = window.scrollX || window.pageXOffset || 0;
      const sy = window.scrollY || window.pageYOffset || 0;
      const docPx = clientX + sx;
      const docPy = clientY + sy;
      const radius = isMobile ? 44 : 60;
      const rSq = radius * radius;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const dx = f.x - docPx;
        const dy = f.y - docPy;
        if (dx * dx + dy * dy < rSq) {
          f.landed = false;
          f.vy = 1.5 + Math.random() * 2.0;
          f.vx = (dx >= 0 ? 1 : -1) * (1.2 + Math.random() * 1.8);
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
      buildTextCollisionMap();
    };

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

      const scrollX = window.scrollX || window.pageXOffset || 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (f.landed) {
          // Stay locked in document coordinates (zero scroll glitch/reset)
          f.life -= dt;
          // If the letter underneath disappeared (e.g. page navigation), fall again
          if (f.life <= 0 || !isSolidAt(f.x, f.y + f.r + 1.5)) {
            f.landed = false;
            f.vy = 0.75;
          }
        } else {
          f.phase += f.swayFreq * dt * 16;
          const nextY = f.y + f.vy * dt;
          const nextX = f.x + (f.vx + Math.sin(f.phase) * f.swayAmp) * dt;

          // Check real letter glyph pixel collision right below the flake
          const footY = nextY + f.r * 0.65;
          if (f.vy > 0 && isSolidAt(nextX, footY)) {
            // Check slope: can the flake slide left or right down the letter's edge?
            const slideStep = 1.6;
            const blockedLeft = isSolidAt(nextX - slideStep, footY + 1.2);
            const blockedRight = isSolidAt(nextX + slideStep, footY + 1.2);

            if (!blockedLeft && blockedRight) {
              // Steep slope to the left — slide down the letter
              f.x = nextX - slideStep * 0.9 * dt;
              f.y = nextY - 0.15 * dt;
            } else if (!blockedRight && blockedLeft) {
              // Steep slope to the right — slide down the letter
              f.x = nextX + slideStep * 0.9 * dt;
              f.y = nextY - 0.15 * dt;
            } else if (!blockedLeft && !blockedRight) {
              // Very sharp tip (like apex of 'A' or 'I') — roll off one side
              f.x = nextX + (f.phase % 2 > 1 ? 1.2 : -1.2) * dt;
              f.y = nextY;
            } else {
              // Flat surface or pocket (like inside 'H', 'U', 'y', 'e', 'F') — settle & stick!
              f.x = nextX;
              f.y = footY - f.r * 0.65;
              f.landed = true;
              f.life = 360 + Math.random() * 360;
            }
          } else {
            f.x = nextX;
            f.y = nextY;
          }

          // Recycle flakes that fall past the bottom of the current viewport + buffer
          if (f.y > scrollY + height + 40 && !f.landed) {
            Object.assign(f, createFlake(false));
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;
        }

        // Convert document coordinates to screen viewport coordinates for rendering
        const screenX = f.x - scrollX;
        const screenY = f.y - scrollY;

        if (screenY >= -15 && screenY <= height + 15) {
          ctx.beginPath();
          ctx.arc(screenX, screenY, f.r, 0, Math.PI * 2);
          ctx.fillStyle = f.landed
            ? `rgba(255, 255, 255, ${Math.min(1, f.alpha + 0.42).toFixed(2)})`
            : `rgba(238, 245, 255, ${f.alpha.toFixed(2)})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer1);
      window.clearTimeout(settleTimer2);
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
