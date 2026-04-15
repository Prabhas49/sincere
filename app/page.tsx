'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import ThemeWrapper from '@/components/ThemeWrapper';
import { PenTool, Sparkles, Anchor, Heart } from 'lucide-react';



/* ─── Pure CSS Petals (GPU-only, zero JS per frame) ───────────── */
function AmbientPetals() {
    const [petals, setPetals] = useState<
        Array<{
            id: number;
            left: string;
            size: number;
            duration: number;
            delay: number;
            rotate: number;
        }>
    >([]);

    useEffect(() => {
        const nextPetals = Array.from({ length: 12 }, (_, index) => ({
            id: index,
            left: `${Math.random() * 100}%`,
            size: Math.random() * 12 + 8,
            duration: Math.random() * 10 + 14,
            delay: Math.random() * 8,
            rotate: Math.random() * 360,
        }));
        setPetals(nextPetals);
    }, []);

    return (
        <>
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                {petals.map((petal) => (
                    <div
                        key={petal.id}
                        className="petal-float"
                        style={{
                            left: petal.left,
                            width: petal.size,
                            height: petal.size,
                            animationDuration: `${petal.duration}s`,
                            animationDelay: `${petal.delay}s`,
                            ['--petal-rotate' as string]: `${petal.rotate}deg`,
                        }}
                    />
                ))}
            </div>
            <style jsx>{`
                .petal-float {
                    position: absolute;
                    border-radius: 100% 0 100% 0;
                    background: #FFE4E9;
                    opacity: 0;
                    top: -20px;
                    animation: petalDrift linear infinite;
                    will-change: transform;
                    transform: translate3d(0, 0, 0);
                }
                @keyframes petalDrift {
                    0% {
                        transform: translate3d(0, -10dvh, 0) rotate(var(--petal-rotate, 0deg));
                        opacity: 0;
                    }
                    8% { opacity: 0.5; }
                    85% { opacity: 0.5; }
                    100% {
                        transform: translate3d(0, 110dvh, 0) rotate(calc(var(--petal-rotate, 0deg) + 360deg));
                        opacity: 0;
                    }
                }
            `}</style>
        </>
    );
}

function SectionReveal({
    children,
    delay = 0,
}: {
    children: React.ReactNode;
    delay?: number;
}) {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: '-100px' });

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
        >
            {children}
        </motion.div>
    );
}

const FAQ_ITEMS = [
    {
        q: 'How long does the link last?',
        a: "Permanently. We host your Sincere gift on our secure, private cloud indefinitely. Your loved one can revisit your message years from now, and it will be just as beautiful as the day you sent it.",
    },
    {
        q: 'Can I add personal photos?',
        a: 'Yes. You can upload a cherished photo which our system elegantly typesets into a digital Polaroid-style frame as part of the experience.',
    },
    {
        q: 'Is my message private?',
        a: 'Absolutely. Each gift is assigned a unique, obfuscated link. Only those with the direct URL can view it. We do not index your gifts on search engines or share your data.',
    },

];

const REVIEWS = [
    {
        author: 'Emily P.',
        initials: 'EP',
        text: "I sent this to my mom and she called me crying. She said it was better than any bouquet I've ever sent.",
    },
    {
        author: 'James D.',
        initials: 'JD',
        text: 'The animations are so delicate. It felt like a high-end experience. My wife still revisits her link every single morning.',
    },
    {
        author: 'Sarah K.',
        initials: 'SK',
        text: "A permanent digital letter is such a beautiful idea. Knowing it's always there makes it feel like a real heirloom.",
    },
];

const FEATURES = [
    {
        icon: <img src="/branding/icon_letter.png" className="h-20 w-20 object-contain" style={{ animation: 'logoFloat 3s ease-in-out infinite' }} />,
        title: 'Classical Sincerity',
        desc: 'We use boutique, high-contrast serif typography used by world-class fashion houses to ensure your message feels as valuable as a handwritten letter.',
    },
    {
        icon: <img src="/branding/icon_memories.png" className="h-24 w-24 object-contain" style={{ animation: 'logoFloat 3.2s ease-in-out infinite' }} />,
        title: 'Interactive Magic',
        desc: 'Swaying hearts, falling petals, and floating balloons that react elegantly to touch and movement, making every moment feel alive.',
    },
    {
        icon: <img src="/branding/icon_secret.png" className="h-20 w-20 object-contain" style={{ animation: 'logoFloat 2.8s ease-in-out infinite' }} />,
        title: 'A Digital Heirloom',
        desc: 'A private, secure environment created just for them. No distractions, no noise. Just your pure sentiment, beautifully preserved forever.',
    },
];

