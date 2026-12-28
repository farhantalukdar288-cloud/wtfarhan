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
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;

        // First crisp pop
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(620, now);
        osc1.frequency.exponentialRampToValueAtTime(980, now + 0.065);

        gain1.gain.setValueAtTime(0.001, now);
        gain1.gain.exponentialRampToValueAtTime(0.28, now + 0.012);
        gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.1);

        // Second tiny bounce blip
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(840, now + 0.085);
        osc2.frequency.exponentialRampToValueAtTime(1180, now + 0.16);

        gain2.gain.setValueAtTime(0.0001, now + 0.085);
        gain2.gain.exponentialRampToValueAtTime(0.22, now + 0.1);
        gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.085);
        osc2.stop(now + 0.2);

        osc2.onended = () => ctx.close().catch(() => {});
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
