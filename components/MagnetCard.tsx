import { ReactNode, PointerEvent, useRef, useState } from 'react';

type MagnetCardProps = {
    children: ReactNode;
    className?: string;
    maxTilt?: number;
};

export default function MagnetCard({
    children,
    className = '',
    maxTilt = 7,
}: MagnetCardProps) {
    const cardRef = useRef<HTMLDivElement>(null);
    const [style, setStyle] = useState<{
        transform: string;
        glareX: number;
        glareY: number;
        active: boolean;
    }>({
        transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
        glareX: 50,
        glareY: 50,
        active: false,
    });

    const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
        const el = cardRef.current;
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
        const y = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);

        const rotateY = (x - 0.5) * maxTilt * 2;
        const rotateX = (0.5 - y) * maxTilt * 2;

        setStyle({
            transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(8px)`,
            glareX: Math.round(x * 100),
            glareY: Math.round(y * 100),
            active: true,
        });
    };

    const resetTilt = () => {
        setStyle({
            transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
            glareX: 50,
            glareY: 50,
            active: false,
        });
    };

    return (
        <div
            ref={cardRef}
            className={`magnet-card ${style.active ? 'is-tilting' : ''} ${className}`.trim()}
            onPointerDown={handlePointerMove}
            onPointerMove={handlePointerMove}
            onPointerUp={resetTilt}
            onPointerLeave={resetTilt}
            onPointerCancel={resetTilt}
            style={{
                transform: style.transform,
                ['--glare-x' as string]: `${style.glareX}%`,
                ['--glare-y' as string]: `${style.glareY}%`,
            }}
        >
            <span className="magnet-glare" aria-hidden="true" />
            <div className="magnet-content">{children}</div>
        </div>
    );
}
