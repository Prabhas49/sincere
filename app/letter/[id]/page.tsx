'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { HeartCrack, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { GiftData } from '@/lib/types';
import SurpriseExperience, { normalizeSurpriseGift } from '@/components/SurpriseExperience';
import ThemeWrapper from '@/components/ThemeWrapper';

export default function LetterPage() {
    const { id } = useParams();
    const [gift, setGift] = useState<GiftData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        const fetchGift = async () => {
            if (!id) return;
            try {
                const response = await fetch(`/api/letters/${id}`);
                if (response.ok) {
                    const data = await response.json();
                    setGift(data);
                } else {
                    setError(true);
                }
            } catch (err) {
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        fetchGift();
    }, [id]);

    if (loading) {
        return (
            <ThemeWrapper>
                <div className="status-container">
                    <div className="sparkle">✨</div>
                    <div className="loading-text">Opening your surprise...</div>
                </div>
                <style jsx>{`
                    .status-container { text-align: center; }
                    .sparkle { font-size: 3rem; animation: pulse 1.5s infinite; }
                    .loading-text { font-family: var(--font-gaegu), cursive; font-size: 2rem; color: var(--og-pink-accent); margin-top: 10px; }
                    @keyframes pulse { 0%, 100% { transform: scale(1); opacity: 0.8; } 50% { transform: scale(1.2); opacity: 1; } }
                `}</style>
            </ThemeWrapper>
        );
    }

    if (error || !gift) {
        return (
            <ThemeWrapper>
                <div className="og-card error-card">
                    <div className="error-icon">
                        <HeartCrack size={48} />
                    </div>
                    <h1>Gift Not Found</h1>
                    <p>Oops! This link seems to be broken or the gift is no longer available.</p>
                    <Link href="/" className="btn-og btn-og-primary back-home">
                        <ArrowLeft size={18} style={{ marginRight: '8px' }} />
                        Create Your Own
                    </Link>
                </div>
                <style jsx>{`
                    .error-card { padding: 3rem 2rem; max-width: 400px; margin: 0 auto; text-align: center; }
                    .error-icon { color: #ff85a1; margin-bottom: 1.5rem; display: flex; justify-content: center; }
                    h1 { font-family: var(--font-gaegu), cursive; font-size: 2.5rem; color: var(--og-pink-accent); margin-bottom: 1rem; }
                    p { margin-bottom: 2rem; font-size: 1.1rem; color: #7d5a5a; }
                    .back-home { width: 100%; padding: 15px; font-size: 1.1rem; }
                `}</style>
            </ThemeWrapper>
        );
    }

    return (
        <div className="relative">
            <div className="fixed top-4 left-4 z-[60] opacity-0 hover:opacity-100 transition-opacity duration-300">
                <Link href="/" className="bg-white/50 backdrop-blur-md p-3 rounded-full shadow-lg border border-white/50 text-gray-800 flex items-center gap-2 font-medium text-sm hover:bg-white transition-colors">
                    <ArrowLeft size={16} />
                    Made with Sincere
                </Link>
            </div>

            <SurpriseExperience gift={normalizeSurpriseGift(gift)} />
        </div>
    );
}
