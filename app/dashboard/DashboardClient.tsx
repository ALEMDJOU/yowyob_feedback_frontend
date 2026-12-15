"use client";

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import FeedSidebar from '@/components/FeedSidebar';
import PageTransition from '@/components/PageTransition';
import { cn } from '@/lib/ui';
import { jwtService } from '@/lib/services/jwt.service';

/**
 * Structure du tableau de bord :
 *  - bureau (≥ 768 px) : barre latérale fixe, repliable en mode « mini » (80 px) ;
 *  - mobile : barre latérale en tiroir, cachée par défaut, ouverte via le bouton ☰.
 */
export default function DashboardClient({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    // Garde d'authentification : le jeton est dans localStorage, donc vérifiable seulement côté client
    const [authChecked, setAuthChecked] = useState(false);

    useEffect(() => {
        if (!jwtService.hasToken()) {
            router.replace(`/auth/login?next=${encodeURIComponent(pathname || '/dashboard/feed')}`);
            return;
        }
        setAuthChecked(true);
    }, [pathname, router]);
    const [isCollapsed, setIsCollapsed] = useState(false); // mode mini (bureau)
    const [mobileOpen, setMobileOpen] = useState(false);   // tiroir ouvert (mobile)

    // Referme le tiroir mobile à chaque changement de page
    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    const toggleSidebar = () => {
        if (window.matchMedia('(max-width: 767px)').matches) {
            setMobileOpen((open) => !open);
        } else {
            setIsCollapsed((collapsed) => !collapsed);
        }
    };

    if (!authChecked) {
        return <div className="flex min-h-screen items-center justify-center bg-main">Chargement...</div>;
    }

    return (
        <div className="flex min-h-screen bg-main">
            <FeedSidebar isCollapsed={isCollapsed} mobileOpen={mobileOpen} toggleSidebar={toggleSidebar} />

            {/* Voile sombre derrière le tiroir mobile */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-[999] bg-black/50 backdrop-blur-[2px] md:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                />
            )}

            <main
                className={cn(
                    'min-w-0 grow bg-main p-[30px] transition-[margin] duration-300 ease-[ease] max-md:w-full max-md:p-4',
                    isCollapsed ? 'md:ml-20' : 'md:ml-[260px]',
                )}
            >
                {/* En-tête mobile avec le bouton d'ouverture du menu */}
                <div className="sticky top-0 z-[90] -mx-4 -mt-4 mb-5 flex items-center bg-night px-5 py-[15px] text-white md:hidden">
                    <button
                        className="mr-[15px] block cursor-pointer border-none bg-transparent text-[1.6rem] text-white"
                        onClick={toggleSidebar}
                        aria-label="Menu"
                        aria-expanded={mobileOpen}
                    >
                        <i className="fas fa-bars"></i>
                    </button>
                    <span className="ml-2.5 text-[1.2rem] font-bold">Yowyob</span>
                </div>

                <PageTransition>
                    {children}
                </PageTransition>
            </main>
        </div>
    );
}
