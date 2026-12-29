import { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  isAccent: boolean;
  hasTarget: boolean;
  scattered: boolean;
}

const DODGE_STEPS = [
  { label: 'Do Not Touch', sub: 'Seriously, don’t.' },
  { label: 'Hey, I said don’t.', sub: 'Stay away from me!' },
  { label: 'Stop chasing me!', sub: 'You never listen...' },
  { label: 'Too slow!', sub: 'Give it up already.' },
  { label: 'Okay fine... press me.', sub: 'I warned you.' },
];

export default function KabirSnowAvatar() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [step, setStep] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // offset from screen center in px
  const [exploded, setExploded] = useState(false);
  const [showReset, setShowReset] = useState(false);

  const particlesRef = useRef<Particle[]>([]);
  const shockwaveRef = useRef<{ x: number; y: number; radius: number; alpha: number } | null>(null);
  const lastDodgeTimeRef = useRef(0);

  // Sample crisp particle targets for "TOLD YOU SO."
  const buildMessageTargets = (width: number, height: number): { x: number; y: number }[] => {
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d');
    if (!octx) return [];

    const isMobile = width < 768;
    const fontSize = isMobile ? Math.min(46, Math.floor(width * 0.115)) : Math.min(82, Math.floor(width * 0.065));

    octx.clearRect(0, 0, width, height);
    octx.fillStyle = '#ffffff';
    octx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';

    if (isMobile) {
      octx.fillText('TOLD', width / 2, height * 0.41);
      octx.fillText('YOU SO.', width / 2, height * 0.51);
    } else {
      octx.fillText('TOLD YOU SO.', width / 2, height * 0.46);
    }

    const data = octx.getImageData(0, 0, width, height).data;
    const targets: { x: number; y: number }[] = [];
    const gap = isMobile ? 4 : 5;

    for (let y = 0; y < height; y += gap) {
      for (let x = 0; x < width; x += gap) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 140) {
          targets.push({ x, y });
        }
      }
    }
    return targets;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Swipe / touch scatters the formed snow letters
    const scatterAt = (px: number, py: number) => {
      const list = particlesRef.current;
      const rSq = 55 * 55;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const dx = p.x - px;
        const dy = p.y - py;
        if (dx * dx + dy * dy < rSq) {
          p.hasTarget = false;
          p.scattered = true;
          p.vx += (dx >= 0 ? 1 : -1) * (1.8 + Math.random() * 2.5);
          p.vy = 1.2 + Math.random() * 2.2;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (exploded) scatterAt(e.clientX, e.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (exploded && e.touches.length > 0) {
        scatterAt(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) return;

      const dt = Math.min((now - lastTime) / 16.667, 2.2);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Draw expanding shockwave ring on detonation
      const sw = shockwaveRef.current;
      if (sw) {
        sw.radius += 14 * dt;
        sw.alpha *= 0.92;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(183, 229, 120, ${sw.alpha.toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        if (sw.alpha < 0.015) {
          shockwaveRef.current = null;
        }
      }

      // Animate burst & message-forming snow particles
      const list = particlesRef.current;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];

        if (p.hasTarget) {
          // Smooth spring pull into "TOLD YOU SO." letter shape
          const ax = (p.tx - p.x) * 0.065;
          const ay = (p.ty - p.y) * 0.065;
          p.vx = (p.vx + ax) * 0.84;
          p.vy = (p.vy + ay) * 0.84;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        } else {
          // Free-floating zero-gravity or scattered fall
          p.vx *= 0.97;
          if (p.scattered) {
            p.vy += 0.04 * dt;
          } else {
            p.vy *= 0.97;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }

        if (p.y <= height + 20) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.isAccent
            ? `rgba(183, 229, 120, ${p.alpha.toFixed(2)})`
            : `rgba(245, 250, 255, ${p.alpha.toFixed(2)})`;
          ctx.fill();
        }
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [exploded]);

  const dodgeFarSmoothly = () => {
    const now = performance.now();
    if (now - lastDodgeTimeRef.current < 320) return;
    lastDodgeTimeRef.current = now;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(18);
    }

    const nextStep = step + 1;
    setStep(nextStep);

    // Final step returns smoothly to center so user can finally press it
    if (nextStep >= DODGE_STEPS.length - 1) {
      setPos({ x: 0, y: 0 });
      return;
    }

    // Move far across the viewport so it grabs full attention smoothly
    const maxX = Math.max(75, window.innerWidth * 0.34);
    const maxY = Math.max(130, window.innerHeight * 0.32);

    // Always jump to the opposite / far quadrant from current position
    const dirX = pos.x >= 0 ? -1 : 1;
    const dirY = pos.y >= 0 ? -1 : 1;

    const targetX = dirX * (maxX * (0.72 + Math.random() * 0.28));
    const targetY = dirY * (maxY * (0.68 + Math.random() * 0.32));

    setPos({ x: Math.round(targetX), y: Math.round(targetY) });
  };

  const triggerExplosion = () => {
    if (exploded) return;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([35, 40, 70]);
    }

    const cx = window.innerWidth / 2 + pos.x;
    const cy = window.innerHeight / 2 + pos.y;

    shockwaveRef.current = { x: cx, y: cy, radius: 12, alpha: 0.9 };

    const targets = buildMessageTargets(window.innerWidth, window.innerHeight);
    const total = Math.max(targets.length, 260);
    const newParticles: Particle[] = [];

    for (let i = 0; i < total; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 14;
      const hasT = i < targets.length;
      newParticles.push({
        x: cx + (Math.random() - 0.5) * 30,
        y: cy + (Math.random() - 0.5) * 20,
        tx: hasT ? targets[i].x : cx,
        ty: hasT ? targets[i].y : cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: hasT ? 1.65 + Math.random() * 0.75 : 1.2 + Math.random() * 1.5,
        alpha: 0.75 + Math.random() * 0.25,
        isAccent: Math.random() < 0.22,
        hasTarget: false,
        scattered: false,
      });
    }

    particlesRef.current = newParticles;
    setExploded(true);

    // After 750ms of zero-gravity explosion, pull particles into "TOLD YOU SO."
    window.setTimeout(() => {
      const list = particlesRef.current;
      for (let i = 0; i < targets.length && i < list.length; i++) {
        list[i].hasTarget = true;
      }
      setShowReset(true);
    }, 750);
  };

  const handleInteraction = () => {
    if (step < DODGE_STEPS.length - 1) {
      dodgeFarSmoothly();
    } else {
      triggerExplosion();
    }
  };

  const handleReset = () => {
    particlesRef.current = [];
    shockwaveRef.current = null;
    setExploded(false);
    setShowReset(false);
    setStep(0);
    setPos({ x: 0, y: 0 });
  };

  const current = DODGE_STEPS[Math.min(step, DODGE_STEPS.length - 1)];
  const isReadyToPress = step >= DODGE_STEPS.length - 1;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        touchAction: 'manipulation',
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 25,
        }}
      />

      {!exploded && (
        <button
          type="button"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse' && !isReadyToPress) {
              dodgeFarSmoothly();
            }
          }}
          onClick={handleInteraction}
          style={{
            position: 'relative',
            zIndex: 40,
            transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
            transition: 'transform 0.68s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.3s ease, box-shadow 0.3s ease',
            padding: '18px 28px',
            borderRadius: '22px',
            border: isReadyToPress
              ? '1px solid rgba(183, 229, 120, 0.65)'
              : '1px solid rgba(255, 255, 255, 0.16)',
            background: 'rgba(19, 20, 27, 0.88)',
            backdropFilter: 'blur(10px)',
            color: '#f3f1ec',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            boxShadow: isReadyToPress
              ? '0 14px 36px rgba(183, 229, 120, 0.18)'
              : '0 16px 38px rgba(0, 0, 0, 0.45)',
            userSelect: 'none',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          <span
            style={{
              fontSize: '18px',
              fontWeight: 800,
              letterSpacing: '-0.3px',
              color: isReadyToPress ? '#b7e578' : '#f3f1ec',
            }}
          >
            {current.label}
          </span>
          <span
            style={{
              fontSize: '12px',
              color: '#9c9ea9',
              letterSpacing: '0.2px',
            }}
          >
            {current.sub}
          </span>
        </button>
      )}

      {showReset && (
        <div
          style={{
            position: 'fixed',
            bottom: '36px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 45,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '11px', color: '#9c9ea9', letterSpacing: '0.4px' }}>
            Swipe across the snow text or reset
          </span>
          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '10px 20px',
              borderRadius: '999px',
              border: '1px solid #252733',
              background: '#13141b',
              color: '#b7e578',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}
