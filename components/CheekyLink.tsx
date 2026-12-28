import { MouseEvent, useState } from 'react';
import { useRouter } from 'next/router';

type CheekyLinkProps = {
    href: string;
    label: string;
    className?: string;
};

function playArrowDodgeSound() {
    if (typeof window === 'undefined') return;

    const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) return;

    try {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.075);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.12);
        osc.onended = () => ctx.close().catch(() => {});
    } catch {
        // Audio blocked or unsupported
    }
}

export default function CheekyLink({ href, label, className = '' }: CheekyLinkProps) {
    const router = useRouter();
    const [dodgedOnce, setDodgedOnce] = useState(false);
    const [isDodging, setIsDodging] = useState(false);

    const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
        if (dodgedOnce) return;

        e.preventDefault();
        e.stopPropagation();

        setDodgedOnce(true);
        setIsDodging(true);
        playArrowDodgeSound();

        window.setTimeout(() => {
            setIsDodging(false);
        }, 420);
    };

    return (
        <a
            href={href}
            onClick={handleClick}
            onKeyDown={(e) => {
                if (e.key === 'Enter' && !dodgedOnce) {
                    e.preventDefault();
                    setDodgedOnce(true);
                    setIsDodging(true);
                    playArrowDodgeSound();
                    window.setTimeout(() => setIsDodging(false), 420);
                }
            }}
            className={`cheeky-link ${isDodging ? 'is-dodging' : ''} ${className}`.trim()}
            onAuxClick={(e) => {
                if (!dodgedOnce) e.preventDefault();
            }}
            onContextMenu={(e) => {
                if (!dodgedOnce) e.preventDefault();
            }}
            onDoubleClick={(e) => {
                if (dodgedOnce) {
                    e.preventDefault();
                    router.push(href);
                }
            }}
        >
            <span>{label}</span>
            <span className="cheeky-arrow" aria-hidden="true">→</span>
        </a>
    );
}
