'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Check,
    Copy,
    ExternalLink,
    Loader2,
    QrCode,
    Sparkles,
    Download,
    ArrowLeft,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Quicksand, Playfair_Display, Cormorant_Garamond } from 'next/font/google';
import SurpriseExperience, { normalizeSurpriseGift } from '@/components/SurpriseExperience';

// --- FONT CONFIG ---
const quicksand = Quicksand({
    subsets: ['latin'],
    weight: ['300', '500', '700'],
    variable: '--font-quicksand',
});

const playfair = Playfair_Display({
    subsets: ['latin'],
    weight: ['400', '700'],
    style: ['normal', 'italic'],
    variable: '--font-serif',
});

const cormorant = Cormorant_Garamond({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    style: ['normal', 'italic'],
    variable: '--font-elegant',
});

// --- BRAND COMPONENTS ---



function AmbientPetals() {
    const [petals, setPetals] = useState<any[]>([]);

    useEffect(() => {
        const petalCount = 18;
        const newPetals = Array.from({ length: petalCount }).map((_, i) => ({
            id: i,
            left: `${Math.random() * 100}%`,
            size: Math.random() * 12 + 8,
            duration: Math.random() * 10 + 12,
            delay: Math.random() * 8,
            rotate: Math.random() * 360,
        }));
        setPetals(newPetals);
    }, []);

    return (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
            {petals.map((p) => (
                <motion.div
                    key={p.id}
                    className="absolute bg-[#FFE4E9] opacity-40 rounded-[100%_0_100%_0]"
                    style={{ 
                        left: p.left, 
                        width: p.size, 
                        height: p.size,
                    }}
                    initial={{ y: '-10vh', rotate: p.rotate, opacity: 0 }}
                    animate={{ 
                        y: '110vh', 
                        rotate: p.rotate + 360,
                        opacity: [0, 0.6, 0.6, 0]
                    }}
                    transition={{ 
                        duration: p.duration, 
                        repeat: Infinity, 
                        delay: p.delay,
                        ease: "linear"
                    }}
                />
            ))}
        </div>
    );
}

function PreviewModal({ gift, onClose }: { gift: any; onClose: () => void }) {
    return (
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-black overflow-y-auto"
        >
            <button 
                onClick={onClose}
                className="fixed top-6 right-6 z-[10001] bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full p-3 text-white transition-all border border-white/10 group active:scale-95"
            >
                <ArrowLeft className="rotate-180" size={24} />
            </button>
            
            <div className="relative w-full">
                <SurpriseExperience gift={normalizeSurpriseGift(gift)} />
            </div>
        </motion.div>
    );
}

