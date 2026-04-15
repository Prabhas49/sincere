'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Heart,
    ChevronRight,
    ChevronLeft,
    Eye,
    Sparkles,
    Image as ImageIcon,
    Type,
    Gift,
    X,
    UserCircle2,
    Flower2,
    Lock,
    Check,
    Save,
    Wand2,
    Upload,
    Music
} from 'lucide-react';

import SurpriseExperience, { normalizeSurpriseGift } from '@/components/SurpriseExperience';
import {
    DEFAULT_GIFT_DATA,
    getCreateDraft,
    normalizeGiftData,
    saveCreateDraft,
} from '@/lib/create-gift';
import { GiftData } from '@/lib/types';
import ThemeWrapper from '@/components/ThemeWrapper';
import WizardStep from './WizardStep';
import './create-wizard.css';

async function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
                return;
            }
            reject(new Error('Failed to read image.'));
        };
        reader.onerror = () => reject(new Error('Failed to read image.'));
        reader.readAsDataURL(file);
    });
}

/**
 * Compresses and resizes an image to stay within Vercel's payload limits.
 * Targets ~1200px max dimension and 0.8 quality.
 */
async function optimizeImage(dataUrl: string): Promise<string> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const MAX_WIDTH = 1200;
            const MAX_HEIGHT = 1200;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            
            // 0.8 quality provides great balance of clarity and size
            resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.src = dataUrl;
    });
}

const STEPS = [
    { id: 'names', title: 'Basics', icon: <UserCircle2 size={18} /> },
    { id: 'intro', title: 'Intro', icon: <Type size={18} /> },
    { id: 'question', title: 'Question', icon: <Heart size={18} /> },
    { id: 'memories', title: 'Photos', icon: <ImageIcon size={18} /> },
    { id: 'music', title: 'Soundtrack', icon: <Music size={18} /> },
    { id: 'letter', title: 'Message', icon: <Gift size={18} /> },
    { id: 'coupons', title: 'Promises', icon: <Flower2 size={18} /> },
    { id: 'polaroid', title: 'Secret', icon: <Lock size={18} /> },
];

function StepIndicator({ currentStep, totalSteps, onStepClick }: { currentStep: number; totalSteps: number; onStepClick: (idx: number) => void }) {
    return (
        <div className="step-indicator">
            <div className="step-track">
                <motion.div
                    className="step-progress"
                    initial={false}
                    animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
            </div>
            <div className="step-dots">
                {STEPS.map((step, idx) => (
                    <button
                        key={step.id}
                        className={`step-dot ${idx === currentStep ? 'active' : ''} ${idx < currentStep ? 'completed' : ''}`}
                        onClick={() => onStepClick(idx)}
                        aria-label={`Go to ${step.title}`}
                    >
                        {idx < currentStep ? <Check size={12} /> : step.icon}
                    </button>
                ))}
            </div>
        </div>
    );
}

function AutoSaveIndicator({ saving }: { saving: boolean }) {
    return (
        <div className={`auto-save ${saving ? 'saving' : 'saved'}`}>
            {saving ? (
                <>
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1 }}
                        style={{ width: 12, height: 12 }}
                    >
                        <Save size={12} />
                    </motion.div>
                    <span>Saving...</span>
                </>
            ) : (
                <>
                    <Check size={12} />
                    <span>Saved</span>
                </>
            )}
        </div>
    );
}

