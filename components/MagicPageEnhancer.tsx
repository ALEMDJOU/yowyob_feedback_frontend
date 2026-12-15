// components/MagicPageEnhancer.tsx
'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

// Le moteur de particules (~70 Ko de JS) est chargé à part, après l'affichage de la page
const ParticlesBackground = dynamic(() => import('./ParticlesBackground'), { ssr: false });

/**
 * Fond de particules et animation d'entrée globale.
 * Monté une seule fois dans app/layout.tsx : ne pas l'imbriquer dans les pages.
 *
 * Pour un affichage rapide :
 *  - l'animation d'entrée est en CSS pur (pas de JS nécessaire pour afficher la page) ;
 *  - les particules ne sont chargées que lorsque le navigateur est inactif, et jamais
 *    sur petit écran ni si l'utilisateur a demandé de réduire les animations.
 */
export default function MagicPageEnhancer({ children }: { children: React.ReactNode }) {
    // Sur l'accueil, la page s'affiche directement (seul le titre héro s'anime)
    const isHome = usePathname() === '/';
    const [showParticles, setShowParticles] = useState(false);

    useEffect(() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const smallScreen = window.matchMedia('(max-width: 767px)').matches;
        if (reduceMotion || smallScreen) return;

        const start = () => setShowParticles(true);
        if ('requestIdleCallback' in window) {
            const id = window.requestIdleCallback(start, { timeout: 3000 });
            return () => window.cancelIdleCallback(id);
        }
        const timer = setTimeout(start, 1500);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="relative min-h-screen overflow-x-hidden">
            {showParticles && <ParticlesBackground />}
            <div className={isHome ? undefined : 'animate-page-in'}>
                {children}
            </div>
        </div>
    );
}