function SuccessContent() {
    const searchParams = useSearchParams();
    const paymentId = searchParams.get('payment_id') || searchParams.get('order_id');
    const gatewayParam = searchParams.get('gateway');
    const gateway = gatewayParam === 'cashfree' ? 'cashfree' : (searchParams.get('order_id') ? 'cashfree' : 'dodo');

    const [status, setStatus] = useState<'verifying' | 'finalizing' | 'success' | 'error'>('verifying');
    const [generatedId, setGeneratedId] = useState<string | null>(null);
    const [giftData, setGiftData] = useState<any | null>(null);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [showPreview, setShowPreview] = useState(false);

    useEffect(() => {
        if (!paymentId) {
            setStatus('error');
            setError('No payment record found.');
            return;
        }

        const finalizeGift = async () => {
            try {
                setStatus('finalizing');

                const finalizeRes = await fetch('/api/payments/finalize', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ paymentId, gateway }),
                });
                const finalizeData = await finalizeRes.json();
                if (!finalizeRes.ok) throw new Error(finalizeData.error || 'Failed to finalize your gift');

                setGeneratedId(finalizeData.letterId);
                setGiftData(finalizeData.letterData);

                setStatus('success');
            } catch (err: any) {
                console.error(err);
                setError(err.message || 'Something went wrong while finalizing your gift');
                setStatus('error');
            }
        };

        finalizeGift();
    }, [paymentId, gateway]);

    const shareUrl = generatedId ? `${window.location.origin}/letter/${generatedId}` : '';
    const qrUrl = useMemo(() => {
        if (!shareUrl) return '';
        return `/api/qr?data=${encodeURIComponent(shareUrl)}`;
    }, [shareUrl]);

    const copyToClipboard = () => {
        if (!shareUrl) return;
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const downloadQR = async () => {
        if (!qrUrl) return;
        try {
            const response = await fetch(qrUrl);
            const svgContent = await response.text();
            
            // Create a canvas to render the SVG
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Could not get canvas context');
            
            const img = new Image();
            const svgBlob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            
            img.onload = () => {
                // High resolution for print-quality PNG (420x520 aspect ratio)
                const scale = 4; // 4x scale for high PPI
                canvas.width = 420 * scale;
                canvas.height = 520 * scale;
                
                // Draw white background
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                
                canvas.toBlob((blob) => {
                    if (!blob) return;
                    const pngUrl = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = pngUrl;
                    link.download = `sincere-qr-${generatedId}.png`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(pngUrl);
                    URL.revokeObjectURL(url);
                }, 'image/png');
            };
            
            img.src = url;
        } catch (err) {
            console.error('Failed to download QR code as PNG:', err);
        }
    };

    if (status === 'error') {
        return (
            <div className="w-full max-w-lg rounded-[40px] border border-[#C41E3A]/10 bg-white p-12 text-center shadow-2xl shadow-[#C41E3A]/5">
                <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-[30px] bg-rose-50 text-[#C41E3A]">
                    <QrCode size={40} />
                </div>
                <h1 className="font-serif text-4xl text-[#2D1E1F]">Something went wrong</h1>
                <p className="mt-4 text-base leading-relaxed text-neutral-500">{error}</p>
                <Link
                    href="/create"
                    className="mt-10 inline-flex items-center justify-center rounded-full bg-[#C41E3A] px-10 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white shadow-xl shadow-[#C41E3A]/20 transition hover:-translate-y-1"
                >
                    Return to editor
                </Link>
            </div>
        );
    }

    return (
        <>
            <AnimatePresence>
                {showPreview && giftData && (
                    <PreviewModal gift={giftData} onClose={() => setShowPreview(false)} />
                )}
            </AnimatePresence>

            <div className="mx-auto w-full max-w-6xl">
                <AnimatePresence mode="wait">
                    {(status === 'verifying' || status === 'finalizing') && (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.04 }}
                            className="rounded-[50px] border border-[#C41E3A]/5 bg-white px-8 py-24 text-center shadow-2xl shadow-[#C41E3A]/5"
                        >
                            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[30px] bg-[#FFF9F9] text-[#C41E3A]">
                                <Loader2 className="h-12 w-12 animate-spin" />
                            </div>
                            <h2 className="mt-10 font-serif text-5xl text-[#2D1E1F]">
                                {status === 'verifying' ? 'Verifying payment' : 'Sealing your tribute'}
                            </h2>
                            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-neutral-500 font-light">
                                Crafting your permanent digital heirloom. Almost ready...
                            </p>
                        </motion.div>
                    )}

                    {status === 'success' && generatedId && (
                        <motion.div
                            key="success"
                            initial={{ opacity: 0, y: 32 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]"
                        >
                            <div className="rounded-[50px] border border-[#C41E3A]/5 bg-white p-10 md:p-14 shadow-2xl shadow-[#C41E3A]/5 relative overflow-hidden">
                                {/* Accent Decoration */}
                                <div className="absolute top-0 right-0 w-32 h-32 bg-[#FFE4E9]/30 rounded-bl-[100%] pointer-events-none" />
                                
                                <div className="relative inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-[#C41E3A] text-white shadow-xl shadow-[#C41E3A]/20">
                                    <Check size={36} strokeWidth={3} />
                                </div>
                                
                                <p className="mt-10 text-[10px] uppercase tracking-[0.4em] text-[#C41E3A] font-bold">Successfully Finalized</p>
                                <h1 className="mt-4 font-serif text-6xl tracking-tight text-[#2D1E1F] leading-[1.1]">
                                    Your tribute is <br /><span className="italic font-[family-name:var(--font-elegant)]">forever.</span>
                                </h1>
                                <p className="mt-8 max-w-xl text-lg leading-relaxed text-neutral-500 font-light">
                                    Your sentiment has been beautifully preserved. The private link below is now live and ready to be shared with your loved one.
                                </p>

                                <div className="mt-8 rounded-[32px] border border-[#C41E3A]/10 bg-[#FFF6F7] p-6 text-left">
                                    <p className="text-[10px] uppercase tracking-[0.35em] text-[#C41E3A] font-bold">Do Not Lose This</p>
                                    <p className="mt-3 text-sm leading-7 text-[#6B4C4F]">
                                        Take a screenshot of this page, copy the private link, and download the QR code now.
                                        If you lose all three, getting back to this gift can be difficult.
                                    </p>
                                </div>

                                <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                                    <button
                                        onClick={() => setShowPreview(true)}
                                        className="inline-flex flex-1 items-center justify-center gap-3 rounded-full bg-[#2D1E1F] px-8 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-white transition hover:-translate-y-1 shadow-xl shadow-black/10"
                                    >
                                        Watch Experience
                                        <ExternalLink size={16} />
                                    </button>
                                    <Link
                                        href="/create"
                                        className="inline-flex flex-1 items-center justify-center gap-3 rounded-full border border-[#C41E3A]/10 bg-white px-8 py-5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C41E3A] transition hover:bg-[#FFE4E9]/30"
                                    >
                                        Create another
                                        <Sparkles size={16} />
                                    </Link>
                                </div>

                                <div className="mt-10 rounded-[35px] bg-[#FFF9F9] p-6 border border-[#C41E3A]/5">
                                    <p className="mb-4 text-[10px] uppercase tracking-[0.3em] text-neutral-400 font-bold">Private share link</p>
                                    <div className="flex flex-col gap-3 sm:flex-row">
                                        <input
                                            type="text"
                                            readOnly
                                            value={shareUrl}
                                            className="min-w-0 flex-1 rounded-[22px] border border-[#C41E3A]/10 bg-white px-6 py-4 text-sm text-[#2D1E1F] outline-none font-medium truncate"
                                        />
                                        <button
                                            onClick={copyToClipboard}
                                            className="inline-flex items-center justify-center gap-3 rounded-[22px] bg-[#C41E3A] px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:-translate-y-1 shadow-lg shadow-[#C41E3A]/15 active:scale-95"
                                        >
                                            {copied ? <Check size={16} /> : <Copy size={16} />}
                                            {copied ? 'Copied' : 'Copy'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col h-full gap-8">
                                <div className="flex-1 rounded-[50px] border border-[#C41E3A]/5 bg-white p-10 md:p-12 shadow-2xl shadow-[#C41E3A]/5 text-center flex flex-col items-center">
                                    <p className="text-[10px] uppercase tracking-[0.4em] text-neutral-400 font-bold mb-6">Visual Gift Tag</p>
                                    <h2 className="font-serif text-3xl text-[#2D1E1F] mb-6">Scan instantly.</h2>
                                    
                                    <div className="relative group w-full max-w-[340px]">
                                        <div className="absolute -inset-4 bg-gradient-to-tr from-[#FFE4E9] to-[#FFF9F9] rounded-[48px] opacity-50 blur-xl group-hover:opacity-100 transition duration-500" />
                                        <div className="relative rounded-[40px] bg-white p-6 shadow-xl border border-[#C41E3A]/5">
                                            {qrUrl ? (
                                                <img
                                                    src={qrUrl}
                                                    alt="Sincere QR Code"
                                                    className="w-full aspect-square rounded-[24px]"
                                                />
                                            ) : null}
                                        </div>
                                    </div>

                                    <button 
                                        onClick={downloadQR}
                                        className="mt-10 flex items-center gap-3 text-[#C41E3A] font-bold text-[10px] uppercase tracking-[0.3em] hover:opacity-70 transition-opacity"
                                    >
                                        <Download size={18} />
                                        Download high-res QR
                                    </button>

                                    <p className="mt-6 max-w-[320px] text-center text-sm leading-6 text-neutral-500">
                                        Best practice: download the QR, copy the link, and keep a screenshot in your photos as a backup.
                                    </p>
                                </div>

                                <div className="rounded-[40px] bg-[#2D1E1F] p-8 text-white shadow-2xl shadow-black/10">
                                    <p className="text-[9px] uppercase tracking-[0.4em] text-white/40 font-bold mb-4">Permanent Preservation</p>
                                    <p className="text-sm font-light leading-relaxed text-white/70 italic">
                                        "We host your Sincere gift on our secure, private cloud indefinitely. Your message is now part of an eternal digital legacy."
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </>
    );
}

export default function PaymentSuccess() {
    return (
        <div className={`${quicksand.variable} ${playfair.variable} ${cormorant.variable} relative min-h-screen overflow-x-hidden bg-[#FFF9F9] selection:bg-[#C41E3A] selection:text-white font-sans antialiased px-6 py-12 md:px-12 md:py-20`}>
            
            <AmbientPetals />

            <div className="relative z-10 mx-auto max-w-7xl">
                <header className="mb-16 flex items-center justify-between pb-8 border-b border-[#C41E3A]/5">
                    <Link href="/" className="transition-opacity hover:opacity-80">
                        <div className="font-serif text-3xl font-bold text-[#C41E3A]">Sincere.</div>
                    </Link>
                    <Link
                        href="/"
                        className="group flex items-center gap-2 text-[10px] font-bold uppercase tracking-[3px] text-neutral-400 hover:text-[#C41E3A] transition-colors"
                    >
                        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                        Exit to Home
                    </Link>
                </header>

                <Suspense fallback={<div className="flex justify-center pt-24"><Loader2 className="h-12 w-12 animate-spin text-[#C41E3A]" /></div>}>
                    <SuccessContent />
                </Suspense>

                <footer className="mt-24 text-center">
                    <p className="text-[10px] uppercase tracking-[3px] text-neutral-300 font-bold">
                        © 2026 SINCERE LABS • THE ART OF SENTIMENT
                    </p>
                </footer>
            </div>
        </div>
    );
}

