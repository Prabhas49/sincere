'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';

interface FloatingElement {
    id: number;
    type: 'heart' | 'sparkle';
    x: number;
    size: number;
    duration: number;
    delay: number;
    opacity: number;
    color: string;
}

const colors = [
    "text-[#FF8E9E]", // Strawberry
    "text-[#FFB6C1]", // Light Pink
    "text-[#FFD1DC]", // Pastel Pink
    "text-[#FFE4E1]", // Misty Rose
    "text-[#FFF0F5]", // Lavender Blush
];

export function FloatingHearts() {
    const [elements, setElements] = useState<FloatingElement[]>([]);

    useEffect(() => {
        const newElements = Array.from({ length: 18 }).map((_, i) => ({
            id: i,
            type: (Math.random() > 0.7 ? 'sparkle' : 'heart') as 'heart' | 'sparkle',
            x: Math.random() * 100,
            size: Math.random() * 24 + 16,
            duration: Math.random() * 12 + 15,
            delay: Math.random() * 8,
            opacity: Math.random() * 0.5 + 0.2,
            color: colors[Math.floor(Math.random() * colors.length)],
        }));
        setElements(newElements);
    }, []);

    return (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
            {elements.map((el) => (
                <motion.div
                    key={el.id}
                    initial={{
                        y: "110vh",
                        x: `${el.x}vw`,
                        opacity: 0,
                        scale: 0.5,
                        rotate: -20,
                    }}
                    animate={{
                        y: "-10vh",
                        x: `${el.x + (Math.random() * 20 - 10)}vw`,
                        opacity: [0, el.opacity, el.opacity, 0],
                        scale: [0.5, 1.2, 1, 0.8],
                        rotate: el.type === 'sparkle' ? [0, 180, 360] : [-20, 20, -10],
                    }}
                    transition={{
                        duration: el.duration,
                        delay: el.delay,
                        repeat: Infinity,
                        ease: "easeInOut",
                    }}
                    className={`absolute ${el.color}`}
                    style={{
                        width: el.size,
                        height: el.size,
                    }}
                >
                    {el.type === 'heart' ? (
                        <Heart fill="currentColor" size={el.size} strokeWidth={1.5} />
                    ) : (
                        <Sparkles fill="currentColor" size={el.size} strokeWidth={1.5} />
                    )}
                </motion.div>
            ))}
        </div>
    );
}
