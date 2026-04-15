'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { COOKIE_CONSENT_EVENT, COOKIE_CONSENT_KEY } from '@/lib/analytics';


export const CookieBanner: React.FC = () => {
    const [showBanner, setShowBanner] = useState(false);

    useEffect(() => {
        const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
        if (consent === 'accepted') return;

        const timer = setTimeout(() => setShowBanner(true), 1000);
        return () => clearTimeout(timer);
    }, []);


    const handleAccept = () => {
        localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted');
        window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
        setShowBanner(false);
    };

    const handleDismiss = () => {
        localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted');
        window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
        setShowBanner(false);
    };


    return (
        <AnimatePresence>
            {showBanner && (
                <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="fixed bottom-4 left-4 z-50 w-[92vw] max-w-sm"
                >
                    <div className="bg-white/90 backdrop-blur-xl border-4 border-white shadow-[0_20px_50px_-12px_rgba(255,116,141,0.2)] rounded-[2rem] p-5 sm:p-6">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                                <h3 className="font-serif text-xl text-[#5A4A42] mb-2">
                                    Cookie Magic
                                </h3>
                                <p className="text-[#8A7A72] text-xs sm:text-sm leading-relaxed mb-3 font-medium">
                                    We use cookies to make your experience more magical and to understand how you use our service.
                                </p>
                                <p className="text-[#A89890] text-[11px] sm:text-xs font-bold">
                                    By clicking "Accept," you consent to our use of cookies. See our{' '}
                                    <a
                                        href="/privacy"
                                        className="text-[#FF748D] underline hover:text-[#FF8E9E]"
                                        onClick={() => setShowBanner(false)}
                                    >
                                        Privacy Policy
                                    </a>
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 mt-5">
                            <button
                                onClick={handleAccept}
                                className="w-full px-6 py-3 bg-gradient-to-b from-[#FF8E9E] to-[#FF748D] text-white text-sm font-bold rounded-xl shadow-[0_4px_12px_rgba(255,116,141,0.2)] hover:shadow-[0_8px_20px_rgba(255,116,141,0.3)] hover:-translate-y-0.5 active:translate-y-0 transition-all"
                            >
                                Accept
                            </button>
                            <button
                                onClick={handleDismiss}
                                className="w-full px-6 py-3 bg-white text-[#8A7A72] text-sm font-bold rounded-xl border-2 border-[#FFE4E1] hover:bg-[#FFF5F7] transition-all"
                            >
                                Dismiss
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
