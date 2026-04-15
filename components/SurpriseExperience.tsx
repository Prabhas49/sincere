'use client';

import React, { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Pencil, Lock, Gift } from 'lucide-react';
import { GiftData } from '@/lib/types';
import ThemeWrapper from './ThemeWrapper';

interface SurpriseExperienceProps {
    gift: GiftData;
    editable?: boolean;
    noWrapper?: boolean;
    previewMode?: boolean;
    disableIntroEditing?: boolean;
    onGiftChange?: (updates: Partial<GiftData>) => void;
    onPhotoChange?: (index: number, value: string) => void;
    onPhotoNoteChange?: (index: number, value: string) => void;
    onMainImageUpload?: (event: React.ChangeEvent<HTMLInputElement>, key: 'introImage' | 'celebrationImage' | 'letterImage') => void;
    onMemoryUpload?: (event: React.ChangeEvent<HTMLInputElement>, index: number) => void;
    onPreview?: () => void;
    externalShowPencils?: boolean;
    onShowPencilsChange?: (show: boolean) => void;
}

function getMediaEmbed(url?: string): { embedUrl: string | null; provider: 'spotify' | 'youtube' | null } {
    if (!url) return { embedUrl: null, provider: null };
    const trimmed = url.trim();
    if (!trimmed) return { embedUrl: null, provider: null };

    if (trimmed.includes('open.spotify.com/embed/')) {
        return { embedUrl: trimmed, provider: 'spotify' };
    }

    const trackMatch = trimmed.match(/open\.spotify\.com\/track\/([A-Za-z0-9]+)/);
    if (trackMatch) {
        return {
            embedUrl: `https://open.spotify.com/embed/track/${trackMatch[1]}?utm_source=generator&theme=0`,
            provider: 'spotify',
        };
    }

    if (trimmed.includes('youtube.com/embed/')) {
        return { embedUrl: trimmed, provider: 'youtube' };
    }

    const youtubeWatchMatch = trimmed.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
    if (trimmed.includes('youtube.com/watch') && youtubeWatchMatch) {
        return {
            embedUrl: `https://www.youtube.com/embed/${youtubeWatchMatch[1]}`,
            provider: 'youtube',
        };
    }

    const youtubeShortsMatch = trimmed.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/);
    if (youtubeShortsMatch) {
        return {
            embedUrl: `https://www.youtube.com/embed/${youtubeShortsMatch[1]}`,
            provider: 'youtube',
        };
    }

    const youtubeShortMatch = trimmed.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/);
    if (youtubeShortMatch) {
        return {
            embedUrl: `https://www.youtube.com/embed/${youtubeShortMatch[1]}`,
            provider: 'youtube',
        };
    }

    return { embedUrl: null, provider: null };
}

const PRANK_MESSAGES = ["Hehe, wrong one! 🙈", "Pleaseee? 🥺💕", "Pretty please? 🌸", "You're so close! ✨", "Just one lil click! 💗"];

/**
 * Inline Editable Text Component
 */
function EditableText({ 
    value, 
    onChange, 
    editable, 
    showPencil,
    className = "", 
    multiline = false,
    placeholder = "Type here..."
}: { 
    value: string; 
    onChange: (val: string) => void; 
    editable: boolean; 
    showPencil?: boolean;
    className?: string;
    multiline?: boolean;
    placeholder?: string;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

    useEffect(() => {
        if (isEditing) {
            inputRef.current?.focus();
        }
    }, [isEditing]);

    if (!editable) {
        return <span className={className}>{value || placeholder}</span>;
    }

    if (isEditing) {
        const commonProps = {
            ref: inputRef as any,
            value,
            onChange: (e: any) => onChange(e.target.value),
            onBlur: () => setIsEditing(false),
            onKeyDown: (e: any) => e.key === 'Enter' && !multiline && setIsEditing(false),
            className: `editable-input-field ${className}`,
            placeholder
        };

        return (
            <div className={`editable-editing-container ${className}`}>
                {multiline ? <textarea {...commonProps} rows={3} /> : <input type="text" {...commonProps} />}
                <button className="edit-done-btn" onClick={() => setIsEditing(false)}>OK</button>
            </div>
        );
    }

    return (
        <span className={`editable-trigger-container ${className} ${!value ? 'placeholder' : ''}`}>
            {value || placeholder}
            {showPencil && (
                <span 
                    className="edit-pencil-btn" 
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsEditing(true);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            setIsEditing(true);
                        }
                    }}
                    title="Edit text"
                >
                    <Pencil size={14} />
                </span>
            )}
        </span>
    );
}

