'use client';

import React from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import Link from 'next/link';
import ThemeWrapper from '@/components/ThemeWrapper';

export default function PrivacyPolicy() {
    return (
        <ThemeWrapper containerClass="legal-container" noZoom>
            <header className="header">
                <Link href="/" className="btn-og btn-og-secondary back-btn">
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} />
                    Home
                </Link>
                <div className="brand">Sincere.</div>
            </header>

            <main className="og-card legal-card">
                <div className="hero">
                    <Shield size={40} color="var(--og-pink-accent)" />
                    <h1>Privacy Policy</h1>
                </div>

                <div className="content">
                    <p className="last-updated">Last Updated: February 2026</p>
                    
                    <section>
                        <h2>Your Private Moments</h2>
                        <p>At Sincere, your expressions of love are sacred. We take your privacy seriously and ensure that your private tributes are only shared with those you choose.</p>
                    </section>

                    <section>
                        <h2>Data Security</h2>
                        <p>We use industry-standard encryption to protect your data. Your photos and letters are stored securely and never sold to third parties.</p>
                    </section>

                    <section>
                        <h2>Analytics</h2>
                        <p>We use minimal analytics to improve the gift-making experience. This data is anonymized and used only for performance monitoring.</p>
                    </section>

                    <p className="contact-note">Questions? Contact us at support@sincere.com</p>
                </div>

                <footer className="footer">
                    <p>© 2026 SINCERE LABS</p>
                </footer>
            </main>

            <style jsx>{`
                :global(.legal-container) { width: 100%; max-width: 600px; margin: 0 auto; position: relative; z-index: 10; }
                .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding: 0 16px; }
                .back-btn { padding: 8px 16px; font-size: 0.85rem; }
                .brand { font-family: var(--font-gaegu), cursive; font-size: 2.2rem; color: var(--og-pink-accent); font-weight: 700; }

                .legal-card { padding: 3rem 2rem; text-align: left; }
                .hero { text-align: center; margin-bottom: 2rem; }
                .hero h1 { font-family: var(--font-gaegu), cursive; font-size: 3rem; color: var(--og-pink-accent); margin-top: 10px; }

                .last-updated { font-size: 0.85rem; opacity: 0.5; margin-bottom: 2rem; }
                
                h2 { font-family: var(--font-gaegu), cursive; font-size: 2rem; color: var(--og-pink-accent); margin: 1.5rem 0 0.5rem; }
                p { font-size: 0.95rem; line-height: 1.6; color: #7d5a5a; margin-bottom: 1rem; }
                
                .contact-note { margin-top: 2rem; font-weight: 700; text-align: center; color: var(--og-pink-accent); }
                
                .footer { margin-top: 3rem; border-top: 1px solid rgba(0,0,0,0.05); pt-1.5rem; text-align: center; }
                .footer p { font-size: 0.7rem; opacity: 0.4; letter-spacing: 2px; }
                
                @media (max-width: 480px) { .legal-card { padding: 2rem 1.5rem; } }
            `}</style>
        </ThemeWrapper>
    );
}
