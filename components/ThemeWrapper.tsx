'use client';

import React, { useEffect, useState, useRef } from 'react';
import { gsap } from 'gsap';

interface ThemeWrapperProps {
    children: React.ReactNode;
    showHearts?: boolean;
    containerClass?: string;
    minimal?: boolean;
    noPositioning?: boolean;
    noAnimation?: boolean;
    noZoom?: boolean;
}

const HEARTS = ['❤️', '💖', '✨', '🌸', '☁️', '🧸', '🎀'];

export default function ThemeWrapper({
    children,
    showHearts = true,
    containerClass = 'container',
    minimal = false,
    noPositioning = false,
    noAnimation = false,
    noZoom = false,
}: ThemeWrapperProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const blob1Ref = useRef<SVGSVGElement>(null);
    const blob2Ref = useRef<SVGSVGElement>(null);

    const [floatingHearts, setFloatingHearts] = useState<{id: number, text: string, left: string, duration: number, delay: number, size: number}[]>([]);

    useEffect(() => {
        const hearts = Array.from({ length: 12 }, (_, i) => ({
            id: i,
            text: HEARTS[Math.floor(Math.random() * HEARTS.length)],
            left: `${Math.random() * 100}vw`,
            duration: Math.random() * 15 + 10,
            delay: Math.random() * 10,
            size: Math.random() * 20 + 15,
        }));
        setFloatingHearts(hearts);
    }, []);

    // ── Auto Zoom-Out ──────────────────────────────────────────────────────────
    // Measures the card's natural size and scales it down so it always fits
    // in the viewport without scrolling. Never zooms IN (max scale = 1).
    // Only applies to single-screen card layouts (gift experience), NOT scrollable pages.
    useEffect(() => {
        if (noZoom) return;

        const el = containerRef.current;
        if (!el) return;

        const applyZoom = () => {
            // Reset zoom so we measure natural (un-scaled) dimensions
            el.style.zoom = '1';

            const vw = window.innerWidth;
            const vh = window.innerHeight;

            // Natural dimensions after zoom reset
            const naturalW = el.scrollWidth;
            const naturalH = el.scrollHeight;

            // How much we'd need to scale to fit each axis (with breathing room)
            const scaleH = (vh * 0.90) / naturalH;
            const scaleW = (vw * 0.94) / naturalW;

            // Use the smaller scale so it fits both axes; clamp: never go above 1 (no zoom-in)
            const scale = Math.min(1, scaleH, scaleW);
            const clamped = Math.max(0.5, scale); // floor at 50% so it's never unreadable

            el.style.zoom = String(clamped);
        };

        // Run once after paint
        applyZoom();

        // Re-run whenever the card content changes size (e.g. screen switching)
        const ro = new ResizeObserver(applyZoom);
        ro.observe(el);

        // Re-run on window resize (orientation change, browser chrome resize)
        window.addEventListener('resize', applyZoom);

        return () => {
            ro.disconnect();
            window.removeEventListener('resize', applyZoom);
            el.style.zoom = '1';
        };
    }, [noZoom]);
    // ──────────────────────────────────────────────────────────────────────────

    useEffect(() => {
        if (noAnimation) return;

        // Delay GSAP so it runs after zoom is applied
        const timer = setTimeout(() => {
            if (containerRef.current) {
                gsap.fromTo(
                    containerRef.current,
                    { y: 40, opacity: 0 },
                    { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out' }
                );
            }
        }, 50);

        // Animate Blobs
        if (blob1Ref.current && blob2Ref.current) {
            gsap.to(blob1Ref.current, {
                x: '20vw',
                y: '10vh',
                rotate: 360,
                duration: 20,
                repeat: -1,
                yoyo: true,
                ease: 'none',
            });
            gsap.to(blob2Ref.current, {
                x: '-15vw',
                y: '-20vh',
                rotate: -360,
                duration: 25,
                repeat: -1,
                yoyo: true,
                ease: 'none',
            });
        }

        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="theme-wrapper">
            
            {/* Morphing Blobs */}
            {!minimal && (
                <div className="blob-container">
                    <svg ref={blob1Ref} className="blob blob-1" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                        <path fill="#F5E0E6" d="M44.7,-76.4C58.1,-69.2,69.2,-58.1,76.4,-44.7C83.7,-31.3,87.1,-15.7,85.2,-0.9C83.3,14,76.2,28,66,39.3C55.8,50.6,42.5,59.3,28.8,65.6C15.1,71.9,1.1,75.8,-13.1,74.1C-27.3,72.4,-41.7,65.1,-53.8,54.7C-65.9,44.3,-75.7,30.8,-79.8,15.8C-83.9,0.8,-82.3,-15.7,-75.4,-29.8C-68.5,-43.9,-56.3,-55.6,-42.6,-62.7C-28.9,-69.8,-14.4,-72.3,0.3,-72.8C15.1,-73.3,31.2,-71.8,44.7,-76.4Z" transform="translate(100 100)" />
                    </svg>
                    <svg ref={blob2Ref} className="blob blob-2" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                        <path fill="#E8E0F0" d="M38.1,-65.8C49.1,-58.3,57.5,-47.5,64.2,-35.6C70.9,-23.7,75.9,-10.8,75.4,1.9C74.9,14.6,68.9,27.1,60.1,37.3C51.3,47.5,39.7,55.4,27,61.4C14.3,67.4,0.5,71.5,-13.2,69.5C-26.9,67.5,-40.5,59.4,-51.7,48.8C-62.9,38.2,-71.7,25.1,-75.4,10.6C-79.1,-3.9,-77.7,-19.8,-70.6,-33.1C-63.5,-46.4,-50.7,-57.1,-37.2,-63.3C-23.7,-69.5,-9.5,-71.2,2.5,-75.5C14.5,-79.8,27.1,-73.3,38.1,-65.8Z" transform="translate(100 100)" />
                    </svg>
                </div>
            )}

            {showHearts && !minimal && (
                <div className="bg-hearts" aria-hidden="true">
                    {floatingHearts.map((heart) => (
                        <div
                            key={heart.id}
                            className="heart-float"
                            style={{
                                left: heart.left,
                                fontSize: `${heart.size}px`,
                                animationDuration: `${heart.duration}s`,
                                animationDelay: `${heart.delay}s`,
                            }}
                        >
                            {heart.text}
                        </div>
                    ))}
                </div>
            )}

            <div className="page-vignette" aria-hidden="true" />
            <div className="grain-overlay" aria-hidden="true" />

            <div className="theme-content">
                <div ref={containerRef} className={containerClass}>
                    {children}
                </div>
            </div>

            <style jsx>{`
                .theme-wrapper {
                    min-height: 100vh;
                    position: relative;
                    overflow-x: hidden;
                    background: linear-gradient(160deg, #FFFFFF 0%, #FFF5F7 15%, #FCE4EC 35%, #F8BBD0 55%, #FAC8D8 75%, #FFF0F5 100%);
                    font-family: var(--font-quicksand), sans-serif;
                    color: var(--og-text);
                    display: block;
                }

                .theme-content {
                    position: relative;
                    z-index: 10;
                    width: 100%;
                    min-height: 100vh;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: ${noPositioning ? 'flex-start' : 'center'};
                }

                .grain-overlay {
                    position: fixed;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                    z-index: 5;
                    opacity: 0.12;
                    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='1' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
                }

                .page-vignette {
                    position: fixed;
                    inset: 0;
                    background: radial-gradient(circle at center, transparent 40%, rgba(200, 160, 170, 0.04) 100%);
                    pointer-events: none;
                    z-index: 4;
                }

                .blob-container {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: 1;
                    pointer-events: none;
                }

                .blob {
                    position: absolute;
                    width: 60vw;
                    height: 60vw;
                    filter: blur(80px);
                    opacity: 0.6;
                }

                .blob-1 {
                    top: -10%;
                    left: -10%;
                }

                .blob-2 {
                    bottom: -10%;
                    right: -10%;
                }

                .bg-hearts {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: 3;
                    pointer-events: none;
                }

                .heart-float {
                    position: absolute;
                    opacity: 0;
                    animation: floatUp linear infinite;
                    bottom: -10vh;
                    text-shadow: 0 2px 5px rgba(255, 133, 161, 0.2);
                    will-change: transform, opacity;
                    transform: translate3d(0, 0, 0);
                }

                @keyframes floatUp {
                    0% { transform: translate3d(0, 0, 0) rotate(0deg) scale(0.5); opacity: 0; }
                    10% { opacity: 0.8; }
                    90% { opacity: 0.8; }
                    100% { transform: translate3d(0, -120vh, 0) rotate(360deg) scale(1.2); opacity: 0; }
                }

                :global(.editor-container), :global(.container) {
                    width: min(92vw, 800px);
                    margin: 0 auto;
                    padding: clamp(2rem, 5vw, 4rem) 0;
                    text-align: center;
                    position: relative;
                    z-index: 10;
                }

                :global(.preview-container) {
                    width: 100vw;
                    max-width: 100%;
                    padding: 0;
                    margin: 0;
                    position: relative;
                    z-index: 10;
                }

                @media (max-width: 480px) {
                    :global(.editor-container), :global(.container) {
                        width: 96vw;
                        padding: 1.5rem 0;
                    }
                }
            `}</style>
        </div>
    );
}