export default function CreatePage() {
    const router = useRouter();
    const [formData, setFormData] = useState<GiftData>(normalizeSurpriseGift(DEFAULT_GIFT_DATA));
    const [step, setStep] = useState(0);
    const [showPreview, setShowPreview] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [saving, setSaving] = useState(false);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        setMounted(true);
        const storedDraft = getCreateDraft();
        let draft = normalizeSurpriseGift(storedDraft ?? DEFAULT_GIFT_DATA);
        
        // Migration: If the user has the old default opening line, update it to the new one.
        if (draft.openingLine === "I have a question" || draft.openingLine === "I have a special question..." || draft.openingLine === "Locked with love. Enter our secret word to begin... ✨") {
            draft.openingLine = "You've unlocked my heart. Now for the big question... ✨";
        }
        
        // Migration: Subtitle
        if (draft.giftSubtitle === "You're the most special person ever! Here's why you matter to me:") {
            draft.giftSubtitle = "Here's your surprise ✨";
        }

        // Migration: Title
        if (draft.giftTitle === "Yayyyy! My Heart is Yours! 🌸") {
            draft.giftTitle = "A Little Surprise, Just for You ✨";
        }
        
        // Migration: Song Page Text
        if (draft.letterTitle === "What I Never Want You To Forget") {
            draft.letterTitle = "The Soundtrack of Us";
        }
        if (draft.letterSubtitle === "A handwritten page for the things that matter when the room gets quiet.") {
            draft.letterSubtitle = "A collection of melodies that remind me of our journey together.";
        }
        if (draft.messageTitle === "A Handwritten Letter") {
            draft.messageTitle = "What I Never Want You To Forget";
        }

        // Migration: Ensure at least 4 photo slots
        if (!draft.photos || draft.photos.length < 4) {
            const nextPhotos = [...(draft.photos || [])];
            while (nextPhotos.length < 4) nextPhotos.push('');
            draft.photos = nextPhotos;
        }
        if (!draft.photoNotes || draft.photoNotes.length < 4) {
            const nextNotes = [...(draft.photoNotes || [])];
            while (nextNotes.length < 4) nextNotes.push('');
            draft.photoNotes = nextNotes;
        }
        
        setFormData(draft);
        saveCreateDraft(draft);
    }, []);

    const updateGift = useCallback((updates: Partial<GiftData>) => {
        setFormData((previous) => {
            const next = normalizeSurpriseGift(
                normalizeGiftData({ ...previous, ...updates }),
            );
            saveCreateDraft(next);
            return next;
        });
    }, []);

    const handleSave = useCallback(() => {
        setSaving(true);
        saveCreateDraft(formData);
        setTimeout(() => setSaving(false), 800);
    }, [formData]);

    useEffect(() => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            saveCreateDraft(formData);
            setSaving(false);
        }, 1500);
        setSaving(true);
        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, [formData]);

    const handleNext = useCallback(() => {
        handleSave();
        if (step < STEPS.length - 1) setStep(step + 1);
        else handleGoPreview();
    }, [step, handleSave]);

    const handlePrev = useCallback(() => {
        handleSave();
        if (step > 0) setStep(step - 1);
    }, [step, handleSave]);

    const handleGoPreview = () => {
        saveCreateDraft(formData);
        router.push('/create/preview');
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                handleNext();
            }
            if (e.key === 'ArrowLeft' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                handlePrev();
            }
            if (e.key === 'Escape') {
                if (showPreview) setShowPreview(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showPreview, handleNext, handlePrev]);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const rawDataUrl = await fileToDataUrl(file);
        const dataUrl = await optimizeImage(rawDataUrl);
        const nextPhotos = [...formData.photos];
        nextPhotos[index] = dataUrl;
        updateGift({ photos: nextPhotos });
    };

    const handlePolaroidUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const rawDataUrl = await fileToDataUrl(file);
        const dataUrl = await optimizeImage(rawDataUrl);
        updateGift({ polaroidImage: dataUrl });
    };

    if (!mounted) return null;

    return (
        <ThemeWrapper containerClass="wizard-container">
            {/* Preview Modal */}
            <AnimatePresence>
                {showPreview && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="preview-overlay"
                        onClick={() => setShowPreview(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="preview-modal"
                            onClick={e => e.stopPropagation()}
                        >
                            <button className="close-preview" onClick={() => setShowPreview(false)}>
                                <X size={24} />
                            </button>
                            <div className="preview-content">
                                <SurpriseExperience gift={formData} noWrapper={true} previewMode={true} />
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="wizard-layout">
                {/* Sidebar — Desktop */}
                <aside className="wizard-sidebar">
                    <div className="brand">
                        <img 
                            src="/branding/logo_hand_drawn_cute.png" 
                            alt="Sincere Logo" 
                            className="brand-logo-img"
                        />
                        <h2>Create</h2>
                    </div>

                    <nav className="step-list">
                        {STEPS.map((s, idx) => (
                            <motion.div
                                key={s.id}
                                className={`step-item ${idx === step ? 'active' : ''} ${idx < step ? 'completed' : ''}`}
                                onClick={() => setStep(idx)}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <div className="step-circle">
                                    {idx < step ? <Check size={16} /> : s.icon}
                                </div>
                                <span className="step-label">{s.title}</span>
                            </motion.div>
                        ))}
                    </nav>

                    <div className="wizard-tip-card secondary">
                        <Wand2 size={16} />
                        <p><strong>Pro tip:</strong> Press <kbd>⌘</kbd> + <kbd>→</kbd> to skip ahead!</p>
                    </div>

                    <button className="preview-toggle" onClick={() => setShowPreview(true)}>
                        <Eye size={18} /> Preview
                    </button>
                </aside>

                <main className="wizard-main">
                    {/* Mobile Header */}
                    <div className="mobile-wizard-hdr">
                        <div className="m-hdr-top">
                            <span className="m-step-title">{STEPS[step].title}</span>
                            <span className="m-step-count">{step + 1}/{STEPS.length}</span>
                        </div>
                        <div className="m-progress-track">
                            {STEPS.map((_, idx) => (
                                <div key={idx} className={`m-step-dot ${idx === step ? 'active' : ''} ${idx < step ? 'done' : ''}`} />
                            ))}
                        </div>
                        <div className="wizard-banner-note mobile">
                            <Sparkles size={12} />
                            <span>Edit any text in Preview Mode later! ✨</span>
                        </div>
                    </div>

                    <div className="step-canvas">
                        {/* Desktop Header */}
                        <header className="wizard-header">
                            <div className="header-top">
                                <div className="step-title">
                                    <motion.span
                                        key={step}
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="step-number"
                                    >
                                        {step + 1}
                                    </motion.span>
                                    <h2>{STEPS[step].title}</h2>
                                </div>
                                <AutoSaveIndicator saving={saving} />
                            </div>

                            <motion.div 
                                className="wizard-banner-note"
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 }}
                            >
                                <Sparkles size={14} />
                                <span><strong>Magic Edit:</strong> Don't worry about being perfect yet! You can edit any text directly in <strong>Preview Mode</strong> later. ✨</span>
                            </motion.div>

                            <StepIndicator currentStep={step} totalSteps={STEPS.length} onStepClick={setStep} />
                        </header>

                        <div className="step-container">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={STEPS[step].id}
                                    initial={{ opacity: 0, rotateX: -15, y: 40, scale: 0.94 }}
                                    animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, rotateX: 15, y: -40, scale: 0.94 }}
                                    transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.8 }}
                                    className="step-form"
                                    style={{ transformPerspective: 1200, transformOrigin: 'top center' }}
                                >
                                    {step === 0 && (
                                        <WizardStep icon={<Sparkles size={32} />} title="Who is this for?" subtitle="Let's start with the basics.">
                                            <div className="form-stack">
                                                <div className="input-float">
                                                    <input
                                                        type="text"
                                                        id="recipientName"
                                                        value={formData.recipientName}
                                                        onChange={(e) => updateGift({ recipientName: e.target.value })}
                                                        placeholder=" "
                                                    />
                                                    <label htmlFor="recipientName">Their name</label>
                                                </div>
                                                <div className="input-float">
                                                    <input
                                                        type="text"
                                                        id="senderName"
                                                        value={formData.senderName}
                                                        onChange={(e) => updateGift({ senderName: e.target.value })}
                                                        placeholder=" "
                                                    />
                                                    <label htmlFor="senderName">Your name</label>
                                                </div>
                                            </div>
                                        </WizardStep>
                                    )}

                                    {step === 1 && (
                                        <WizardStep icon={<Type size={32} />} title="First impressions" subtitle="What they see when they open the link.">
                                            <div className="form-stack">
                                                <div className="input-float">
                                                    <input
                                                        type="text"
                                                        id="openingTitle"
                                                        value={formData.openingTitle}
                                                        onChange={(e) => updateGift({ openingTitle: e.target.value })}
                                                        placeholder=" "
                                                    />
                                                    <label htmlFor="openingTitle">Headline</label>
                                                </div>
                                                <div className="input-float">
                                                    <textarea
                                                        id="openingLine"
                                                        value={formData.openingLine}
                                                        onChange={(e) => updateGift({ openingLine: e.target.value })}
                                                        placeholder=" "
                                                        rows={3}
                                                    />
                                                    <label htmlFor="openingLine">Subtitle</label>
                                                </div>
                                            </div>
                                        </WizardStep>
                                    )}

                                    {step === 2 && (
                                        <WizardStep icon={<Heart size={32} />} title="The big moment" subtitle="Set up the question they'll answer.">
                                            <div className="form-stack">
                                                <div className="input-float">
                                                    <input
                                                        type="text"
                                                        id="questionText"
                                                        value={formData.questionText}
                                                        onChange={(e) => updateGift({ questionText: e.target.value })}
                                                        placeholder=" "
                                                    />
                                                    <label htmlFor="questionText">The question</label>
                                                </div>
                                                <div className="input-row">
                                                    <div className="input-float">
                                                        <input
                                                            type="text"
                                                            id="yesButton"
                                                            value={formData.yesButtonText}
                                                            onChange={(e) => updateGift({ yesButtonText: e.target.value })}
                                                            placeholder=" "
                                                        />
                                                        <label htmlFor="yesButton">Yes button</label>
                                                    </div>
                                                    <div className="input-float">
                                                        <input
                                                            type="text"
                                                            id="noButton"
                                                            value={formData.noButtonText}
                                                            onChange={(e) => updateGift({ noButtonText: e.target.value })}
                                                            placeholder=" "
                                                        />
                                                        <label htmlFor="noButton">No button</label>
                                                    </div>
                                                </div>
                                            </div>
                                        </WizardStep>
                                    )}

                                    {step === 3 && (
                                        <WizardStep icon={<ImageIcon size={32} />} title="Memories together" subtitle="Pick photos that tell your story.">
                                            <div className="input-float" style={{ marginBottom: '1.5rem' }}>
                                                <input
                                                    type="text"
                                                    id="memoryTitle"
                                                    value={formData.memoryTitle || ''}
                                                    onChange={(e) => updateGift({ memoryTitle: e.target.value })}
                                                    placeholder=" "
                                                />
                                                <label htmlFor="memoryTitle">Section Title (e.g. Our Moments)</label>
                                            </div>
                                            <div className="photo-grid-wizard">
                                                {formData.photos.map((photo, idx) => (
                                                    <motion.div
                                                        key={idx}
                                                        className="photo-entry"
                                                        initial={{ opacity: 0, y: 10 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        transition={{ delay: idx * 0.1 }}
                                                    >
                                                        <div className="photo-upload-zone">
                                                            {photo ? (
                                                                    <div className="photo-preview">
                                                                        <img src={photo} alt={`Memory ${idx + 1}`} />
                                                                        
                                                                        <button
                                                                            type="button"
                                                                            className="remove-photo"
                                                                            onClick={(e) => {
                                                                                e.preventDefault();
                                                                                e.stopPropagation();
                                                                                const nextPhotos = [...formData.photos];
                                                                                nextPhotos[idx] = '';
                                                                                updateGift({ photos: nextPhotos });
                                                                            }}
                                                                        >
                                                                            <X size={16} />
                                                                        </button>

                                                                        <label htmlFor={`photo-${idx}`} className="photo-overlay">
                                                                            <Upload size={20} />
                                                                            <span>Change</span>
                                                                        </label>
                                                                    </div>
                                                            ) : (
                                                                <label htmlFor={`photo-${idx}`} className="photo-placeholder">
                                                                    <div className="placeholder-icon">
                                                                        <ImageIcon size={28} />
                                                                    </div>
                                                                    <span>Photo {idx + 1}</span>
                                                                    <span className="placeholder-hint">Click to upload</span>
                                                                </label>
                                                            )}
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                id={`photo-${idx}`}
                                                                onChange={(e) => handlePhotoUpload(e, idx)}
                                                            />
                                                        </div>
                                                        <div className="photo-note-wrapper">
                                                            <textarea
                                                                placeholder="Add a note about this memory..."
                                                                value={formData.photoNotes?.[idx] || ''}
                                                                onChange={(e) => {
                                                                    const next = [...(formData.photoNotes ?? ['', '', '', ''])];
                                                                    next[idx] = e.target.value;
                                                                    updateGift({ photoNotes: next });
                                                                }}
                                                            />
                                                            <span className="photo-number">{idx + 1}</span>
                                                        </div>
                                                    </motion.div>
                                                ))}
                                            </div>
                                        </WizardStep>
                                    )}

                                    {step === 4 && (
                                        <WizardStep icon={<Music size={32} />} title="The soundtrack" subtitle="Add a song that defines your relationship.">
                                            <div className="form-stack">
                                                <div className="input-float">
                                                    <input
                                                        type="text"
                                                        id="musicUrl"
                                                        value={formData.musicUrl || ''}
                                                        onChange={(e) => updateGift({ musicUrl: e.target.value })}
                                                        placeholder=" "
                                                    />
                                                    <label htmlFor="musicUrl">Spotify or YouTube URL</label>
                                                </div>
                                                <div className="wizard-tip-card" style={{ marginTop: '1rem', background: 'rgba(255, 255, 255, 0.5)' }}>
                                                    <Sparkles size={16} />
                                                    <p style={{ fontSize: '0.85rem' }}>Paste a Spotify track link or YouTube link to create a beautiful player.</p>
                                                </div>
                                            </div>
                                        </WizardStep>
                                    )}

                                    {step === 5 && (
                                        <WizardStep icon={<Gift size={32} />} title="Your message" subtitle="Write something from the heart.">
                                            <div className="form-stack">
                                                <div className="input-float">
                                                    <input
                                                        type="text"
                                                        id="messageTitle"
                                                        value={formData.messageTitle}
                                                        onChange={(e) => updateGift({ messageTitle: e.target.value })}
                                                        placeholder=" "
                                                    />
                                                    <label htmlFor="messageTitle">Title</label>
                                                </div>
                                                <div className="input-float">
                                                    <textarea
                                                        id="message"
                                                        className="message-area"
                                                        value={formData.message}
                                                        onChange={(e) => updateGift({ message: e.target.value })}
                                                        placeholder=" "
                                                        rows={8}
                                                    />
                                                    <label htmlFor="message">Your message</label>
                                                </div>
                                            </div>
                                        </WizardStep>
                                    )}

                                    {step === 6 && (
                                        <WizardStep icon={<Flower2 size={32} />} title="Promises & coupons" subtitle="Sweet things they can redeem." className="coupon-step-wrap">
                                            <div className="coupon-wizard-grid">
                                                {(formData.coupons || ['', '', '', '']).map((c, i) => (
                                                    <motion.div
                                                        key={i}
                                                        className="coupon-wizard-item"
                                                        whileHover={{ scale: 1.02 }}
                                                    >
                                                        <input
                                                            type="text"
                                                            value={c}
                                                            placeholder={['Free hug', 'Movie night', 'Cook for you', 'Your wish'][i]}
                                                            onChange={e => {
                                                                const next = [...(formData.coupons || ['', '', '', ''])];
                                                                next[i] = e.target.value;
                                                                updateGift({ coupons: next });
                                                            }}
                                                        />
                                                    </motion.div>
                                                ))}
                                            </div>
                                            <div className="input-float">
                                                <input
                                                    type="text"
                                                    id="couponTitle"
                                                    value={formData.couponTitle || ''}
                                                    placeholder=" "
                                                    onChange={e => updateGift({ couponTitle: e.target.value })}
                                                />
                                                <label htmlFor="couponTitle">Section title</label>
                                            </div>
                                        </WizardStep>
                                    )}

                                    {step === 7 && (
                                        <WizardStep icon={<Lock size={32} />} title="Secret polaroid" subtitle="Lock a private photo behind a password.">
                                            <div className="ps-layout">
                                                <label htmlFor="polaroid-upload" className="ps-left">
                                                    {formData.polaroidImage ? (
                                                        <div className="ps-polaroid-frame">
                                                            <div className="ps-photo-wrap">
                                                                <img src={formData.polaroidImage} alt="preview" />
                                                            </div>
                                                            <p className="ps-caption-preview">{formData.polaroidCaption || 'Your caption'}</p>
                                                        </div>
                                                    ) : (
                                                        <div className="ps-empty">
                                                            <Upload size={32} />
                                                            <span>Upload photo</span>
                                                        </div>
                                                    )}
                                                    <input id="polaroid-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePolaroidUpload} />
                                                </label>

                                                <div className="ps-right">
                                                    <div className="input-float">
                                                        <input
                                                            type="text"
                                                            id="polaroidTitle"
                                                            value={formData.polaroidTitle || ''}
                                                            placeholder=" "
                                                            onChange={e => updateGift({ polaroidTitle: e.target.value })}
                                                        />
                                                        <label htmlFor="polaroidTitle">Card Title (e.g. Secret Memory)</label>
                                                    </div>

                                                    <div className="input-float">
                                                        <input
                                                            type="text"
                                                            id="polaroidCaption"
                                                            value={formData.polaroidCaption || ''}
                                                            placeholder=" "
                                                            onChange={e => updateGift({ polaroidCaption: e.target.value })}
                                                        />
                                                        <label htmlFor="polaroidCaption">Caption</label>
                                                    </div>

                                                    <div className="password-type-toggle">
                                                        <button
                                                            type="button"
                                                            className={(formData.polaroidPasswordType || 'text') === 'text' ? 'active' : ''}
                                                            onClick={() => updateGift({ polaroidPasswordType: 'text' })}
                                                        >
                                                            Name
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={formData.polaroidPasswordType === 'pin' ? 'active' : ''}
                                                            onClick={() => updateGift({ polaroidPasswordType: 'pin' })}
                                                        >
                                                            PIN
                                                        </button>
                                                    </div>

                                                    <div className="input-float">
                                                        <input
                                                            type={formData.polaroidPasswordType === 'pin' ? 'password' : 'text'}
                                                            id="polaroidPassword"
                                                            value={formData.polaroidPassword || ''}
                                                            placeholder=" "
                                                            onChange={e => updateGift({ polaroidPassword: e.target.value })}
                                                        />
                                                        <label htmlFor="polaroidPassword">{formData.polaroidPasswordType === 'pin' ? 'PIN (4-6 digits)' : 'Password'}</label>
                                                    </div>

                                                    <div className="input-float">
                                                        <input
                                                            type="text"
                                                            id="polaroidHint"
                                                            value={formData.polaroidHint || ''}
                                                            placeholder=" "
                                                            onChange={e => updateGift({ polaroidHint: e.target.value })}
                                                        />
                                                        <label htmlFor="polaroidHint">Hint</label>
                                                    </div>
                                                </div>
                                            </div>
                                        </WizardStep>
                                    )}
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        <footer className="wizard-footer">
                            <motion.button
                                className="btn-og btn-og-secondary back-step"
                                onClick={handlePrev}
                                disabled={step === 0}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <ChevronLeft size={18} /> Back
                            </motion.button>
                            <motion.button
                                className="btn-og btn-og-primary next-step"
                                onClick={handleNext}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                {step === STEPS.length - 1 ? 'Finish' : 'Continue'}
                                {step < STEPS.length - 1 && <ChevronRight size={18} />}
                            </motion.button>
                        </footer>
                    </div>
                </main>
            </div>
        </ThemeWrapper>
    );
}
