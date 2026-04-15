'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';

export function Logo({ className = "", size = 32 }: { className?: string, size?: number }) {
    return (
        <div className={`flex items-center gap-3 select-none ${className}`}>
            <motion.div
                whileHover={{ scale: 1.08, rotate: -5 }}
                whileTap={{ scale: 0.92 }}
                className="relative flex items-center justify-center p-2 rounded-2xl glass shadow-md"
                style={{ width: size * 1.6, height: size * 1.6 }}
            >
                <div className="absolute inset-0 bg-gradient-to-br from-[#FF8E9E] to-[#FF748D] rounded-xl opacity-10 blur-sm"></div>
                <motion.div
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                    <Heart
                        size={size * 0.9}
                        className="text-[#FF748D] fill-[#FF748D] relative z-10 drop-shadow-[0_2px_4px_rgba(255,116,141,0.3)]"
                    />
                </motion.div>
            </motion.div>
            <span className="font-handwriting text-[#5A4A42] tracking-wide mt-1 font-bold" style={{ fontSize: size * 1.3 }}>
                Sincere
            </span>
        </div>
    );
}
