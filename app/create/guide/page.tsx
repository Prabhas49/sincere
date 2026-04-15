'use client';

import { useMemo, useState, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import ThemeWrapper from '@/components/ThemeWrapper';

const TEASE_MESSAGES = [
    'Are you sure? 🥺',
    'Try that again cutie 🌸',
    'Nooo, that is illegal 😭',
    'You are supposed to press yes 💕',
    'The yes button looks better anyway 💖',
];

export default function CreateGuidePage() {
    const [noCount, setNoCount] = useState(0);
    const [message, setMessage] = useState('Wanna make a cute little surprise?');
    
    const yesBtnRef = useRef<HTMLAnchorElement>(null);
    const noBtnRef = useRef<HTMLButtonElement>(null);

    const yesScale = 1 + noCount * 0.2;
    const noScale = Math.max(0.5, 1 - noCount * 0.1);

    const handleNo = () => {
        const next = noCount + 1;
        setNoCount(next);
        setMessage(
            next <= TEASE_MESSAGES.length
                ? TEASE_MESSAGES[next - 1]
                : 'Okay fine, but the yes button is still right there 💖',
        );

        if (yesBtnRef.current) gsap.to(yesBtnRef.current, { scale: 1 + (next * 0.2), duration: 0.4 });
        if (noBtnRef.current) gsap.to(noBtnRef.current, { scale: Math.max(0.5, 1 - (next * 0.1)), duration: 0.4 });
        
        if (next >= 3 && noBtnRef.current) {
            const x = (Math.random() - 0.5) * 300;
            const y = (Math.random() - 0.5) * 300;
            gsap.to(noBtnRef.current, { x, y, duration: 0.3 });
        }
    };

    return (
        <ThemeWrapper>
            <div className="cat-box">
                <video src="/gifs/welcome.webm" autoPlay loop muted playsInline className="cat-svg" style={{ borderRadius: '40px', objectFit: 'cover' }} />
            </div>
            
            <h1 className="title">Hey you 💌</h1>
            <p className="intro">
                This is where you make the whole surprise:
                your words, your images, your little moment.
            </p>

            <div className="message-box">{message}</div>

            <div className="btn-group">
                <Link
                    href="/create"
                    ref={yesBtnRef}
                    className="btn-og btn-og-primary"
                    style={{ padding: '18px 45px', fontSize: '1.2rem' }}
                >
                    YES, LET'S GO ✨
                </Link>
                <button
                    ref={noBtnRef}
                    type="button"
                    className="btn-og btn-og-secondary"
                    onClick={handleNo}
                    style={{ padding: '12px 30px', fontSize: '1rem' }}
                >
                    no.. ☁️
                </button>
            </div>

            <div className="mini-note">
                <strong>What you'll do inside:</strong>
                <span>
                    write the message, choose the images, preview the surprise,
                    then publish the final private link.
                </span>
            </div>

            <style jsx>{`
                .cat-box { position: relative; width: 160px; height: 160px; margin: 0 auto 1.5rem; border-radius: 40px; box-shadow: 0 5px 10px rgba(0,0,0,0.05); }
                .cat-svg { width: 100%; height: 100%; }
                
                .title { font-family: var(--font-gaegu), cursive; font-size: 3.5rem; color: var(--og-pink-accent); margin-bottom: 0.5rem; text-shadow: 2px 2px 0px white; }
                .intro { font-size: 1.1rem; line-height: 1.5; margin-top: 10px; }
                
                .message-box { min-height: 2.5rem; margin: 18px 0 8px; font-size: 1.2rem; font-weight: 700; color: #ff4d6d; }
                
                .btn-group { display: flex; flex-direction: column; gap: 15px; align-items: center; justify-content: center; min-height: 200px; }
                
                .mini-note { margin-top: 24px; padding: 20px; border-radius: 24px; background: rgba(255, 255, 255, 0.6); text-align: left; font-size: 0.95rem; border: 2px solid white; }
                .mini-note strong { display: block; color: var(--og-pink-accent); margin-bottom: 6px; }
            `}</style>
        </ThemeWrapper>
    );
}
