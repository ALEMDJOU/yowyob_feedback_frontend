'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

// YowBot (framer-motion + icônes) n'est téléchargé que sur les pages où il s'affiche
const YowbotFAB = dynamic(() => import('./YowbotFAB'), { ssr: false });

/** Affiche l'assistant YowBot partout sauf sur l'accueil. */
export default function YowbotLoader() {
    const pathname = usePathname();
    if (pathname === '/') return null;
    return <YowbotFAB />;
}
