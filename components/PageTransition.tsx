"use client";
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

interface PageTransitionProps {
    children: React.ReactNode;
}

export default function PageTransition({ children }: PageTransitionProps) {
    const pathname = usePathname();

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={pathname}
                initial={{ opacity: 0, x: 100, filter: 'blur(10px)', scale: 0.95 }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)', scale: 1 }}
                exit={{ opacity: 0, x: -100, filter: 'blur(10px)', scale: 0.95 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="relative min-h-screen w-full"
            >
                {/* Voile dégradé pendant la transition */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0.1, 0] }}
                    transition={{ duration: 0.6 }}
                    className="pointer-events-none absolute inset-0 z-[1] bg-linear-135 from-brand/10 to-brand-light/10"
                />
                <div className="relative z-[2]">
                    {children}
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
