import { useEffect, useRef, useState } from 'react';

interface SnowParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  sway: number;
  phase: number;
  alpha: number;
  layer: number; // 0 = background, 1 = foreground
}

export default function KabirSnowAvatar() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const isMobile = width < 768;
    const count = isMobile ? 75 : 130;

    const particles: SnowParticle[] = Array.from({ length: count }, () => {
      const layer = Math.random() > 0.35 ? 1 : 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: layer === 1 ? 1.1 + Math.random() * 2.1 : 0.7 + Math.random() * 1.1,
        vy: layer === 1 ? 0.65 + Math.random() * 1.1 : 0.3 + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 0.35,
        sway: 0.3 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        alpha: layer === 1 ? 0.45 + Math.random() * 0.45 : 0.2 + Math.random() * 0.25,
        layer,
      };
    });

    const gustAt = (px: number, py: number) => {
      const radius = isMobile ? 70 : 95;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - px;
        const dy = p.y - py;
        if (dx * dx + dy * dy < radius * radius) {
          p.vx += (dx >= 0 ? 1 : -1) * (1.2 + Math.random() * 1.8);
          p.vy = -0.6 + Math.random() * 1.4;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      setTilt({ x: nx * 5, y: ny * -4 });
      gustAt(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      gustAt(e.clientX, e.clientY);
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) return;

      const dt = Math.min((now - lastTime) / 16.667, 2.2);
      if (isMobile && now - lastTime < 28) return;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += 0.015 * dt;
        p.vx *= 0.96;
        p.vy += (p.layer === 1 ? 0.025 : 0.012) * dt;
        p.vy = Math.min(p.vy, p.layer === 1 ? 1.85 : 0.95);

        p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt;
        p.y += p.vy * dt;

        if (p.y > height + 8) {
          p.y = -8;
          p.x = Math.random() * width;
          p.vx = (Math.random() - 0.5) * 0.35;
        }
        if (p.x > width + 8) p.x = -8;
        if (p.x < -8) p.x = width + 8;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 247, 255, ${p.alpha.toFixed(2)})`;
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#0b0c10',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        touchAction: 'manipulation',
      }}
    >
      {/* Subtle glacial ambient glow behind character */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 'min(82vw, 460px)',
          height: 'min(72vh, 620px)',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(185, 215, 245, 0.12) 0%, rgba(11, 12, 16, 0) 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Ultra-realistic Kabir Singh winter visual with subtle breathing & parallax */}
      <div
        style={{
          position: 'relative',
          height: '88vh',
          maxHeight: '860px',
          width: 'auto',
          aspectRatio: '3 / 4',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0)`,
          transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
          animation: 'kabirBreath 6s ease-in-out infinite',
          WebkitMaskImage:
            'radial-gradient(ellipse 68% 78% at 50% 48%, #000 58%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse 68% 78% at 50% 48%, #000 58%, transparent 100%)',
        }}
      >
        <img
          src="/kabir-snow.png"
          alt="Kabir Singh Winter Character"
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            userSelect: 'none',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* Live drifting snow foreground layer */}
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

      <style jsx>{`
        @keyframes kabirBreath {
          0%,
          100% {
            transform: scale(1) translateY(0px);
          }
          50% {
            transform: scale(1.016) translateY(-4px);
          }
        }
      `}</style>
    </div>
  );
}
