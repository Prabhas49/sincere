'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles, Wand2, ShieldCheck, Mail, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import ThemeWrapper from '@/components/ThemeWrapper';

const containerVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.8,
            staggerChildren: 0.15
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
};

export default function AboutUs() {
    return (
        <ThemeWrapper containerClass="about-container" noZoom>
            <header className="header">
                <Link href="/" className="btn-og btn-og-secondary back-btn">
                    <ArrowLeft size={18} style={{ marginRight: '8px' }} />
                    Back Home
                </Link>
                <div className="brand">Sincere.</div>
            </header>

            <motion.main
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="main-area"
            >
                <div className="og-card about-card">
                    <motion.div variants={itemVariants} className="hero-section">
                        <div className="icon-box">
                            <Heart size={48} className="heart-icon" />
                        </div>
                        <h1 className="title">Our Sincere Story</h1>
                        <p className="subtitle italic">
                            Because the most meaningful things we say to each other deserve a special place.
                        </p>
                    </motion.div>

                    <div className="content-stack">
                        <motion.section variants={itemVariants} className="section">
                            <div className="section-head">
                                <Sparkles size={24} color="var(--og-pink-accent)" />
                                <h2>The Vision</h2>
                            </div>
                            <p className="section-body">
                                Sincere was born out of a simple belief: in an era of fleeting digital interactions,
                                your deepest expressions of love should be more than just a text message.
                            </p>
                        </motion.section>

                        <motion.section variants={itemVariants} className="section">
                            <div className="section-head">
                                <Wand2 size={24} color="var(--og-pink-accent)" />
                                <h2>Our Mission</h2>
                            </div>
                            <p className="section-body">
                                We combine the power of AI with human emotion to help you articulate what's in your heart.
                                Timeless, thoughtful, and deeply personal.
                            </p>
                        </motion.section>

                        <motion.div variants={itemVariants} className="action-row">
                             <div className="mini-card">
                                <ShieldCheck size={28} className="mini-icon" />
                                <h3>Private</h3>
                            </div>
                            <Link href="/support" className="mini-card">
                                <Mail size={28} className="mini-icon" />
                                <h3>Support</h3>
                            </Link>
                        </motion.div>

                        <motion.div variants={itemVariants} className="footer-cta">
                            <p className="copyright">© 2026 SINCERE LABS</p>
                            <Link href="/create" className="btn-og btn-og-primary cta-btn">
                                Start Your Story ✨
                            </Link>
                        </motion.div>
                    </div>
                </div>
            </motion.main>

            <style jsx>{`
                :global(.about-container) { width: 100%; max-width: 600px; margin: 0 auto; position: relative; z-index: 10; }
                
                .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding: 0 16px; }
                .back-btn { padding: 8px 16px; font-size: 0.85rem; }
                .brand { font-family: var(--font-gaegu), cursive; font-size: 2.2rem; color: var(--og-pink-accent); font-weight: 700; }

                .about-card { padding: 3rem 2rem; text-align: center; }
                
                .icon-box { width: 80px; height: 80px; background: white; border-radius: 24px; display: flex; align-items: center; justify-content: center; mx-auto; margin: 0 auto 1.5rem; border: 3px solid var(--og-pink-soft); }
                .heart-icon { color: var(--og-pink-accent); fill: rgba(255,133,161,0.1); }
                
                .title { font-family: var(--font-gaegu), cursive; font-size: 3.5rem; color: var(--og-pink-accent); line-height: 1; margin-bottom: 1rem; text-shadow: 2px 2px 0 white; }
                .subtitle { font-size: 1.1rem; color: #7d5a5a; opacity: 0.8; max-width: 300px; margin: 0 auto; line-height: 1.4; }

                .content-stack { margin-top: 2.5rem; display: flex; flex-direction: column; gap: 2rem; text-align: left; }
                
                .section-head { display: flex; align-items: center; gap: 10px; margin-bottom: 0.5rem; }
                .section-head h2 { font-family: var(--font-gaegu), cursive; font-size: 2rem; color: var(--og-pink-accent); margin: 0; }
                .section-body { font-size: 1rem; line-height: 1.6; color: #7d5a5a; padding-left: 34px; }

                .action-row { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
                .mini-card { background: rgba(255,255,255,0.5); border-radius: 20px; padding: 15px; border: 2px solid white; text-align: center; text-decoration: none; display: flex; flex-direction: column; align-items: center; }
                .mini-icon { color: var(--og-pink-accent); margin-bottom: 8px; }
                .mini-card h3 { font-size: 0.9rem; font-weight: 700; color: #7d5a5a; margin: 0; }

                .footer-cta { margin-top: 1rem; border-top: 1px solid rgba(0,0,0,0.05); pt-2rem; text-align: center; }
                .copyright { font-size: 0.7rem; opacity: 0.5; letter-spacing: 2px; margin-bottom: 1.5rem; margin-top: 1.5rem; }
                .cta-btn { width: 100%; padding: 18px; font-size: 1.2rem; }

                @media (max-width: 480px) {
                    .about-card { padding: 2rem 1.5rem; }
                    .title { font-size: 2.8rem; }
                }
            `}</style>
        </ThemeWrapper>
    );
}