export default function SurpriseExperience({
    gift,
    editable = false,
    noWrapper = false,
    previewMode = false,
    disableIntroEditing = false,
    onGiftChange,
    onPhotoChange,
    onPhotoNoteChange,
    onMainImageUpload,
    onMemoryUpload,
    onPreview,
    externalShowPencils,
    onShowPencilsChange,
}: SurpriseExperienceProps) {
    const mediaEmbed = getMediaEmbed(gift.musicUrl);
    const [screen, setScreen] = useState<'screen-intro' | 'screen-1' | 'screen-2' | 'screen-memories' | 'screen-song' | 'screen-letter' | 'screen-coupons' | 'screen-polaroid'>('screen-intro');
    const [introPhase, setIntroPhase] = useState(0);
    const [noClickCount, setNoClickCount] = useState(0);
    const [prankMessage, setPrankMessage] = useState(gift.questionText || "Do you love me? ❤️");
    const [internalShowPencils, setInternalShowPencils] = useState(false);
    
    // Support both internal and external control for Magic Edit
    const showPencils = externalShowPencils !== undefined ? externalShowPencils : internalShowPencils;
    const setShowPencils = (val: boolean) => {
        if (onShowPencilsChange) {
            onShowPencilsChange(val);
        } else {
            setInternalShowPencils(val);
        }
    };
    const [polaroidUnlocked, setPolaroidUnlocked] = useState(false);
    const [polaroidInput, setPolaroidInput] = useState('');
    const [polaroidError, setPolaroidError] = useState(false);
    const [polaroidWrongAttempts, setPolaroidWrongAttempts] = useState(0);
    const [polaroidShowHint, setPolaroidShowHint] = useState(false);
    
    // Cinematic Intro Sequence
    useEffect(() => {
        if (screen !== 'screen-intro') return;

        const timer1 = setTimeout(() => setIntroPhase(1), 3500);
        const timer2 = setTimeout(() => setIntroPhase(2), 7500);
        const timer3 = setTimeout(() => {
            showScreen('screen-1');
        }, 10500);

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
        };
    }, [screen]);

    const yesBtnRef = useRef<HTMLButtonElement>(null);
    const noBtnRef = useRef<HTMLButtonElement>(null);
    const screenRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
    const btnGroupRef = useRef<HTMLDivElement>(null);

    const showScreen = (id: typeof screen) => {
        const currentScreen = screenRefs.current[screen];
        const nextScreen = screenRefs.current[id];

        if (currentScreen && nextScreen) {
            const tl = gsap.timeline();
            tl.to(currentScreen, { 
                opacity: 0, 
                y: -30, 
                scale: 0.96,
                duration: 0.4, 
                ease: 'power2.inOut',
                onComplete: () => setScreen(id)
            });
            tl.fromTo(nextScreen, 
                { opacity: 0, y: 30, scale: 0.96 }, 
                { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(1.7)' }
            );
        } else {
            setScreen(id);
        }
        
        if (id === 'screen-2') {
            const end = Date.now() + (3 * 1000);
            const colors = ['#FF4D6D', '#FFB6C1', '#DBCDF0'];

            let frameCount = 0;
            (function frame() {
                // Throttle to every 3rd frame to reduce GPU pressure on mobile
                if (frameCount++ % 3 === 0) {
                    confetti({
                        particleCount: 5,
                        angle: 60,
                        spread: 65,
                        origin: { x: 0 },
                        colors: colors,
                        gravity: 0.85,
                        ticks: 300,
                        shapes: ['square', 'circle']
                    });
                    confetti({
                        particleCount: 5,
                        angle: 120,
                        spread: 65,
                        origin: { x: 1 },
                        colors: colors,
                        gravity: 0.85,
                        ticks: 300,
                        shapes: ['square', 'circle']
                    });
                }

                if (Date.now() < end) {
                    requestAnimationFrame(frame);
                }
            }());
            
            // Stagger animation for the gift grid
            setTimeout(() => {
                const gridCards = document.querySelectorAll('.gift-grid-5 .gift-card');
                if (gridCards.length) {
                    gsap.fromTo(gridCards, 
                        { opacity: 0, y: 60, scale: 0.85, rotateX: 20 },
                        { 
                            opacity: 1, 
                            y: 0, 
                            scale: 1, 
                            rotateX: 0, 
                            duration: 0.8, 
                            stagger: 0.12, 
                            ease: 'back.out(1.5)', 
                            clearProps: 'all' 
                        }
                    );
                }
            }, 600);
        }
    };

    const handleNoClick = () => {
        if (!noBtnRef.current || !yesBtnRef.current) return;
        
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([30, 50, 30]);

        const nextCount = noClickCount + 1;
        setNoClickCount(nextCount);
        
        // Cycle cute prank messages
        if (nextCount <= PRANK_MESSAGES.length) {
            setPrankMessage(PRANK_MESSAGES[nextCount - 1]);
        } else {
            setPrankMessage("Okay fine, but YES is right there! 🥹💖");
        }

        // Yes button grows bigger with each click on No
        const yesScale = 1 + (nextCount * 0.25);
        gsap.to(yesBtnRef.current, { 
            scale: yesScale, 
            duration: 0.4, 
            ease: 'back.out(2)' 
        });

        // Teleport logic for the No button
        if (nextCount >= 3) {
            const x = (Math.random() - 0.5) * 400;
            const y = (Math.random() - 0.5) * 400;
            gsap.to(noBtnRef.current, { 
                x, 
                y, 
                duration: 0.3,
                ease: 'power2.out'
            });
        } else {
            // Tiny nudge/scale for first few clicks
            const noScale = Math.max(0.7, 1 - (nextCount * 0.1));
            gsap.to(noBtnRef.current, { 
                scale: noScale, 
                duration: 0.3, 
                ease: 'power2.out' 
            });
        }
    };

    const handleUpdate = (updates: Partial<GiftData>) => {
        onGiftChange?.(updates);
    };

    const introEditable = editable && !disableIntroEditing;

    const content = (
        <>
            {/* Global Magic Edit Toggle - Only show if not controlled externally */}
            {editable && externalShowPencils === undefined && (
                <div className="magic-edit-wrapper">
                    <button 
                        className={`magic-edit-toggle ${showPencils ? 'active' : ''}`}
                        onClick={() => setShowPencils(!showPencils)}
                        title={showPencils ? "Disable Magic Edit" : "Enable Magic Edit"}
                    >
                        <Pencil size={20} />
                    </button>
                    {!showPencils && (
                        <div className="magic-edit-note">
                            <span>Magic Edit! ✨</span>
                        </div>
                    )}
                </div>
            )}

            {/* Screen 0: Cinematic Intro */}
            <section
                ref={el => { screenRefs.current['screen-intro'] = el as HTMLDivElement }}
                id="screen-intro"
                className={`screen ${screen === 'screen-intro' ? 'active' : ''}`}
            >
                <div className="cinematic-container">
                    <AnimatePresence mode="wait">
                        {introPhase === 0 && (
                            <motion.div
                                key="phase-0"
                                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -20, scale: 1.05 }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className="cinematic-text-wrap"
                            >
                                <h1 className="cinematic-name">
                                    <span className="cinematic-greeting-inline">Hello,</span>
                                    <EditableText 
                                        value={gift.recipientName} 
                                        onChange={val => handleUpdate({ recipientName: val })}
                                        editable={introEditable}
                                        showPencil={showPencils}
                                        className="shimmer-text"
                                    />
                                    <span className="shimmer-text">! ✨</span>
                                </h1>
                            </motion.div>
                        )}
                        {introPhase === 1 && (
                            <motion.div
                                key="phase-1"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className="cinematic-text-wrap"
                            >
                                <p className="cinematic-narrative">
                                    <span className="cinematic-sender shimmer-text"><EditableText 
                                            value={gift.senderName} 
                                            onChange={val => handleUpdate({ senderName: val })}
                                            editable={introEditable}
                                            showPencil={showPencils}
                                        /> </span>
                                    <span><EditableText 
                                            value={gift.introNarrative || "created something special for you. 💖"} 
                                            onChange={val => handleUpdate({ introNarrative: val })}
                                            editable={introEditable}
                                            showPencil={showPencils}
                                        /></span>
                                </p>
                            </motion.div>
                        )}
                        {introPhase === 2 && (
                            <motion.div
                                key="phase-2"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 1.1 }}
                                transition={{ duration: 1.2, ease: "easeOut" }}
                                className="cinematic-text-wrap"
                            >
                                <p className="cinematic-final"><EditableText 
                                        value={gift.introFinal || "We hope you enjoy what they made you."} 
                                        onChange={val => handleUpdate({ introFinal: val })}
                                        editable={introEditable}
                                        showPencil={showPencils}
                                    /></p>
                                <motion.div 
                                    className="cinematic-sparkle"
                                    animate={{ 
                                        scale: [1, 1.2, 1],
                                        opacity: [0.5, 1, 0.5]
                                    }}
                                    transition={{ repeat: Infinity, duration: 2 }}
                                >
                                    ✨
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </section>

            {/* Screen 1: The Question */}

            <section 
                ref={el => { screenRefs.current['screen-1'] = el as HTMLDivElement }}
                id="screen-1" 
                className={`screen ${screen === 'screen-1' ? 'active' : ''}`}
            >
                <div className="cat-box heart-pulse">
                    <video 
                        src={(noClickCount > 0) ? "/gifs/NO.webm" : "/gifs/welcome.webm"} 
                        autoPlay loop muted playsInline 
                        className="cat-svg" 
                        style={{ borderRadius: '40px', objectFit: 'cover' }} 
                    />
                </div>

                <div className="minimal-content">
                    <h1 className="shimmer-text">
                        <EditableText 
                            value={gift.openingTitle || `Hi ${gift.recipientName}!`} 
                            onChange={val => handleUpdate({ openingTitle: val })}
                            editable={editable}
                            showPencil={showPencils}
                        />
                    </h1>

                    <div className="message-box">
                        <EditableText 
                            value={prankMessage} 
                            onChange={val => handleUpdate({ questionText: val })}
                            editable={editable}
                            showPencil={showPencils}
                        />
                    </div>

                    <div className="btn-group" ref={btnGroupRef}>
                        <button 
                            ref={yesBtnRef}
                            id="yes-btn" 
                            className="btn-og btn-og-primary"
                            onClick={() => showScreen('screen-2')}
                            style={{ padding: '20px 50px', fontSize: '1.5rem' }}
                        >
                            <EditableText 
                                value={gift.yesButtonText || "YES! ✨"} 
                                onChange={val => handleUpdate({ yesButtonText: val })}
                                editable={editable}
                                showPencil={showPencils}
                            />
                        </button>
                        <button 
                            ref={noBtnRef}
                            id="no-btn" 
                            className="btn-og btn-og-secondary no-btn-prank"
                            onClick={handleNoClick}
                            style={{ padding: '12px 30px', fontSize: '1.1rem' }}
                        >
                            <EditableText 
                                value={gift.noButtonText || "No.. ☁️"} 
                                onChange={val => handleUpdate({ noButtonText: val })}
                                editable={editable}
                                showPencil={showPencils}
                            />
                        </button>
                    </div>
                </div>
            </section>

            {/* Screen 2: Gifts Menu */}
            <section 
                ref={el => { screenRefs.current['screen-2'] = el as HTMLDivElement }}
                id="screen-2" 
                className={`screen ${screen === 'screen-2' ? 'active' : ''}`}
            >
                <div className="cat-box">
                    <video src="/gifs/yes.webm" autoPlay loop muted playsInline className="cat-svg" style={{ borderRadius: '40px', objectFit: 'cover' }} />
                </div>

                <div className="minimal-content">
                    <h1 className="title-premium">
                        <EditableText
                            value={gift.giftTitle || 'Yayyyy! My Heart is Yours! 🌸'}
                            onChange={val => handleUpdate({ giftTitle: val })}
                            editable={editable}
                            showPencil={showPencils}
                        />
                    </h1>
                    <p className="gift-intro-subtitle">
                        <EditableText
                            value={gift.giftSubtitle || "Here's your surprise ✨"}
                            onChange={val => handleUpdate({ giftSubtitle: val })}
                            editable={editable}
                            showPencil={showPencils}
                        />
                    </p>

                    <div className="gift-grid-5">
                        {[
                            { key: 'screen-memories' as const, label: 'Memories', desc: 'Photo wall', icon: '📸' },
                            { key: 'screen-song' as const, label: 'Song', desc: 'Our soundtrack', icon: '🎵' },
                            { key: 'screen-letter' as const, label: 'Letter', desc: 'A note for you', icon: '💌' },
                            { key: 'screen-coupons' as const, label: 'Coupons', desc: 'Little promises', icon: '🌸' },
                            { key: 'screen-polaroid' as const, label: 'Secret', desc: 'Locked memory', icon: '🔐' },
                        ].map((item, index) => (
                            <button
                                key={item.key}
                                type="button"
                                className="gift-card"
                                onClick={() => showScreen(item.key)}
                                style={{
                                    ['--card-delay' as any]: `${index * 0.08}s`,
                                    ['--card-accent' as any]: ['#ff6b8a', '#6c63ff', '#ff8fab', '#ff9f68', '#8f5cff'][index],
                                    ['--card-accent-soft' as any]: ['rgba(255,107,138,0.14)', 'rgba(108,99,255,0.14)', 'rgba(255,143,171,0.14)', 'rgba(255,159,104,0.14)', 'rgba(143,92,255,0.14)'][index],
                                }}
                            >
                                <span className="gc-glow" />
                                <div className="gift-icon-container">
                                    <span className="gc-emoji">{item.icon}</span>
                                </div>
                                <label>{item.label}</label>
                                <div className="gc-desc">{item.desc}</div>
                                <div className="gc-arrow">Open</div>
                            </button>
                        ))}
                    </div>

                    {previewMode && onPreview && (
                        <button type="button" className="btn-og btn-og-primary" onClick={onPreview} style={{ marginTop: '1.5rem' }}>
                            <Gift size={18} style={{ marginRight: '8px' }} />
                            Preview Gift
                        </button>
                    )}
                </div>
            </section>

            {/* Memories Screen */}
            <section
                ref={el => { screenRefs.current['screen-memories'] = el as HTMLDivElement }}
                id="screen-memories"
                className={`screen ${screen === 'screen-memories' ? 'active' : ''}`}
            >
                <h1 className="title-premium">
                    <EditableText
                        value={gift.memoryTitle || 'Our Moments 📸'}
                        onChange={val => handleUpdate({ memoryTitle: val })}
                        editable={editable}
                        showPencil={showPencils}
                    />
                </h1>
                <div className="photo-container-premium">
                    <div className="photo-wall">
                        {(gift.photos || []).map((photo, index) => (
                            <div
                                key={`${photo}-${index}`}
                                className="polaroid-premium"
                                style={{
                                    ['--rot' as any]: index % 2 === 0 ? '-3deg' : '4deg',
                                    ['--delay' as any]: `${index * 0.1}s`
                                }}
                            >
                                <div className="polaroid-inner">
                                    {photo ? (
                                        <img src={photo} alt={`Memory ${index + 1}`} />
                                    ) : null}
                                    <div className="polaroid-overlay">
                                        <EditableText
                                            value={gift.photoNotes?.[index] || 'Add a note...'}
                                            onChange={val => onPhotoNoteChange?.(index, val)}
                                            editable={editable}
                                            showPencil={showPencils}
                                            className="polaroid-note"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <button className="btn-og btn-og-secondary back-btn" onClick={() => showScreen('screen-2')}>
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} /> Back
                </button>
            </section>

            {/* Song Screen */}
            <section 
                ref={el => { screenRefs.current['screen-song'] = el as HTMLDivElement }}
                id="screen-song" 
                className={`screen ${screen === 'screen-song' ? 'active' : ''}`}
            >
                <h1 className="title-premium">
                    <EditableText 
                        value={gift.letterTitle || "Our Aura 💿"} 
                        onChange={val => handleUpdate({ letterTitle: val })}
                        editable={editable}
                        showPencil={showPencils}
                    />
                </h1>
                {gift.letterSubtitle && <p className="section-support">{gift.letterSubtitle}</p>}
                <div className="vinyl-container">
                    <div className="vinyl-record vinyl-spin">
                        <div className="vinyl-center"></div>
                    </div>
                    <div className="song-player-container">
                        {mediaEmbed?.embedUrl ? (
                            <div className={`media-wrapper ${mediaEmbed.provider}`}>
                                <iframe
                                    src={mediaEmbed.embedUrl}
                                    width="100%"
                                    height="100%"
                                    frameBorder="0"
                                    allow={mediaEmbed.provider === 'youtube'
                                        ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                                        : 'autoplay; encrypted-media;'}
                                    allowFullScreen={mediaEmbed.provider === 'youtube'}
                                    className="media-iframe"
                                />
                            </div>
                        ) : gift.musicUrl ? (
                            <div className="song-fallback-card">
                                <p className="song-fallback-copy">Open the song that was picked for this gift.</p>
                                <a href={gift.musicUrl} target="_blank" rel="noreferrer" className="btn-og btn-og-primary song-link-btn">
                                    Open Song
                                </a>
                            </div>
                        ) : (
                            <div className="media-wrapper spotify">
                                <iframe
                                    src="https://open.spotify.com/embed/track/1CS7Sd1u5tW6khpmpsqBh7?utm_source=generator&theme=0"
                                    width="100%"
                                    height="100%"
                                    frameBorder="0"
                                    allow="autoplay; encrypted-media;"
                                    className="media-iframe"
                                />
                            </div>
                        )}
                    </div>
                </div>
                <button className="btn-og btn-og-secondary back-btn" onClick={() => showScreen('screen-2')}>
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} /> Back
                </button>
            </section>

            {/* Letter Screen */}
            <section 
                ref={el => { screenRefs.current['screen-letter'] = el as HTMLDivElement }}
                id="screen-letter" 
                className={`screen ${screen === 'screen-letter' ? 'active' : ''}`}
            >
                <h1 className="title-premium">
                    <EditableText 
                        value={gift.messageTitle || "Dear You 💌"} 
                        onChange={val => handleUpdate({ messageTitle: val })}
                        editable={editable}
                        showPencil={showPencils}
                    />
                </h1>
                <div className="letter-card-premium">
                    <div className="letter-header">
                         <video src={gift.letterImage || "/gifs/welcome.webm"} autoPlay loop muted playsInline className="letter-gif" style={{ borderRadius: '20px' }} />
                    </div>
                    <div className="letter-content">
                        <EditableText 
                            value={gift.message || "You're the best thing that ever happened to me. Thank you for being you!"} 
                            onChange={val => handleUpdate({ message: val })}
                            editable={editable}
                            showPencil={showPencils}
                            multiline
                            className="letter-text"
                        />
                    </div>
                    {gift.senderName && (
                        <div className="letter-signoff">
                            <span><EditableText 
                                    value={gift.letterSignOff || "Forever yours,"} 
                                    onChange={val => handleUpdate({ letterSignOff: val })}
                                    editable={editable}
                                    showPencil={showPencils}
                                /></span>
                            <strong><EditableText 
                                    value={gift.senderName} 
                                    onChange={val => handleUpdate({ senderName: val })}
                                    editable={editable}
                                    showPencil={showPencils}
                                /></strong>
                        </div>
                    )}
                </div>
                <button className="btn-og btn-og-secondary back-btn" onClick={() => showScreen('screen-2')}>
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} /> Back
                </button>
            </section>

            {/* Bouquet Coupon Cards Screen */}
            <section
                ref={el => { screenRefs.current['screen-coupons'] = el as HTMLDivElement }}
                id="screen-coupons"
                className={`screen ${screen === 'screen-coupons' ? 'active' : ''}`}
            >
                <h1 className="title-premium coupon-title">
                    <EditableText
                        value={gift.couponTitle || 'A Bouquet of Promises 🌸'}
                        onChange={val => handleUpdate({ couponTitle: val })}
                        editable={editable}
                        showPencil={showPencils}
                    />
                </h1>
                <div className="bouquet-scene">
                    <div className="bouquet-center">
                        <img src={gift.couponBouquetImage || '/images/cat_coupons.png'} alt="Bouquet" className="bouquet-img" />
                        <div className="bouquet-ring bouquet-ring-1" />
                        <div className="bouquet-ring bouquet-ring-2" />
                    </div>
                    {(gift.coupons || ['Free hug anytime 🤗', 'Movie of your choice 🎬', 'I will cook dinner tonight 🍳', 'Your wish is my command 💫']).map((coupon, i) => (
                        <div key={i} className={`coupon-card coupon-pos-${i}`}>
                            <div className="coupon-stamp">💝</div>
                            <EditableText
                                value={coupon}
                                onChange={val => {
                                    const next = [...(gift.coupons || ['', '', '', ''])];
                                    next[i] = val;
                                    handleUpdate({ coupons: next });
                                }}
                                editable={editable}
                                showPencil={showPencils}
                                className="coupon-text"
                            />
                        </div>
                    ))}
                </div>
                <button className="btn-og btn-og-secondary back-btn" onClick={() => showScreen('screen-2')}>
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} /> Back
                </button>
            </section>

            {/* Polaroid Password Screen */}
            <section
                ref={el => { screenRefs.current['screen-polaroid'] = el as HTMLDivElement }}
                id="screen-polaroid"
                className={`screen ${screen === 'screen-polaroid' ? 'active' : ''}`}
            >
                {!polaroidUnlocked ? (
                    <div className="polaroid-gate">
                        <div className="gate-lock-icon">
                            <Lock size={36} />
                        </div>
                        <h1 className="title-premium">
                            <EditableText
                                value={gift.polaroidTitle || 'Unlock a Secret Memory 🔐'}
                                onChange={val => handleUpdate({ polaroidTitle: val })}
                                editable={editable}
                                showPencil={showPencils}
                            />
                        </h1>
                        <div className={`gate-input-wrap ${polaroidError ? 'shake' : ''}`}>
                            <input
                                type={gift.polaroidPasswordType === 'pin' ? 'number' : 'text'}
                                inputMode={gift.polaroidPasswordType === 'pin' ? 'numeric' : 'text'}
                                maxLength={gift.polaroidPasswordType === 'pin' ? 6 : 30}
                                className="gate-input"
                                placeholder={gift.polaroidPasswordType === 'pin' ? 'Enter PIN...' : 'Enter Name...'}
                                value={polaroidInput}
                                onChange={e => { setPolaroidInput(e.target.value); setPolaroidError(false); }}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                        if (polaroidInput.trim().toLowerCase() === (gift.polaroidPassword || 'love').toLowerCase()) {
                                            setPolaroidUnlocked(true);
                                            confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, colors: ['#FF748D','#FFB6C1','#E8C4F0'] });
                                        } else {
                                            setPolaroidError(true);
                                            setPolaroidWrongAttempts(prev => prev + 1);
                                            setTimeout(() => setPolaroidError(false), 600);
                                        }
                                    }
                                }}
                            />
                        </div>
                        {polaroidShowHint && gift.polaroidHint && (
                            <p className="gate-hint">
                                <EditableText
                                    value={gift.polaroidHint}
                                    onChange={val => handleUpdate({ polaroidHint: val })}
                                    editable={editable}
                                    showPencil={showPencils}
                                />
                            </p>
                        )}
                        {polaroidWrongAttempts >= 5 ? (
                            <motion.div 
                                className="forgot-pass-modal"
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                            >
                                <div className="forgot-pass-content">
                                    <span className="forgot-emoji">🥺💕</span>
                                    <h3>It's okay!</h3>
                                    <p>We get it... sometimes love makes us forget things!</p>
                                    <button 
                                        className="btn-og btn-og-primary"
                                        onClick={() => {
                                            setPolaroidUnlocked(true);
                                            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: ['#FF748D','#FFB6C1','#E8C4F0','#FFD700'] });
                                        }}
                                    >
                                        Unlock Anyway 💝
                                    </button>
                                </div>
                            </motion.div>
                        ) : (
                            <>
                                {gift.polaroidHint && (
                                    <p className="pg-hint" style={{ marginTop: '0', marginBottom: '1.2rem', background: 'rgba(255,255,255,0.5)' }}>💡 {gift.polaroidHint}</p>
                                )}
                                <button
                                    className="btn-og btn-og-primary gate-unlock-btn"
                                    onClick={() => {
                                        if (polaroidInput.trim().toLowerCase() === (gift.polaroidPassword || 'love').toLowerCase()) {
                                            setPolaroidUnlocked(true);
                                            confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, colors: ['#FF748D','#FFB6C1','#E8C4F0'] });
                                        } else {
                                            setPolaroidError(true);
                                            setPolaroidWrongAttempts(prev => prev + 1);
                                            setTimeout(() => setPolaroidError(false), 600);
                                        }
                                    }}
                                >Unlock 🔓</button>
                            </>
                        )}
                    </div>
                ) : (
                    <div className="polaroid-reveal">
                        <div className="polaroid-frame-hero polaroid-pop">
                            <div className="polaroid-frame-inner">
                                {gift.polaroidImage ? (
                                    <img src={gift.polaroidImage} alt="Our memory" className="polaroid-photo" />
                                ) : (
                                    <div className="polaroid-empty">
                                        <span style={{ fontSize: '2.5rem' }}>📷</span>
                                        <span>Add your photo in the creator!</span>
                                    </div>
                                )}
                            </div>
                            <p className="polaroid-caption-hero">
                                <EditableText
                                    value={gift.polaroidCaption || 'My favorite moment with you ♡'}
                                    onChange={val => handleUpdate({ polaroidCaption: val })}
                                    editable={editable}
                                    showPencil={showPencils}
                                />
                            </p>
                        </div>
                        <div className="floating-hearts">
                            {['💕','🌸','✨','💖','🎀'].map((h, i) => (
                                <span key={i} className={`float-heart fh-${i}`}>{h}</span>
                            ))}
                        </div>
                        <button
                            className="btn-og btn-og-secondary"
                            style={{ marginTop: '1.5rem' }}
                            onClick={() => { setPolaroidUnlocked(false); setPolaroidInput(''); }}
                        >🔒 Lock Again</button>
                    </div>
                )}
                <button className="btn-og btn-og-secondary back-btn" onClick={() => { showScreen('screen-2'); setPolaroidUnlocked(false); setPolaroidInput(''); }}>
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} /> Back
                </button>
            </section>

            <style jsx>{`
                .screen { display: none; opacity: 0; perspective: 1000px; }
                .screen.active { display: block; opacity: 1; }

                /* ===== CINEMATIC INTRO ===== */
                .cinematic-container {
                    position: absolute;
                    inset: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    z-index: 100;
                    background: transparent;
                }
                .cinematic-text-wrap {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 1.5rem;
                    padding: 2rem;
                    width: 90%;
                    max-width: 800px;
                    margin: 0 auto;
                }
                .cinematic-greeting-inline {
                    font-family: var(--font-gaegu);
                    font-size: 0.5em;
                    color: var(--og-pink-accent);
                    font-weight: 700;
                    vertical-align: middle;
                    margin-right: 0.5rem;
                    letter-spacing: 0.05em;
                }
                .cinematic-name {
                    font-family: var(--font-sacramento), cursive;
                    font-size: clamp(2.5rem, 12vw, 5.5rem);
                    margin: 0;
                    line-height: 1;
                    display: flex;
                    flex-direction: row;
                    justify-content: center;
                    align-items: center;
                    color: var(--og-text);
                    text-shadow: 0 10px 40px rgba(255, 116, 141, 0.25);
                    white-space: nowrap;
                    gap: 0.5rem;
                }
                .shimmer-text {
                    animation: title-float 3s ease-in-out infinite, shimmer 3s infinite linear;
                    background: linear-gradient(
                        to right, 
                        #ff0033 0%, 
                        #ff6688 25%, 
                        #ff0033 50%, 
                        #ff6688 75%,
                        #ff0033 100%
                    );
                    background-size: 200% auto;
                    -webkit-background-clip: text !important;
                    background-clip: text !important;
                    -webkit-text-fill-color: transparent !important;
                    text-fill-color: transparent !important;
                    filter: drop-shadow(0 2px 10px rgba(255, 0, 51, 0.35));
                    display: inline-block;
                }
                .cinematic-narrative {
                    font-family: var(--font-gaegu);
                    font-size: clamp(1.4rem, 5vw, 2.4rem);
                    color: var(--og-text);
                    line-height: 1.4;
                    font-weight: 700;
                    max-width: 650px;
                    letter-spacing: 0.02em;
                }
                .cinematic-sender {
                    font-family: var(--font-sacramento), cursive;
                    font-size: 1.1em;
                    display: inline-block;
                    margin-bottom: 0.2rem;
                }
                .cinematic-final {
                    font-family: var(--font-gaegu);
                    font-size: clamp(1.4rem, 5vw, 2.4rem);
                    color: var(--og-pink-accent);
                    font-weight: 700;
                    max-width: 600px;
                    letter-spacing: 0.02em;
                }
                .cinematic-sparkle {
                    font-size: 2.5rem;
                    margin-top: 1rem;
                    opacity: 0.8;
                }

                /* ===== PASSCODE ENTRY SCREEN ===== */
                .passcode-entry-layout {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 2rem;
                    width: 100%;
                }
                @media (min-width: 600px) {
                    .passcode-entry-layout {
                        flex-direction: row;
                        align-items: center;
                        justify-content: center;
                        gap: 3rem;
                    }
                }
                .passcode-entry-left {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 0.75rem;
                    flex: 1;
                    max-width: 340px;
                }
                .entry-lock-icon-wrap {
                    width: 72px;
                    height: 72px;
                    background: linear-gradient(135deg, var(--og-pink-accent), #c25092);
                    border-radius: 22px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    box-shadow: 0 12px 30px rgba(255,116,141,0.35);
                    animation: lock-bounce 2s ease-in-out infinite;
                }
                .passcode-entry-title {
                    font-size: clamp(2rem, 6vw, 3rem) !important;
                    margin-bottom: 0.25rem !important;
                }
                .passcode-entry-subtitle {
                    font-size: clamp(0.95rem, 2.5vw, 1.1rem) !important;
                    margin-bottom: 0.5rem !important;
                    opacity: 0.8;
                }
                .passcode-entry-box {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 1.5rem;
                    width: 100%;
                    max-width: 400px;
                }
                .passcode-entry-right {
                    position: relative;
                    flex-shrink: 0;
                }
                .entry-polaroid-frame {
                    background: white;
                    padding: 10px 10px 40px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.14), 0 4px 16px rgba(255,116,141,0.1);
                    transform: rotate(-4deg);
                    border-radius: 4px;
                    width: clamp(160px, 35vw, 220px);
                    animation: polaroid-float 4s ease-in-out infinite;
                    position: relative;
                    z-index: 2;
                }
                @keyframes polaroid-float {
                    0%, 100% { transform: rotate(-4deg) translateY(0); }
                    50% { transform: rotate(-2deg) translateY(-8px); }
                }
                .entry-polaroid-inner {
                    width: 100%;
                    aspect-ratio: 1;
                    border-radius: 2px;
                    overflow: hidden;
                    background: var(--og-lavender);
                    position: relative;
                }
                .entry-polaroid-blur {
                    position: relative;
                    width: 100%;
                    height: 100%;
                }
                .entry-polaroid-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    filter: blur(12px) saturate(0.5);
                }
                .entry-polaroid-lock-overlay {
                    position: absolute;
                    inset: 0;
                    background: rgba(255,255,255,0.4);
                    backdrop-filter: blur(4px);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    color: var(--og-pink-accent);
                }
                .entry-polaroid-lock-overlay span {
                    font-family: var(--font-gaegu);
                    font-size: 1rem;
                    font-weight: 700;
                }
                .entry-polaroid-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    color: var(--og-pink-accent);
                    opacity: 0.6;
                }
                .entry-polaroid-placeholder span {
                    font-family: var(--font-gaegu);
                    font-size: 0.9rem;
                    font-weight: 700;
                }
                .entry-polaroid-caption {
                    text-align: center;
                    font-family: var(--font-gaegu);
                    font-size: 1.2rem;
                    color: var(--og-text);
                    margin: 0;
                    padding-top: 4px;
                }
                .entry-floating-emojis {
                    position: absolute;
                    inset: -30px;
                    pointer-events: none;
                    z-index: 1;
                }
                .entry-float-emoji {
                    position: absolute;
                    font-size: 1.3rem;
                    animation: entry-emoji-float 3.5s ease-in-out infinite;
                    opacity: 0;
                    text-shadow: 0 2px 4px rgba(214, 51, 108, 0.2);
                    will-change: transform, opacity;
                }
                .ef-0 { top: 5%; left: -10%; animation-delay: 0s; }
                .ef-1 { top: 60%; right: -15%; animation-delay: 0.7s; }
                .ef-2 { bottom: 5%; left: 10%; animation-delay: 1.4s; }
                .ef-3 { top: 30%; right: 5%; animation-delay: 2.1s; }
                .ef-4 { bottom: 20%; left: -5%; animation-delay: 2.8s; }
                @keyframes entry-emoji-float {
                    0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.7) rotate(0deg); }
                    25% { opacity: 1; }
                    100% { opacity: 0; transform: translate3d(0, -60px, 0) scale(1.1) rotate(20deg); }
                }

                .cat-box { 
                    position: relative; 
                    width: clamp(160px, 40vw, 240px); 
                    height: clamp(160px, 40vw, 240px); 
                    margin: 0 auto 2.5rem; 
                    z-index: 5; 
                    border-radius: 40px; 
                    box-shadow: 0 15px 45px rgba(255, 116, 141, 0.2);
                    border: 5px solid white;
                }
                .cat-svg { width: 100%; height: 100%; }
                
                .minimal-content {
                    text-align: center;
                    max-width: 800px;
                    margin: 0 auto;
                }

                .minimal-subtitle {
                    font-size: clamp(1rem, 2.5vw, 1.25rem);
                    color: var(--secondary);
                    margin-bottom: 2rem;
                    font-weight: 500;
                    opacity: 0.8;
                }

                .shimmer-text {
                    animation: title-float 3s ease-in-out infinite, shimmer 3s infinite linear;
                    background: linear-gradient(
                        to right, 
                        #ff2d55 0%, 
                        #ff5d7d 25%, 
                        #ff2d55 50%, 
                        #ff5d7d 75%,
                        #ff2d55 100%
                    );
                    background-size: 200% auto;
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    text-fill-color: transparent;
                    filter: drop-shadow(0 2px 8px rgba(255, 45, 85, 0.3));
                    display: inline;
                }
                @keyframes title-float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-10px); }
                }
                @keyframes shimmer {
                    to { background-position: 200% center; }
                }

                h1 { 
                    font-family: var(--font-sacramento), cursive; 
                    font-size: clamp(3rem, 10vw, 5.5rem); 
                    margin-bottom: 0.5rem;
                    text-shadow: 
                        -2px -2px 0 #fff,  
                         2px -2px 0 #fff,
                        -2px  2px 0 #fff,
                         2px  2px 0 #fff,
                         0 10px 30px rgba(255, 116, 141, 0.2);
                    line-height: 1.1; 
                    font-weight: 500; 
                }
                
                .message-box { 
                    font-weight: 800; 
                    color: #ff4d6d; 
                    font-size: clamp(1.5rem, 6vw, 2.8rem); 
                    margin-bottom: 2.5rem; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                    text-align: center;
                    line-height: 1.2;
                }
                
                .btn-group { 
                    display: flex; 
                    flex-direction: column; 
                    gap: 24px; 
                    align-items: center; 
                    justify-content: center; 
                    min-height: 200px; 
                    position: relative; 
                    overflow: visible; 
                    width: 100%; 
                }
                @media (min-width: 480px) { .btn-group { flex-direction: row; } }

                .btn-og-primary#yes-btn {
                    box-shadow: 0 15px 40px rgba(255, 77, 109, 0.4);
                    transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.3s ease;
                }
                .btn-og-primary#yes-btn:hover {
                    transform: scale(1.05) translateY(-5px);
                    box-shadow: 0 20px 50px rgba(255, 77, 109, 0.5);
                }
                
                .no-btn-prank {
                    position: relative;
                    z-index: 10;
                    opacity: 0.7;
                    transition: opacity 0.3s ease;
                }
                .no-btn-prank:hover {
                    opacity: 1;
                }

                
                .no-btn-prank {
                    position: relative;
                    z-index: 10;
                    transition: none !important;
                }

                /* ----- Premium Gateway Card Polish ----- */
                .premium-gateway-wrapper {
                    position: relative;
                    width: 100%;
                    min-height: 80vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: clamp(1rem, 5vw, 2rem);
                    overflow: visible;
                }
                .pg-floating-bg {
                    position: absolute;
                    inset: -50px;
                    pointer-events: none;
                    z-index: 1;
                    overflow: hidden;
                }
                .pg-float-emoji {
                    position: absolute;
                    font-size: 1.5rem;
                    animation: float-emoji 6s ease-in-out infinite;
                    opacity: 0.7;
                    text-shadow: 0 4px 8px rgba(255,116,141,0.2);
                    will-change: transform;
                }
                .pge-0 { top: 10%; left: 5%; animation-delay: 0s; }
                .pge-1 { top: 70%; right: 5%; animation-delay: 1.2s; font-size: 2rem; }
                .pge-2 { bottom: 10%; left: 15%; animation-delay: 2.4s; font-size: 1.2rem; }
                .pge-3 { top: 20%; right: 15%; animation-delay: 3.6s; }
                .pge-4 { bottom: 30%; right: 30%; animation-delay: 4.8s; font-size: 1.8rem; }
                @keyframes float-emoji {
                    0%, 100% { transform: translate3d(0, 0, 0) scale(1) rotate(0deg); }
                    50% { transform: translate3d(0, -20px, 0) scale(1.1) rotate(10deg); }
                }

                .premium-gateway-card {
                    display: grid;
                    grid-template-columns: 1fr;
                    width: 100%;
                    max-width: 1000px;
                    position: relative;
                    z-index: 10;
                    margin-top: 4rem;
                }
                @media (min-width: 820px) {
                    .premium-gateway-card {
                        grid-template-columns: 45% 55%;
                        gap: 2rem;
                    }
                }

                /* Left Side: Hero / Polaroid */
                .pg-hero {
                    padding: clamp(2rem, 5vw, 3rem);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    position: relative;
                }
                .pg-polaroid {
                    background: white;
                    padding: 16px;
                    padding-bottom: 24px;
                    border-radius: 6px;
                    box-shadow: 0 20px 40px rgba(0,0,0,0.1), 0 4px 12px rgba(214, 51, 108, 0.08);
                    transform: rotate(-4deg);
                    transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                    width: 100%;
                    max-width: 280px;
                    display: flex;
                    flex-direction: column;
                }
                .pg-polaroid:hover {
                    transform: rotate(-1deg) scale(1.03) translateY(-10px);
                    box-shadow: 0 30px 60px rgba(0,0,0,0.15), 0 8px 24px rgba(214, 51, 108, 0.15);
                }
                .pg-polaroid-inner {
                    width: 100%;
                    aspect-ratio: 1;
                    background: #f4f4f4;
                    border-radius: 4px;
                    overflow: hidden;
                    position: relative;
                }
                .pg-blur-wrap { position: relative; width: 100%; height: 100%; }
                .pg-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    transition: transform 0.5s var(--ease-plush);
                }
                .pg-polaroid:hover .pg-img { transform: scale(1.03); }
                .pg-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: var(--og-pink-soft);
                    opacity: 0.5;
                }
                .pg-polaroid-caption {
                    font-family: var(--font-gaegu);
                    font-size: 1.4rem;
                    color: var(--og-text);
                    text-align: center;
                    margin: 16px 0 0 0;
                    width: 100%;
                    line-height: 1.2;
                }

                /* Right Side: Content & Form */
                .pg-content {
                    padding: clamp(2rem, 5vw, 4rem) clamp(1.5rem, 4vw, 4rem);
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    gap: 2.5rem;
                }
                .pg-header { text-align: left; }
                .pg-title {
                    font-family: var(--font-sacramento), cursive;
                    font-size: clamp(3rem, 7vw, 4.5rem);
                    color: var(--og-pink-accent);
                    margin: 0 0 0.5rem 0;
                    line-height: 1;
                    text-shadow: 0 4px 12px rgba(214, 51, 108, 0.15);
                }
                .pg-subtitle {
                    font-family: var(--font-quicksand);
                    font-size: clamp(1rem, 2.5vw, 1.25rem);
                    color: var(--secondary);
                    margin: 0;
                    font-weight: 600;
                    line-height: 1.5;
                }
                .pg-form {
                    display: flex;
                    flex-direction: column;
                    gap: 1.2rem;
                }
                .pg-form-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 1rem;
                }
                .pg-form-title {
                    display: none;
                }
                .pg-mode-toggle {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 0.5rem;
                }
                .pg-badge {
                    font-size: 1.1rem;
                    font-weight: 800;
                    color: rgba(0,0,0,0.25);
                    cursor: pointer;
                    transition: all 0.3s;
                    position: relative;
                }
                .pg-badge.active {
                    color: var(--og-pink-accent);
                }
                .pg-badge.active::after {
                    content: '';
                    position: absolute;
                    bottom: -4px;
                    left: 20%;
                    right: 20%;
                    height: 3px;
                    border-radius: 4px;
                    background: var(--og-pink-accent);
                }
                .pg-input-wrapper {
                    display: flex;
                    flex-direction: column;
                    gap: 1.2rem;
                    width: 100%;
                    max-width: 400px;
                }
                @media (min-width: 500px) {
                    .pg-input-wrapper { flex-direction: row; gap: 0; position: relative; }
                }
                .pg-input {
                    flex: 1;
                    padding: 24px 36px;
                    border-radius: 999px;
                    border: 1px solid rgba(255, 255, 255, 0.4);
                    background: rgba(255, 255, 255, 0.15);
                    backdrop-filter: blur(20px) saturate(180%);
                    font-family: var(--font-quicksand);
                    font-size: 1.15rem;
                    font-weight: 700;
                    color: var(--og-text);
                    outline: none;
                    box-shadow: 
                        0 8px 32px rgba(255, 116, 141, 0.05),
                        inset 0 0 0 1px rgba(255, 255, 255, 0.1);
                    transition: all 0.5s var(--ease-plush);
                    width: 100%;
                    box-sizing: border-box;
                    background-image: linear-gradient(
                        90deg, 
                        rgba(255,255,255,0) 0%, 
                        rgba(255,255,255,0.05) 50%, 
                        rgba(255,255,255,0) 100%
                    );
                    background-size: 200% 100%;
                    animation: shim-flow 4s linear infinite;
                }
                @media (min-width: 500px) {
                    .pg-input { padding-right: 160px; }
                }
                @keyframes shim-flow {
                    from { background-position: 200% 0; }
                    to { background-position: -200% 0; }
                }
                .pg-input::placeholder { color: rgba(0,0,0,0.25); font-weight: 600; }
                .pg-input:focus {
                    background-color: rgba(255, 255, 255, 0.4);
                    border-color: rgba(255, 255, 255, 0.8);
                    box-shadow: 
                        0 16px 40px rgba(214, 51, 108, 0.12),
                        0 0 0 6px rgba(255, 255, 255, 0.2);
                    transform: translateY(-2px);
                }
                .pg-input.pg-shake {
                    animation: pg-shake 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
                    border-color: #ff4d6d;
                }
                @keyframes pg-shake {
                    10%, 90% { transform: translate3d(-3px, -2px, 0); }
                    20%, 80% { transform: translate3d(5px, -2px, 0); }
                    30%, 50%, 70% { transform: translate3d(-9px, -2px, 0); }
                    40%, 60% { transform: translate3d(9px, -2px, 0); }
                }

                .pg-submit-btn {
                    padding: 16px 36px;
                    border-radius: 999px;
                    border: none;
                    background: linear-gradient(135deg, #ff85a1 0%, #ff4d6d 100%);
                    color: white;
                    font-family: var(--font-quicksand);
                    font-size: 1.05rem;
                    font-weight: 800;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    box-shadow: 0 8px 20px rgba(255, 77, 109, 0.35);
                    transition: all 0.4s var(--ease-plush);
                    white-space: nowrap;
                    border-top: 1px solid rgba(255,255,255,0.3);
                }
                .pg-input:focus + .pg-submit-btn {
                    transform: translateY(-2px);
                }
                @media (min-width: 500px) {
                    .pg-submit-btn {
                        position: absolute;
                        right: 6px;
                        top: 6px;
                        bottom: 6px;
                        padding: 0 28px;
                        box-shadow: 0 4px 12px rgba(255, 77, 109, 0.2);
                    }
                }
                .pg-submit-btn:hover {
                    transform: translateY(-4px) scale(1.03);
                    box-shadow: 0 12px 28px rgba(255, 77, 109, 0.45);
                    background: linear-gradient(135deg, #ff9bb5 0%, #ff5d7b 100%);
                }
                .pg-submit-btn:active { 
                    transform: translateY(1px) scale(0.98); 
                    box-shadow: 0 4px 12px rgba(255, 77, 109, 0.2);
                }
                .pg-submit-btn.pg-error { background: #ff4d6d; }
                .pg-hint { margin-top: 1rem; font-size: 0.95rem; color: var(--secondary); font-weight: 600; text-align: center; background: rgba(255,255,255,0.4); padding: 8px 16px; border-radius: 12px; border: 1px dashed var(--og-pink-soft); }
                
                :global(.pg-submit-btn svg) {
                    animation: lock-jiggle 3s ease-in-out infinite;
                }
                @keyframes lock-jiggle {
                    0%, 100% { transform: rotate(0); }
                    20% { transform: rotate(-15deg); }
                    40% { transform: rotate(15deg); }
                    60% { transform: rotate(-10deg); }
                    80% { transform: rotate(10deg); }
                }
                
                .gift-grid-5 {
                    display: grid;
                    grid-template-columns: repeat(6, 1fr);
                    gap: clamp(14px, 3vw, 24px);
                    margin-top: 3.5rem;
                    perspective: 1200px;
                    max-width: 800px;
                    margin-left: auto;
                    margin-right: auto;
                }
                .gift-grid-5 .gift-card {
                    grid-column: span 2;
                }
                /* Second row: 2 items centered */
                .gift-grid-5 .gift-card:nth-child(4) {
                    grid-column: 2 / span 2;
                }
                .gift-grid-5 .gift-card:nth-child(5) {
                    grid-column: 4 / span 2;
                }
                
                @media (max-width: 600px) {
                    .gift-grid-5 {
                        grid-template-columns: repeat(2, 1fr);
                        max-width: 400px;
                        gap: 12px;
                    }
                    .gift-grid-5 .gift-card {
                        grid-column: span 1 !important;
                        padding: 1.5rem 0.75rem 1.25rem;
                    }
                    .gift-grid-5 .gift-card:nth-child(5) {
                        grid-column: 1 / span 2 !important;
                        justify-self: center;
                        width: 100%;
                    }
                    .gift-icon-container { width: 56px; height: 56px; margin-bottom: 1rem; border-radius: 18px; }
                    .gc-emoji { font-size: 1.5rem; }
                    .gift-card label { font-size: 1rem; }
                    .gc-desc { font-size: 0.7rem; }
                }
                .gift-intro-subtitle {
                    font-size: clamp(1.1rem, 3vw, 1.4rem);
                    font-weight: 700;
                    color: var(--secondary);
                    margin-bottom: 0;
                    opacity: 0.9;
                }

                /* Gift Cards Premium */
                .gift-card {
                    padding: 2.5rem 1.2rem 2rem;
                    cursor: pointer;
                    transition: all 0.5s var(--ease-plush);
                    position: relative;
                    text-align: center;
                    animation: card-entrance 1.2s cubic-bezier(0.175, 0.885, 0.32, 1.4) both;
                    animation-delay: var(--card-delay, 0s);
                    background: white;
                    border-radius: 32px;
                    border: 1px solid rgba(255, 255, 255, 0.8);
                    box-shadow: 
                        0 10px 30px rgba(0,0,0,0.04),
                        0 4px 10px rgba(255, 133, 161, 0.05);
                    transform-style: preserve-3d;
                    overflow: visible;
                }
                @keyframes card-entrance {
                    0% { opacity: 0; transform: translateY(-100px) rotateX(40deg) scale(0.8); }
                    100% { opacity: 1; transform: translateY(0) rotateX(0) scale(1); }
                }
                .gift-card:hover {
                    transform: translateY(-15px) rotateY(10deg) scale(1.06);
                    box-shadow: 0 25px 60px rgba(0,0,0,0.1), 0 0 0 2px var(--card-accent);
                    background: var(--card-accent-soft);
                    z-index: 20;
                }
                .gift-icon-container {
                    width: 72px;
                    height: 72px;
                    background: var(--card-accent-soft);
                    border-radius: 24px;
                    margin: 0 auto 1.5rem;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: var(--card-accent);
                    transition: all 0.5s var(--ease-plush);
                    border: 1px solid rgba(255,255,255,0.5);
                }
                .gift-card:hover .gift-icon-container {
                    transform: scale(1.15) rotate(-10deg);
                    background: var(--card-accent);
                    color: white;
                    box-shadow: 0 10px 25px var(--card-accent-soft);
                }
                .gc-emoji {
                    font-size: 2rem;
                    transition: transform 0.4s var(--ease-plush);
                }
                .gift-card:hover .gc-emoji {
                    transform: scale(1.1);
                }
                .gift-card label {
                    font-size: 1.15rem;
                    font-weight: 800;
                    color: var(--og-text);
                    margin-bottom: 6px;
                    display: block;
                    letter-spacing: -0.02em;
                }
                .gc-desc {
                    font-size: 0.8rem;
                    color: var(--secondary);
                    opacity: 0.7;
                    font-weight: 600;
                }
                .gc-glow {
                    position: absolute;
                    inset: -20px;
                    background: radial-gradient(circle at center, var(--card-accent-soft) 0%, transparent 70%);
                    opacity: 0;
                    transition: opacity 0.5s ease;
                    pointer-events: none;
                    z-index: -1;
                    border-radius: 50%;
                }
                .gift-card:hover .gc-glow {
                    opacity: 1;
                }
                .gc-arrow {
                    margin-top: 1rem;
                    font-size: 0.85rem;
                    font-weight: 800;
                    color: var(--card-accent);
                    opacity: 0;
                    transform: translateY(10px);
                    transition: all 0.4s var(--ease-plush);
                }
                .gift-card:hover .gc-arrow {
                    opacity: 1;
                    transform: translateY(0);
                }

                
                /* Premium Photo Wall */
                .photo-container-premium { padding: 1rem; }
                .photo-wall { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(10px, 3vw, 20px); }
                @media (max-width: 480px) {
                    .photo-wall { grid-template-columns: 1fr; gap: 24px; }
                    .polaroid-premium { transform: rotate(var(--rot)) scale(0.95); }
                }
                .polaroid-premium { 
                    padding: 0; 
                    transform: rotate(var(--rot)); 
                    transition: all 0.6s var(--ease-cinematic);
                    position: relative;
                    animation: pop 0.8s var(--ease-plush) backwards;
                    animation-delay: var(--delay);
                }
                .polaroid-premium:hover { transform: rotate(0deg) scale(1.1) translateY(-10px); z-index: 100; box-shadow: var(--shadow-lg); }
                .polaroid-inner { position: relative; overflow: hidden; border-radius: 20px; box-shadow: var(--shadow-md); border: 2px solid white; background: #f0f0f0; display: flex; align-items: center; justify-content: center; }
                .polaroid-premium img { width: 100%; height: auto; max-height: 70vh; object-fit: contain; transition: transform 0.6s var(--ease-cinematic); }
                .polaroid-overlay { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(255,255,255,0.9); padding: 8px; transform: translateY(100%); transition: transform 0.3s ease; }
                .polaroid-premium:hover .polaroid-overlay { transform: translateY(0); }
                :global(.polaroid-note) { font-family: var(--font-gaegu); font-size: 1.2rem; color: var(--og-text); display: block; text-align: center; }
                
                /* Vinyl Animation */
                .vinyl-container { position: relative; width: 100%; margin: 1.5rem 0; display: flex; flex-direction: column; align-items: center; }
                .vinyl-record { width: clamp(120px, 30vw, 160px); height: clamp(120px, 30vw, 160px); background: #111; border-radius: 50%; margin: 0 auto 2.5rem; position: relative; border: 8px solid #222; box-shadow: 0 15px 40px rgba(0,0,0,0.4); z-index: 2; }
                .vinyl-spin { animation: spin 4s linear infinite; }
                .vinyl-center { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 50px; height: 50px; background: var(--og-pink-accent); border-radius: 50%; border: 4px solid white; }
                .vinyl-center::after { content: ''; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 8px; height: 8px; background: white; border-radius: 50%; }
                
                .song-player-container {
                    width: 100%;
                    max-width: 640px;
                    margin: 0 auto;
                    z-index: 1;
                }
                .media-wrapper {
                    width: 100%;
                    border-radius: 24px;
                    overflow: hidden;
                    box-shadow: 0 20px 50px rgba(0,0,0,0.15);
                    background: #000;
                    border: 1px solid rgba(255,255,255,0.1);
                    transition: transform 0.3s ease;
                }
                .media-wrapper:hover {
                    transform: translateY(-5px);
                }
                .media-wrapper.youtube {
                    aspect-ratio: 16 / 9;
                }
                .media-wrapper.spotify {
                    height: 152px;
                }
                .media-iframe {
                    border: none;
                    display: block;
                }

                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .song-fallback-card {
                    background: rgba(255,255,255,0.72);
                    border: 1px solid rgba(255,116,141,0.18);
                    border-radius: 24px;
                    padding: 1.25rem;
                    box-shadow: var(--shadow-sm);
                }
                .song-fallback-copy {
                    margin-bottom: 1rem;
                }
                .song-link-btn {
                    display: inline-flex;
                    text-decoration: none;
                }

                /* Letter Card */
                .letter-card-premium { 
                    padding: clamp(1.5rem, 5vw, 6rem); 
                    position: relative; 
                    transform-origin: top center; 
                    animation: letter-unfold 1.5s var(--ease-cinematic) backwards; 
                    perspective: 1200px; 
                    transform-style: preserve-3d; 
                    width: 100%;
                    max-width: 90vw;
                    margin: 0 auto;
                }
                
                @keyframes letter-unfold {
                    0% { transform: rotateX(-90deg) scale(0.8); opacity: 0; box-shadow: 0 0 0 rgba(0,0,0,0); }
                    100% { transform: rotateX(0deg) scale(1); opacity: 1; box-shadow: var(--shadow-plush); }
                }
                .letter-header { margin-bottom: 1rem; }
                .letter-gif { width: clamp(70px, 18vw, 100px); border-radius: 20px; box-shadow: 0 5px 15px rgba(0,0,0,0.05); }
                .letter-content { min-height: 200px; display: flex; align-items: center; justify-content: center; padding: 2rem; }
                :global(.letter-text) { font-family: var(--font-gaegu); font-size: clamp(1.8rem, 6vw, 3rem); color: var(--og-text); line-height: 1.6; text-align: center; }
                .letter-signoff {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    gap: 0.5rem;
                    margin-top: 2.5rem;
                    color: var(--secondary);
                    font-size: 1.4rem;
                    opacity: 0.9;
                }
                .letter-signoff strong {
                    font-family: var(--font-gaegu);
                    font-size: 3rem;
                    color: var(--og-pink-accent);
                    line-height: 1;
                    text-shadow: 2px 2px 0px white;
                }
                
                .back-btn { 
                    width: auto; 
                    padding: 16px 40px; 
                    margin: 4rem auto 0; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                    font-size: 1.1rem; 
                    border-radius: 999px;
                    background: transparent;
                    border: 2px solid var(--og-pink-soft);
                    color: var(--secondary);
                }
                
                .heart-pulse { animation: heart-pulse 2s infinite; }
                @keyframes heart-pulse { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }

                /* Editable text styles */
                :global(.editable-trigger-container) {
                    position: relative;
                    display: inline-block;
                    transition: all 0.3s var(--ease-plush);
                }

                :global(.edit-pencil-btn) {
                    position: absolute;
                    top: -12px;
                    right: -12px;
                    width: 32px;
                    height: 32px;
                    background: var(--og-berry-accent);
                    border: 2px solid white;
                    border-radius: 50%;
                    color: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    opacity: 0;
                    transform: scale(0.5);
                    transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                    box-shadow: var(--shadow-md);
                    z-index: 50;
                    border: 2px solid white;
                    outline: none;
                }

                :global(.editable-trigger-container:hover .edit-pencil-btn) {
                    opacity: 1;
                    transform: scale(1) rotate(15deg);
                }

                :global(.editable-editing-container) {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    width: 100%;
                    justify-content: center;
                }

                :global(.editable-input-field) {
                    background: white;
                    border: 2px solid var(--og-pink-accent);
                    border-radius: 12px;
                    padding: 8px 12px;
                    color: var(--og-text);
                    outline: none;
                    box-shadow: var(--shadow-sm);
                    font-size: 1rem;
                    width: 100%;
                }

                :global(.edit-done-btn) {
                    background: #4CAF50;
                    color: white;
                    border: none;
                    border-radius: 8px;
                    padding: 8px 16px;
                    font-weight: 800;
                    cursor: pointer;
                    font-size: 0.8rem;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                    transition: 0.2s;
                }

                :global(.edit-done-btn:hover) {
                    background: #45a049;
                    transform: translateY(-1px);
                }

                :global(.placeholder) { opacity: 0.4; }

                .magic-edit-wrapper {
                    position: fixed;
                    top: 20px;
                    left: 20px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    z-index: 2000;
                }

                .magic-edit-toggle {
                    width: 50px;
                    height: 50px;
                    background: white;
                    border: 2px solid var(--og-pink-soft);
                    border-radius: 50%;
                    color: var(--og-pink-accent);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    box-shadow: var(--shadow-md);
                    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                }

                .magic-edit-toggle:hover {
                    transform: scale(1.1) rotate(15deg);
                    border-color: var(--og-pink-accent);
                    box-shadow: var(--shadow-lg);
                }

                .magic-edit-toggle.active {
                    background: var(--og-pink-accent);
                    color: white;
                    border-color: white;
                }

                .magic-edit-note {
                    background: rgba(214, 51, 108, 0.95);
                    backdrop-filter: blur(10px);
                    color: white;
                    padding: 10px 20px;
                    border-radius: 24px;
                    font-size: 0.95rem;
                    font-weight: 800;
                    box-shadow: 0 10px 30px rgba(214, 51, 108, 0.2);
                    white-space: nowrap;
                    position: relative;
                    border: 2px solid white;
                    animation: magic-bounce 2s ease-in-out infinite;
                }

                .magic-edit-note::after {
                    content: '';
                    position: absolute;
                    left: -6px;
                    top: 50%;
                    transform: translateY(-50%);
                    border-top: 6px solid transparent;
                    border-bottom: 6px solid transparent;
                    border-right: 6px solid var(--og-pink-accent);
                }

                @keyframes magic-bounce {
                    0%, 100% { transform: translateX(0); }
                    50% { transform: translateX(5px); }
                }

                .title-wrapper {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 16px;
                    margin-bottom: 0.75rem;
                }

                :global(.sparkle-icon) {
                    color: #FFD700;
                    animation: sparkle-float 2s ease-in-out infinite;
                }

                :global(.sparkle-icon.left) { animation-delay: 0.5s; }

                @keyframes sparkle-float {
                    0%, 100% { transform: translateY(0) scale(1); opacity: 0.8; }
                    50% { transform: translateY(-10px) scale(1.2); opacity: 1; }
                }

                /* ===== BOUQUET COUPON CARDS ===== */
                .coupon-title { font-size: clamp(1.5rem, 4.5vw, 2.2rem); margin-bottom: 0.75rem; }
                .bouquet-scene {
                    position: relative;
                    width: 100%;
                    min-height: clamp(300px, 60vw, 380px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 0.75rem;
                    perspective: 1200px;
                }
                .bouquet-center {
                    position: relative;
                    width: 160px;
                    height: 160px;
                    flex-shrink: 0;
                    z-index: 2;
                    transform-origin: bottom center;
                    animation: bouquet-sway 5s ease-in-out infinite alternate;
                }
                @keyframes bouquet-sway {
                    0% { transform: rotate(-6deg) scale(0.98); }
                    100% { transform: rotate(6deg) scale(1.02); }
                }
                .bouquet-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    border-radius: 50%;
                    border: 4px solid white;
                    box-shadow: 0 8px 30px rgba(255,116,141,0.25), 0 0 0 6px rgba(255,182,193,0.2);
                    animation: float-bouquet 4s ease-in-out infinite;
                }
                @keyframes float-bouquet {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-8px); }
                }
                .bouquet-ring {
                    position: absolute;
                    border-radius: 50%;
                    border: 2px dashed rgba(255,116,141,0.25);
                    top: 50%; left: 50%;
                    transform: translate(-50%, -50%);
                    animation: ring-spin 12s linear infinite;
                }
                .bouquet-ring-1 { width: clamp(160px, 40vw, 200px); height: clamp(160px, 40vw, 200px); }
                .bouquet-ring-2 { width: clamp(210px, 52vw, 260px); height: clamp(210px, 52vw, 260px); animation-direction: reverse; animation-duration: 18s; }
                @keyframes ring-spin { from { transform: translate(-50%,-50%) rotate(0); } to { transform: translate(-50%,-50%) rotate(360deg); } }

                .coupon-card {
                    position: absolute;
                    background: rgba(255, 255, 255, 0.4);
                    border-radius: 24px;
                    padding: clamp(1rem, 3vw, 1.5rem);
                    width: clamp(130px, 35vw, 180px);
                    box-shadow: 0 12px 32px rgba(180, 120, 140, 0.1);
                    border: 1px solid rgba(255, 255, 255, 0.6);
                    text-align: center;
                    backdrop-filter: blur(8px);
                    transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                    cursor: default;
                    animation: coupon-float 0.6s var(--ease-plush) backwards;
                    z-index: 5;
                }
                @media (max-width: 480px) {
                    .bouquet-scene { min-height: 420px; }
                    .coupon-card { width: 140px; padding: 0.75rem; }
                    .coupon-pos-0 { top: -10px; left: 5px; }
                    .coupon-pos-1 { top: -10px; right: 5px; }
                    .coupon-pos-2 { bottom: 0px; left: 5px; }
                    .coupon-pos-3 { bottom: 0px; right: 5px; }
                    :global(.coupon-text) { font-size: 0.9rem; }
                }
                .coupon-card:hover {
                    transform: translateY(-10px) scale(1.08) rotate(0deg) !important;
                    box-shadow: 0 20px 40px rgba(255,116,141,0.25);
                    z-index: 10;
                    border-color: var(--og-pink-accent);
                }
                @keyframes coupon-float {
                    from { opacity: 0; transform: scale(0.5) translateY(20px); }
                    to { opacity: 1; }
                }
                .coupon-pos-0 { top: 0; left: 0; transform: rotate(-8deg); animation-delay: 0.1s; }
                .coupon-pos-1 { top: 0; right: 0; transform: rotate(7deg); animation-delay: 0.2s; }
                .coupon-pos-2 { bottom: 10px; left: 5px; transform: rotate(5deg); animation-delay: 0.3s; }
                .coupon-pos-3 { bottom: 10px; right: 5px; transform: rotate(-6deg); animation-delay: 0.4s; }
                .coupon-stamp {
                    font-size: 1.4rem;
                    margin-bottom: 6px;
                    display: block;
                    text-shadow: 0 2px 4px rgba(255,116,141,0.3);
                }
                :global(.coupon-text) {
                    font-family: var(--font-gaegu);
                    font-size: 1.05rem;
                    color: var(--og-text);
                    line-height: 1.3;
                    display: block;
                    font-weight: 700;
                }

                /* ===== POLAROID PASSWORD GATE ===== */
                .polaroid-gate {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 1rem;
                }
                .gate-lock-icon {
                    width: 80px;
                    height: 80px;
                    background: linear-gradient(135deg, var(--og-pink-accent), #c25092);
                    border-radius: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    box-shadow: 0 12px 30px rgba(255,116,141,0.35);
                    animation: lock-bounce 2s ease-in-out infinite;
                }
                @keyframes lock-bounce {
                    0%, 100% { transform: translateY(0) rotate(-3deg); }
                    50% { transform: translateY(-6px) rotate(3deg); }
                }
                .gate-mode-toggle {
                    display: flex;
                    gap: 8px;
                    background: var(--og-lavender);
                    border-radius: 16px;
                    padding: 4px;
                }
                .mode-btn {
                    padding: 8px 20px;
                    border-radius: 12px;
                    border: none;
                    background: transparent;
                    font-weight: 700;
                    font-size: 0.9rem;
                    color: var(--secondary);
                    cursor: pointer;
                    transition: all 0.3s;
                }
                .mode-btn.active {
                    background: white;
                    color: var(--og-pink-accent);
                    box-shadow: var(--shadow-sm);
                }
                .gate-input-wrap {
                    width: 100%;
                    max-width: 280px;
                }
                .gate-input-wrap.shake {
                    animation: input-shake 0.4s ease;
                }
                @keyframes input-shake {
                    0%, 100% { transform: translateX(0); }
                    20% { transform: translateX(-8px); }
                    40% { transform: translateX(8px); }
                    60% { transform: translateX(-6px); }
                    80% { transform: translateX(6px); }
                }
                .gate-input {
                    width: 100%;
                    padding: 18px 24px;
                    border-radius: 24px;
                    border: 1px solid rgba(255, 255, 255, 0.4);
                    background: rgba(255, 255, 255, 0.15);
                    backdrop-filter: blur(20px) saturate(180%);
                    font-size: 1.25rem;
                    text-align: center;
                    font-weight: 700;
                    outline: none;
                    letter-spacing: 0.05em;
                    transition: all 0.4s var(--ease-plush);
                    box-shadow: 0 8px 32px rgba(255, 116, 141, 0.05);
                    color: var(--og-text);
                    font-family: var(--font-quicksand);
                    background-image: linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent);
                    background-size: 200% 100%;
                    animation: shim-flow 4s linear infinite;
                }
                .gate-input::placeholder { color: rgba(0,0,0,0.25); }
                .gate-input:focus {
                    background: rgba(255, 255, 255, 0.4);
                    border-color: rgba(255, 255, 255, 0.8);
                    box-shadow: 0 12px 30px rgba(255, 116, 141, 0.15);
                    transform: translateY(-2px);
                }
                .gate-unlock-btn {
                    padding: 18px 48px !important;
                    border-radius: 24px !important;
                    font-size: 1.15rem !important;
                    background: linear-gradient(135deg, #ff85a1 0%, #ff4d6d 100%) !important;
                    box-shadow: 0 8px 25px rgba(255, 77, 109, 0.35) !important;
                    transition: all 0.4s var(--ease-plush) !important;
                }
                .gate-unlock-btn:hover {
                    transform: translateY(-4px) scale(1.03) !important;
                    box-shadow: 0 15px 35px rgba(255, 77, 109, 0.45) !important;
                }
                .gate-unlock-btn:active {
                    transform: translateY(1px) scale(0.97) !important;
                }

                .forgot-hint-btn {
                    background: none;
                    border: none;
                    color: var(--og-pink-accent);
                    font-size: 0.9rem;
                    font-weight: 600;
                    cursor: pointer;
                    text-decoration: underline;
                    opacity: 0.8;
                    transition: opacity 0.2s;
                }
                .forgot-hint-btn:hover {
                    opacity: 1;
                }

                .forgot-pass-modal {
                    position: fixed;
                    inset: 0;
                    background: rgba(255,255,255,0.95);
                    backdrop-filter: blur(10px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                    padding: 2rem;
                }
                .forgot-pass-content {
                    background: white;
                    padding: 2.5rem;
                    border-radius: 32px;
                    text-align: center;
                    box-shadow: 0 20px 60px rgba(255,116,141,0.25);
                    border: 3px solid var(--og-pink-soft);
                    max-width: 320px;
                }
                .forgot-emoji {
                    font-size: 3rem;
                    display: block;
                    margin-bottom: 1rem;
                }
                .forgot-pass-content h3 {
                    font-family: var(--font-gaegu);
                    font-size: 2rem;
                    color: var(--og-pink-accent);
                    margin: 0 0 0.5rem;
                }
                .forgot-pass-content p {
                    color: var(--secondary);
                    margin: 0 0 1.5rem;
                    font-size: 1rem;
                }
                .forgot-pass-content button {
                    width: 100%;
                }

                /* ===== POLAROID REVEAL ===== */
                .polaroid-reveal {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    position: relative;
                }
                .polaroid-frame-hero {
                    background: white;
                    padding: 14px;
                    padding-bottom: 24px;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.18), 0 4px 16px rgba(255,116,141,0.1);
                    transform: rotate(-2deg);
                    border-radius: 4px;
                    max-width: 280px;
                    width: 100%;
                    position: relative;
                    display: flex;
                    flex-direction: column;
                }
                .polaroid-pop {
                    animation: polaroid-in 0.7s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
                }
                @keyframes polaroid-in {
                    from { opacity: 0; transform: scale(0.3) rotate(10deg); }
                    to { opacity: 1; transform: rotate(-2deg); }
                }
                .polaroid-frame-inner {
                    width: 100%;
                    min-height: 250px;
                    border-radius: 2px;
                    overflow: hidden;
                    background: #fdfdfd;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .polaroid-photo {
                    width: 100%;
                    height: auto;
                    max-height: 60vh;
                    object-fit: contain;
                }
                .polaroid-empty {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    color: var(--secondary);
                    opacity: 0.5;
                    font-size: 0.85rem;
                }
                .polaroid-caption-hero {
                    width: 100%;
                    text-align: center;
                    font-family: var(--font-gaegu);
                    font-size: 1.4rem;
                    color: var(--og-text);
                    margin: 16px 0 0 0;
                    padding: 0 8px;
                    line-height: 1.2;
                }
                .floating-hearts {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    overflow: visible;
                }
                .float-heart {
                    position: absolute;
                    font-size: 1.4rem;
                    animation: float-up 3s ease-in-out infinite;
                    opacity: 0;
                    text-shadow: 0 2px 4px rgba(255, 116, 141, 0.2);
                    will-change: transform, opacity;
                }
                .fh-0 { left: 10%; top: 60%; animation-delay: 0s; }
                .fh-1 { left: 80%; top: 50%; animation-delay: 0.6s; }
                .fh-2 { left: 50%; top: 70%; animation-delay: 1.2s; }
                .fh-3 { left: 20%; top: 40%; animation-delay: 1.8s; }
                .fh-4 { left: 70%; top: 65%; animation-delay: 2.4s; }
                @keyframes float-up {
                    0% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.8); }
                    30% { opacity: 1; }
                    100% { opacity: 0; transform: translate3d(0, -80px, 0) scale(1.2); }
                }
                @keyframes logoFloat {
                    0%, 100% { transform: translateY(0) scale(1); }
                    50% { transform: translateY(-10px) scale(1.05); }
                }
            `}</style>
        </>
    );

    if (noWrapper) return content;
    return <ThemeWrapper>{content}</ThemeWrapper>;
}

