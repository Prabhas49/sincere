'use client';

import React from 'react';
import { ArrowLeft, Gavel } from 'lucide-react';
import Link from 'next/link';
import ThemeWrapper from '@/components/ThemeWrapper';

export default function TermsAndConditions() {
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
                    <Gavel size={40} color="var(--og-pink-accent)" />
                    <h1>Terms of Service</h1>
                </div>

                <div className="content">
                    <p className="last-updated">Last Updated: February 2026</p>
                    
                    <section>
                        <h2>1. Service Scope</h2>
                        <p>Sincere provides a platform for creating and sharing digital love letters and tributes. We are a personalized sentiment service.</p>
                    </section>

                    <section>
                        <h2>2. Acceptance</h2>
                        <p>By using Sincere, you agree to these terms. If you do not agree, please do not use our service.</p>
                    </section>

                    <section>
                        <h2>3. User Conduct</h2>
                        <p>You are responsible for the content you create. You must not use Sincere to harass or share offensive material.</p>
                    </section>

                    <section>
                        <h2>4. Payments</h2>
                        <p>Payments for Sincere gifts are final and non-refundable, as each gift involves immediate resource allocation and digital crafting.</p>
                    </section>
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
                
                .footer { margin-top: 3rem; border-top: 1px solid rgba(0,0,0,0.05); pt-1.5rem; text-align: center; }
                .footer p { font-size: 0.7rem; opacity: 0.4; letter-spacing: 2px; }
                
                @media (max-width: 480px) { .legal-card { padding: 2rem 1.5rem; } }
            `}</style>
        </ThemeWrapper>
    );
}