export default function LandingPage() {
    return (
        <ThemeWrapper noZoom>
            <div
                className="min-h-screen overflow-x-hidden bg-transparent font-sans text-[#2D1E1F] antialiased selection:bg-[#C41E3A] selection:text-white"
            >
                <AmbientPetals />

            <header className="fixed top-0 left-0 z-[100] w-full border-b border-[#C41E3A]/5 bg-white/85 py-5 backdrop-blur-md">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 md:px-8">
                    <Link
                        href="/"
                        className="flex items-center gap-3 font-serif text-3xl font-bold tracking-tighter text-[#C41E3A] transition-transform hover:scale-[1.02]"
                    >
                        <img 
                            src="/branding/logo_hand_drawn_cute.png" 
                            alt="Sincere Logo" 
                            className="h-10 w-10 object-contain"
                        />
                        Sincere.
                    </Link>

                    <nav className="hidden items-center gap-8 md:flex lg:gap-12">
                        <Link
                            href="/create/guide"
                            className="rounded-full bg-[#C41E3A] px-8 py-3 text-xs font-bold uppercase tracking-[1.5px] text-white shadow-lg shadow-[#C41E3A]/15 transition-transform hover:-translate-y-1"
                        >
                            Begin Experience
                        </Link>
                    </nav>

                    <Link
                        href="/create/guide"
                        className="rounded-full bg-[#C41E3A] px-4 py-2 text-[10px] font-bold uppercase tracking-[1.4px] text-white shadow-lg shadow-[#C41E3A]/15 md:hidden"
                    >
                        Create
                    </Link>
                </div>
            </header>

            <main className="relative z-10 font-[family-name:var(--font-quicksand)]">
                <section className="flex min-h-[100dvh] flex-col items-center justify-center pt-24 pb-14 text-center">
                    <div className="mx-auto flex max-w-7xl flex-col items-center px-6 md:px-8">
                        <div
                            className="mb-8"
                        >
                            <img 
                                src="/branding/logo_hand_drawn_cute.png" 
                                alt="Sincere Logo" 
                                className="h-24 w-24 object-contain"
                                style={{ animation: 'logoFloat 3s ease-in-out infinite' }}
                            />
                        </div>

                        <h1 className="mb-8 font-serif text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.95] tracking-tight">
                            Love,
                            <br />
                            <span className="font-[family-name:var(--font-elegant)] font-medium italic tracking-tight text-[#C41E3A]">
                                Beautifully Preserved.
                            </span>
                        </h1>

                        <p className="mb-12 max-w-[550px] text-lg leading-relaxed font-light text-neutral-600 md:text-xl">
                            Sincere transforms your deepest sentiments into a luxury digital
                            heirloom. A permanent keepsake designed for the ones who matter most.
                        </p>

                        <Link
                            href="/create/guide"
                            className="rounded-full bg-[#C41E3A] px-14 py-6 text-xs font-bold uppercase tracking-widest text-white shadow-2xl shadow-[#C41E3A]/25 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:bg-[#b01b34]"
                        >
                            Create Your Story
                        </Link>
                    </div>
                </section>

                <section id="stories" className="py-32">
                    <div className="mx-auto max-w-7xl px-6 md:px-8">
                        <SectionReveal>
                            <h2 className="mb-24 text-center font-serif text-4xl md:text-6xl">
                                Stories from the Heart
                            </h2>
                        </SectionReveal>

                        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                            {REVIEWS.map((review, index) => (
                                <SectionReveal key={review.author} delay={index * 0.15}>
                                    <div className="flex h-full flex-col justify-between rounded-[2.5rem] border border-[#C41E3A]/5 bg-white p-10 shadow-sm transition-transform hover:-translate-y-2 lg:p-12">
                                        <div>
                                            <div className="mb-6 flex gap-1 text-[#FF8E8E] opacity-60">
                                                <Heart size={14} fill="currentColor" />
                                                <Heart size={14} fill="currentColor" />
                                                <Heart size={14} fill="currentColor" />
                                                <Heart size={14} fill="currentColor" />
                                                <Heart size={14} fill="currentColor" />
                                            </div>
                                            <p className="mb-8 font-[family-name:var(--font-elegant)] text-xl leading-relaxed italic text-neutral-800 lg:text-2xl">
                                                &quot;{review.text}&quot;
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFE4E9] text-xs font-bold text-[#C41E3A]">
                                                {review.initials}
                                            </div>
                                            <span className="text-xs font-bold uppercase tracking-widest">
                                                {review.author}
                                            </span>
                                        </div>
                                    </div>
                                </SectionReveal>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="faq" className="py-20 md:py-32">
                    <div className="mx-auto max-w-7xl px-4 md:px-8">
                        <div className="rounded-3xl bg-white px-6 py-20 shadow-sm md:mx-10 md:rounded-[4rem] md:px-12">
                            <SectionReveal>
                                <h2 className="mb-20 px-4 text-center font-serif text-4xl md:text-5xl">
                                    Curious Minds
                                </h2>
                            </SectionReveal>

                            <div className="mx-auto max-w-3xl space-y-6">
                                {FAQ_ITEMS.map((item, index) => (
                                    <SectionReveal key={item.q} delay={index * 0.1}>
                                        <div className="rounded-[2rem] bg-[#FFF9F9] p-8 md:p-10">
                                            <h4 className="mb-4 font-serif text-xl text-[#C41E3A]">
                                                {item.q}
                                            </h4>
                                            <p className="text-sm leading-relaxed text-neutral-500 md:text-base">
                                                {item.a}
                                            </p>
                                        </div>
                                    </SectionReveal>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section id="how" className="py-32">
                    <div className="mx-auto max-w-7xl px-6 md:px-8">
                        <SectionReveal>
                            <h2 className="mb-24 text-center font-serif text-4xl md:text-5xl">
                                Designed for Emotion.
                            </h2>
                        </SectionReveal>

                        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                            {FEATURES.map((feature, index) => (
                                <SectionReveal key={feature.title} delay={index * 0.1}>
                                    <div className="rounded-[2.5rem] bg-white/60 backdrop-blur-md border border-white/40 p-12 text-center transition-all duration-500 hover:-translate-y-3 hover:shadow-xl hover:shadow-[#C41E3A]/5">
                                        <div className="mb-8 flex justify-center text-[#C41E3A]">
                                            {feature.icon}
                                        </div>
                                        <h4 className="mb-5 font-serif text-2xl">{feature.title}</h4>
                                        <p className="text-sm leading-relaxed text-neutral-500">
                                            {feature.desc}
                                        </p>
                                    </div>
                                </SectionReveal>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="mt-24 rounded-t-[4rem] bg-[#FFE4E9] py-40 text-center md:rounded-t-[6rem]">
                    <div className="mx-auto max-w-7xl px-6 md:px-8">
                        <SectionReveal>
                            <h2 className="mb-12 font-serif text-4xl leading-tight tracking-tight md:text-6xl">
                                For the moments that
                                <br className="hidden md:block" />
                                deserve to be permanent.
                            </h2>
                            <Link
                                href="/create/guide"
                                className="rounded-full bg-[#C41E3A] px-14 py-6 text-xs font-bold uppercase tracking-widest text-white shadow-2xl shadow-[#C41E3A]/25 transition-all duration-300 hover:-translate-y-1"
                            >
                                Begin the Journey
                            </Link>
                        </SectionReveal>
                    </div>
                </section>
            </main>

            <footer className="border-t border-neutral-100 bg-white py-20 font-[family-name:var(--font-quicksand)]">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-12 px-6 md:flex-row md:px-8">
                    <div className="flex flex-col items-center gap-4 md:items-start">
                        <div className="font-serif text-3xl font-bold text-[#C41E3A]">
                            Sincere.
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-[3px] text-neutral-400">
                            © 2026 SINCERE LABS • PRESERVING WHAT MATTERS
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-8 text-[10px] font-bold uppercase tracking-[2px] text-neutral-500 md:gap-12">
                        <Link href="/terms" className="transition-colors hover:text-[#C41E3A]">
                            Terms of Service
                        </Link>
                        <Link href="/privacy" className="transition-colors hover:text-[#C41E3A]">
                            Privacy Policy
                        </Link>
                        <Link href="/support" className="transition-colors hover:text-[#C41E3A]">
                            Support
                        </Link>
                    </div>
                </div>
            </footer>

            <style jsx>{`
                @keyframes heartBeat {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.1); }
                }
                @keyframes logoFloat {
                    0%, 100% { transform: translateY(0) scale(1); }
                    50% { transform: translateY(-12px) scale(1.05); }
                }
            `}</style>
            </div>
        </ThemeWrapper>
    );
}
