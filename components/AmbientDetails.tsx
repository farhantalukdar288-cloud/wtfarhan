import { useEffect, useState } from 'react';

type Ripple = {
    id: number;
    x: number;
    y: number;
};

export default function AmbientDetails() {
    const [ripples, setRipples] = useState<Ripple[]>([]);
    const [showReturnNote, setShowReturnNote] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        let nextId = 1;
        const timers: number[] = [];

        const handlePointerDown = (e: PointerEvent) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;

            const id = nextId++;
            const x = e.clientX;
            const y = e.clientY;

            setRipples((prev) => [...prev.slice(-5), { id, x, y }]);

            const removeTimer = window.setTimeout(() => {
                setRipples((prev) => prev.filter((item) => item.id !== id));
            }, 720);
            timers.push(removeTimer);
        };

        let leftTab = false;
        const handleVisibility = () => {
            if (document.hidden) {
                leftTab = true;
                return;
            }
            if (leftTab) {
                leftTab = false;
                setShowReturnNote(true);
                const hideTimer = window.setTimeout(() => {
                    setShowReturnNote(false);
                }, 1500);
                timers.push(hideTimer);
            }
        };

        const updateVignette = () => {
            const doc = document.documentElement;
            const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
            const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
            const spread = (66 + progress * 14).toFixed(1);
            const alpha = (0.42 + Math.sin(progress * Math.PI) * 0.16).toFixed(2);
            doc.style.setProperty('--vignette-spread', `${spread}%`);
            doc.style.setProperty('--vignette-alpha', alpha);
        };

        window.addEventListener('pointerdown', handlePointerDown, { passive: true });
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('scroll', updateVignette, { passive: true });
        updateVignette();

        return () => {
            window.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('scroll', updateVignette);
            timers.forEach((t) => window.clearTimeout(t));
        };
    }, []);

    return (
        <>
            <div className="ambient-breath" aria-hidden="true" />
            <div className="ambient-light-leak" aria-hidden="true" />
            <div className="ambient-vignette" aria-hidden="true" />

            <div className="ink-ripple-layer" aria-hidden="true">
                {ripples.map((r) => (
                    <span
                        key={r.id}
                        className="ink-ripple"
                        style={{ left: `${r.x}px`, top: `${r.y}px` }}
                    />
                ))}
            </div>

            <div
                className={`tab-return-note ${showReturnNote ? 'is-visible' : ''}`}
                aria-hidden="true"
            >
                welcome back
            </div>
        </>
    );
}