export function normalizeSurpriseGift(data: Partial<GiftData> | null): GiftData {
    return {
        recipientName: data?.recipientName || '',
        senderName: data?.senderName || '',
        theme: data?.theme || 'classic',
        introImage: data?.introImage || '/assets/brand-hero.png',
        openingTitle: data?.openingTitle || 'Hi Sweetie!',
        openingLine: data?.openingLine || "You've unlocked my heart. Now for the big question... ✨",
        questionText: data?.questionText || 'Do you love me? ❤️',
        yesButtonText: data?.yesButtonText || 'YES! ✨',
        noButtonText: data?.noButtonText || 'No.. ☁️',
        giftTitle: data?.giftTitle || 'Yayyyy! My Heart is Yours! 🌸',
        giftSubtitle: data?.giftSubtitle || "Here's your surprise ✨",
        celebrationImage: data?.celebrationImage || '/gifs/yes.webm',
        memoryTitle: data?.memoryTitle || 'Our Moments 📸',
        musicUrl: data?.musicUrl || '',
        photos: (data?.photos && data.photos.some(p => p !== '')) 
            ? data.photos 
            : ['https://picsum.photos/seed/love1/400/400', 'https://picsum.photos/seed/love2/400/400', 'https://picsum.photos/seed/love3/400/400', 'https://picsum.photos/seed/love4/400/400'],
        photoNotes: data?.photoNotes || ['', '', '', ''],
        letterTitle: data?.letterTitle || 'The Soundtrack of Us',
        letterSubtitle: data?.letterSubtitle || 'A collection of melodies that remind me of our journey together.',
        messageTitle: data?.messageTitle || 'What I Never Want You To Forget',
        message: data?.message || "You're the best thing that ever happened to me. Thank you for being you!",
        letterImage: data?.letterImage || '/gifs/welcome.webm',
        coupons: data?.coupons || [
            'Free hug anytime 🤗',
            'Movie of your choice 🎬',
            'I will cook dinner tonight 🍳',
            'Your wish is my command 💫',
        ],
        couponTitle: data?.couponTitle || 'A Bouquet of Promises 🌸',
        couponBouquetImage: data?.couponBouquetImage || '/assets/bouquet.png',
        polaroidTitle: data?.polaroidTitle || 'Unlock a Secret Memory 🔐',
        polaroidCaption: data?.polaroidCaption || 'My favorite moment with you ♡',
        polaroidPassword: data?.polaroidPassword || 'love',
        polaroidPasswordType: data?.polaroidPasswordType || 'text',
        polaroidHint: data?.polaroidHint || 'Hint: a four-letter word that describes everything 💕',
        polaroidImage: data?.polaroidImage || '',
        ...data,
    } as GiftData;
}
