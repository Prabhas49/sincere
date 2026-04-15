'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Check, QrCode, Lock, Globe } from 'lucide-react';
import { DEFAULT_GIFT_DATA, getCreateDraft, normalizeGiftData } from '@/lib/create-gift';
import { loadCashfreeSdk } from '@/lib/payment-utils';
import { GiftData } from '@/lib/types';
import ThemeWrapper from '@/components/ThemeWrapper';

type CheckoutRegion = 'india' | 'international';
const REGION_KEY = 'valentines:checkout-region';

function buildFinalGift(data: GiftData): GiftData {
    return normalizeGiftData({
        ...data,
        recipientName: data.recipientName.trim(),
        senderName: data.senderName.trim(),
        message: data.message.trim(),
    });
}

export default function CreateReviewPage() {
    const router = useRouter();
    const [draft, setDraft] = useState<GiftData | null>(null);
    const [loadingDraft, setLoadingDraft] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [geo, setGeo] = useState<{ isIndia: boolean; countryName: string } | null>(null);
    const [selectedRegion, setSelectedRegion] = useState<CheckoutRegion | null>(null);

    useEffect(() => {
        const storedDraft = getCreateDraft();
        if (!storedDraft) {
            router.replace('/create');
            return;
        }
        setDraft(storedDraft);
        setLoadingDraft(false);

        fetch('/api/geo')
            .then((res) => res.json())
            .then((data) => setGeo({ isIndia: data.isIndia, countryName: data.countryName }))
            .catch(() => setGeo({ isIndia: false, countryName: 'the United States' }));

        const storedRegion = window.sessionStorage.getItem(REGION_KEY);
        if (storedRegion === 'india' || storedRegion === 'international') {
            setSelectedRegion(storedRegion);
        }
    }, [router]);

    const finalGift = useMemo(() => buildFinalGift(draft ?? DEFAULT_GIFT_DATA), [draft]);

    const chooseRegion = (region: CheckoutRegion) => {
        setSelectedRegion(region);
        window.sessionStorage.setItem(REGION_KEY, region);
    };

    const handlePayment = async () => {
        if (!selectedRegion) return;
        setIsSubmitting(true);
        try {
            const response = await fetch('/api/payments/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    recipientName: finalGift.recipientName,
                    recipientEmail: 'customer@sincere.com',
                    senderName: finalGift.senderName,
                    senderEmail: 'customer@sincere.com',
                    letterData: finalGift,
                    region: selectedRegion,
                }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Failed to initiate payment');
            if (data.gateway === 'cashfree') {
                await loadCashfreeSdk();
                const mode = process.env.NEXT_PUBLIC_CASHFREE_ENVIRONMENT === 'sandbox' ? 'sandbox' : 'production';
                const cashfree = (window as any).Cashfree({ mode });
                await cashfree.checkout({ paymentSessionId: data.paymentSessionId, redirectTarget: '_self' });
                return;
            }
            window.location.href = data.checkoutUrl || data.paymentLink;
        } catch (error) {
            console.error('Payment Error:', error);
            alert(error instanceof Error ? error.message : 'Failed to start payment process');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loadingDraft || !draft) {
        return (
            <ThemeWrapper>
                <div style={{ color: '#ff85a1', fontSize: '1.2rem', fontWeight: '700' }}>
                    Loading review...
                </div>
            </ThemeWrapper>
        );
    }

    return (
        <ThemeWrapper containerClass="review-container">
            {geo && !selectedRegion && (
                <div className="overlay">
                    <div className="og-card modal">
                        <h3>Where are you?</h3>
                        <p>We need your region to show the right price.</p>
                        <div className="region-grid">
                            <button className="btn-og btn-og-primary region-btn" onClick={() => chooseRegion('india')}>
                                I'm in India 🇮🇳
                                <small>UPI / Rs99</small>
                            </button>
                            <button className="btn-og btn-og-secondary region-btn" onClick={() => chooseRegion('international')}>
                                Rest of World 🌎
                                <small>Card / $9.99</small>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="header">
                 <Link href="/create" className="btn-og btn-og-secondary back-btn">
                    <ArrowLeft size={16} style={{ marginRight: '8px' }} />
                    Back to Editor
                </Link>
                <div className="brand">Sincere.</div>
            </div>

            <div className="og-card main-content">
                <span className="eyebrow">Ready to fly?</span>
                <h1>Final Review</h1>
                <p className="desc">Everything looks perfect. Once you publish, your private link and QR code will be ready instantly.</p>

                <div className="summary-section">
                    <div className="summary-row"><span>For:</span><strong>{finalGift.recipientName}</strong></div>
                    <div className="summary-row"><span>From:</span><strong>{finalGift.senderName}</strong></div>
                    <div className="summary-row"><span>Price:</span><strong>{selectedRegion === 'india' ? 'Rs99' : '$9.99'}</strong></div>
                </div>

                <div className="save-note">
                    <strong>Save it the moment it appears.</strong>
                    <span>After payment, copy your private link, download the QR, and take a screenshot for backup so you do not lose access later.</span>
                </div>

                <div className="feature-grid">
                    <div className="feature"><Check size={18} /><span>Private & Secure</span></div>
                    <div className="feature"><QrCode size={18} /><span>QR Code Included</span></div>
                    <div className="feature"><Lock size={18} /><span>Eternal Storage</span></div>
                    <div className="feature"><Globe size={18} /><span>Instant Link</span></div>
                </div>

                <button 
                    type="button" 
                    className="btn-og btn-og-primary publish-btn" 
                    onClick={handlePayment}
                    disabled={isSubmitting || !selectedRegion}
                >
                    {isSubmitting ? 'Processing...' : 'Publish My Gift'}
                </button>
                
                <button type="button" className="btn-og btn-og-secondary change-region-btn" onClick={() => setSelectedRegion(null)}>
                    Change Region
                </button>
            </div>

            <style jsx>{`
                :global(.review-container) {
                    width: 100%;
                    max-width: 540px;
                    margin: 0 auto;
                    position: relative;
                    z-index: 10;
                }

                .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
                .back-btn { padding: 10px 20px; font-size: 0.85rem; }
                .brand { font-family: var(--font-gaegu), cursive; font-size: 2.5rem; color: var(--og-pink-accent); font-weight: 700; text-shadow: 1px 1px 0 white; }

                .main-content { padding: 2.5rem 2rem; text-align: center; }

                .eyebrow { display: block; color: var(--og-pink-accent); font-weight: 700; letter-spacing: 1px; font-size: 0.9rem; margin-bottom: 8px; }
                h1 { font-family: var(--font-gaegu), cursive; font-size: 3.5rem; color: var(--og-pink-accent); margin-top: 0; line-height: 1; text-shadow: 2px 2px 0 white; }
                .desc { font-size: 1rem; line-height: 1.5; color: #7d5a5a; margin-top: 10px; }

                .summary-section { background: rgba(255, 255, 255, 0.5); border-radius: 24px; padding: 20px; margin: 24px 0; border: 2px solid white; }
                .summary-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 1.1rem; border-bottom: 1px solid rgba(0,0,0,0.05); }
                .summary-row:last-child { border-bottom: none; }
                .summary-row strong { color: var(--og-pink-accent); }

                .save-note {
                    display: grid;
                    gap: 8px;
                    margin: 24px 0;
                    padding: 16px 18px;
                    text-align: left;
                    background: rgba(255, 245, 247, 0.95);
                    border: 1px solid rgba(255, 133, 161, 0.2);
                    border-radius: 20px;
                    color: #7d5a5a;
                    font-size: 0.92rem;
                    line-height: 1.5;
                }
                .save-note strong { color: var(--og-pink-accent); }

                .feature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 24px 0; }
                .feature { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; color: #7d5a5a; opacity: 0.8; }

                .publish-btn { width: 100%; padding: 18px; font-size: 1.3rem; margin-top: 10px; }
                .publish-btn:disabled { opacity: 0.6; cursor: not-allowed; }
                
                .change-region-btn { margin-top: 15px; background: transparent; box-shadow: none; font-size: 0.8rem; opacity: 0.6; }

                .overlay { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; background: rgba(255, 133, 161, 0.2); backdrop-filter: blur(8px); padding: 20px; }
                .modal { padding: 2.5rem; width: 100%; max-width: 480px; }
                .modal h3 { font-family: var(--font-gaegu), cursive; font-size: 2.5rem; color: var(--og-pink-accent); margin: 0 0 10px; }
                .modal p { margin-bottom: 24px; font-size: 1.1rem; }
                
                .region-grid { display: grid; gap: 15px; }
                .region-btn { flex-direction: column; padding: 20px; text-align: left; align-items: flex-start; gap: 4px; }
                .region-btn small { font-size: 0.8rem; font-weight: 500; opacity: 0.8; }

                @media (max-width: 480px) {
                    .main-content { padding: 2rem 1.5rem; }
                    .header { padding: 0 16px; }
                }
            `}</style>
        </ThemeWrapper>
    );
}
