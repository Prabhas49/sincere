'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Send, Sparkles, X, Heart } from 'lucide-react';

import SurpriseExperience, { normalizeSurpriseGift } from '@/components/SurpriseExperience';
import { DEFAULT_GIFT_DATA, getCreateDraft, saveCreateDraft } from '@/lib/create-gift';
import { GiftData } from '@/lib/types';
import ThemeWrapper from '@/components/ThemeWrapper';
import './preview.css';

export default function CreatePreviewPage() {
    const router = useRouter();
    const [draft, setDraft] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [showPencils, setShowPencils] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);

    useEffect(() => {
        const storedDraft = getCreateDraft();
        if (!storedDraft) {
            router.replace('/create');
            return;
        }

        const draftData = { ...storedDraft };
        // Migration: If the user has the old default opening line, update it to the new one.
        if (draftData.openingLine === "I have a question" || draftData.openingLine === "I have a special question..." || draftData.openingLine === "Locked with love. Enter our secret word to begin... ✨") {
            draftData.openingLine = "You've unlocked my heart. Now for the big question... ✨";
            saveCreateDraft(draftData);
        }
        
        // Migration: Gift subtitle
        if (draftData.giftSubtitle === "You're the most special person ever! Here's why you matter to me:") {
            draftData.giftSubtitle = "Here's your surprise ✨";
            saveCreateDraft(draftData);
        }

        // Migration: Gift title
        if (draftData.giftTitle === "Yayyyy! My Heart is Yours! 🌸") {
            draftData.giftTitle = "A Little Surprise, Just for You ✨";
            saveCreateDraft(draftData);
        }

        // Migration: Song Page Text
        if (draftData.letterTitle === "What I Never Want You To Forget") {
            draftData.letterTitle = "The Soundtrack of Us";
            saveCreateDraft(draftData);
        }
        if (draftData.letterSubtitle === "A handwritten page for the things that matter when the room gets quiet.") {
            draftData.letterSubtitle = "A collection of melodies that remind me of our journey together.";
            saveCreateDraft(draftData);
        }
        if (draftData.messageTitle === "A Handwritten Letter") {
            draftData.messageTitle = "What I Never Want You To Forget";
            saveCreateDraft(draftData);
        }

        setDraft(draftData);
        setLoading(false);
    }, [router]);

    const updateDraft = (updates: Partial<GiftData>) => {
        setDraft((previous: GiftData | null) => {
            if (!previous) return previous;
            const next = { ...previous, ...updates };
            saveCreateDraft(next);
            return next;
        });
    };

    const updatePhotoNote = (index: number, value: string) => {
        setDraft((previous: GiftData | null) => {
            if (!previous) return previous;
            const nextNotes = [...(previous.photoNotes ?? [])];
            nextNotes[index] = value;
            const next = { ...previous, photoNotes: nextNotes };
            saveCreateDraft(next);
            return next;
        });
    };

    if (loading || !draft) {
        return (
            <ThemeWrapper>
                <div style={{
                    height: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--og-pink-accent)',
                    gap: '1rem'
                }}>
                    <Sparkles size={48} style={{ animation: 'spin-pulse 2s infinite' }} />
                    <p>Generating your magic link... ✨</p>
                </div>
            </ThemeWrapper>
        );
    }

    return (
        <ThemeWrapper containerClass="preview-container">
            <div className={`creator-toolbar-wrapper ${isCollapsed ? 'collapsed' : ''}`}>
                <div className="creator-toolbar">
                    <div className="toolbar-section">
                        <Link href="/create" className="toolbar-btn">
                            <ArrowLeft size={18} />
                            <span>Edit Wizard</span>
                        </Link>
                    </div>
                    
                    <div className="toolbar-divider" />
                    
                    <div className="toolbar-section">
                        <button 
                            className={`toolbar-btn magic-toggle ${showPencils ? 'active' : ''}`}
                            onClick={() => setShowPencils(!showPencils)}
                        >
                            <Sparkles size={18} />
                            <span>{showPencils ? "Hide Pencils" : "Quick Edit"}</span>
                        </button>
                    </div>

                    <div className="toolbar-divider" />

                    <div className="toolbar-section status-section">
                        <div className="preview-indicator">
                            <div className="pulse-dot" />
                            <span>PREVIEW MODE</span>
                        </div>
                    </div>

                    <div className="toolbar-divider" />
                    
                    <div className="toolbar-section">
                        <Link href="/create/review" className="toolbar-btn publish-btn">
                            <span>Publish</span>
                            <Send size={18} />
                        </Link>
                    </div>

                    <div className="toolbar-divider" />

                    <div className="toolbar-section">
                        <button 
                            className="toolbar-btn close-btn"
                            onClick={() => setIsCollapsed(true)}
                            title="Collapse Toolbar"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>
            </div>

            <button 
                className={`minimized-toolbar-trigger ${isCollapsed ? 'visible' : ''}`}
                onClick={() => setIsCollapsed(false)}
                title="Open Creator Toolbar"
            >
                <div className="trigger-aura" />
                <Sparkles size={24} />
            </button>

            <div className="preview-content">
                <SurpriseExperience
                    gift={normalizeSurpriseGift(draft ?? DEFAULT_GIFT_DATA)}
                    noWrapper={true}
                    editable={true}
                    disableIntroEditing={true}
                    externalShowPencils={showPencils}
                    onShowPencilsChange={setShowPencils}
                    onGiftChange={updateDraft}
                    onPhotoNoteChange={updatePhotoNote}
                />
            </div>
        </ThemeWrapper>
    );
}
