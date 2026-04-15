'use client';

import React from 'react';
import { ArrowLeft, Mail, Heart, HelpCircle, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import ThemeWrapper from '@/components/ThemeWrapper';

export default function SupportPage() {
    return (
        <ThemeWrapper containerClass="support-container" noZoom>
            <header className="header">
                <Link href="/" className="btn-og btn-og-secondary back-btn">
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} />
                    Home
                </Link>
                <div className="brand">Sincere.</div>
            </header>

            <main className="og-card support-card">
                <div className="hero">
                    <HelpCircle size={40} color="var(--og-pink-accent)" />
                    <h1>Support & Help</h1>
                    <p>We're here to help you make your surprise perfect! ✨</p>
                </div>

                <div className="support-options">
                    <section className="support-section">
                        <div className="section-head">
                            <Mail size={22} color="var(--og-pink-accent)" />
                            <h2>Email Us</h2>
                        </div>
                        <p>Got questions about your order or need help with the editor? Drop us a line at:</p>
                        <strong className="contact-link">support@sincere.com</strong>
                    </section>

                    <section className="support-section">
                        <div className="section-head">
                            <MessageCircle size={22} color="var(--og-pink-accent)" />
                            <h2>Common Questions</h2>
                        </div>
                        <ul className="faq-list">
                            <li>Is my gift private? ❤️</li>
                            <li>How long is it stored? 🕊️</li>
                            <li>Can I edit after publishing? 🔒</li>
                        </ul>
                        <p className="faq-note">Check our Privacy & Terms for details.</p>
                    </section>
                </div>

                <div className="footer-cta">
                    <Link href="/create" className="btn-og btn-og-primary cta-btn">
                        Back to Creative Mode ✨
                    </Link>
                </div>
            </main>

            <style jsx>{`
                :global(.support-container) { width: 100%; max-width: 600px; margin: 0 auto; position: relative; z-index: 10; }
                .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding: 0 16px; }
                .back-btn { padding: 8px 16px; font-size: 0.85rem; }
                .brand { font-family: var(--font-gaegu), cursive; font-size: 2.2rem; color: var(--og-pink-accent); font-weight: 700; }

                .support-card { padding: 3rem 2.5rem; text-align: center; }
                .hero { margin-bottom: 2.5rem; }
                .hero h1 { font-family: var(--font-gaegu), cursive; font-size: 3.5rem; color: var(--og-pink-accent); margin-top: 10px; line-height: 1; }
                .hero p { font-size: 1.1rem; color: #7d5a5a; opacity: 0.8; margin-top: 10px; }

                .support-options { text-align: left; display: flex; flex-direction: column; gap: 2rem; margin-bottom: 3rem; }
                .support-section { background: rgba(255, 255, 255, 0.5); border-radius: 24px; padding: 24px; border: 2px solid white; }
                .section-head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
                .section-head h2 { font-family: var(--font-gaegu), cursive; font-size: 2.2rem; color: var(--og-pink-accent); margin: 0; }
                .support-section p { font-size: 1rem; color: #7d5a5a; line-height: 1.5; margin-bottom: 8px; }
                
                .contact-link { font-size: 1.3rem; color: var(--og-pink-accent); text-shadow: 1px 1px 0 white; }

                .faq-list { list-style: none; padding: 0; margin: 15px 0; }
                .faq-list li { font-weight: 700; color: #ff85a1; margin-bottom: 10px; padding-left: 20px; position: relative; }
                .faq-list li::before { content: '🌸'; position: absolute; left: 0; font-size: 0.8rem; }
                .faq-note { font-size: 0.85rem !important; opacity: 0.6; }

                .footer-cta { border-top: 1px solid rgba(0,0,0,0.05); padding-top: 2rem; }
                .cta-btn { width: 100%; padding: 18px; font-size: 1.2rem; }

                @media (max-width: 480px) { .support-card { padding: 2rem 1.5rem; } }
            `}</style>
        </ThemeWrapper>
    );
}
