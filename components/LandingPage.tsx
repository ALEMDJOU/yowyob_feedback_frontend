// components/LandingPage.tsx
'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useTranslation } from './I18nProvider';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { btnLarge, btnPrimary, cn } from '@/lib/ui';
import { HERO_IMAGE } from '@/lib/hero';
import { List, Play, X } from 'lucide-react';

// Fil des derniers feedbacks : code et appel API chargés seulement à l'approche du défilement
const LandingFeed = dynamic(() => import('./landingFeed'), { ssr: false });

/** Rend ses enfants quand la zone arrive à moins de 400 px de l'écran. */
function LoadWhenNear({ children, placeholderClass }: { children: React.ReactNode; placeholderClass: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const [near, setNear] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el || near) return;
        const obs = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { setNear(true); obs.disconnect(); }
        }, { rootMargin: '400px 0px' });
        obs.observe(el);
        return () => obs.disconnect();
    }, [near]);
    return near ? <>{children}</> : <div ref={ref} className={placeholderClass} aria-hidden />;
}

const DEMO_VIDEO_URL = 'https://rwjlcxbvpoozggzkjfmi.supabase.co/storage/v1/object/public/videos/yowvideo.mp4';

// Configuration pour l'animation au défilement
const CONFIG = {
    scrollThreshold: 0.15,
    animationDelay: 150
};

/* Apparition au défilement : l'élément porte data-reveal, puis reçoit data-visible
   quand il entre à l'écran (voir useScrollAnimation). */
const reveal3d =
    'opacity-0 [transform:perspective(1000px)_translateZ(-500px)_rotateY(-45deg)] transition-all duration-1000 ease-[cubic-bezier(0.34,1.56,0.64,1)] ' +
    'data-visible:opacity-100 data-visible:[transform:perspective(1000px)_translateZ(0)_rotateY(0deg)]';
const revealUp =
    'translate-y-[30px] opacity-0 transition-[opacity,transform] duration-800 ease-[ease] data-visible:translate-y-0 data-visible:opacity-100';

const sectionClass = 'py-20 max-md:py-[60px] max-[480px]:py-10';
const containerClass = 'mx-auto max-w-[1200px] px-5';
const sectionTitleClass = cn(
    'mb-[60px] text-center text-[2.5em] font-bold max-md:mb-10 max-md:text-[2em] max-[480px]:mb-[30px] max-[480px]:text-[1.6em]',
    revealUp,
);
const gridClass = 'grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-10 max-[992px]:mx-auto max-[992px]:max-w-[500px] max-[992px]:grid-cols-1 max-md:gap-5';

// Hook : ajoute data-visible aux éléments [data-reveal] quand ils deviennent visibles
const useScrollAnimation = () => {
    useEffect(() => {
        const elements = document.querySelectorAll('[data-reveal]');

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const delay = entry.target.getAttribute('data-delay') || '0';
                    setTimeout(() => {
                        entry.target.setAttribute('data-visible', '');
                        obs.unobserve(entry.target);
                    }, parseInt(delay) + CONFIG.animationDelay);
                }
            });
        }, {
            rootMargin: '0px',
            threshold: CONFIG.scrollThreshold
        });

        elements.forEach(el => observer.observe(el));
        return () => observer.disconnect();
    }, []);
};

const FEATURES = [
    { img: '/images/porwel.jpg', alt: 'Feedbacks Authentiques', title: 'features.f1title', desc: 'features.f1desc', delay: '0' },
    { img: '/images/lesour.jpg', alt: 'Diversité des Expériences', title: 'features.f2title', desc: 'features.f2desc', delay: '100' },
    { img: '/images/porw.jpg', alt: 'Communauté Engagée', title: 'features.f3title', desc: 'features.f3desc', delay: '200' },
];

const STEPS = [
    { n: 1, title: 'how.step1title', desc: 'how.step1desc', delay: '0' },
    { n: 2, title: 'how.step2title', desc: 'how.step2desc', delay: '100' },
    { n: 3, title: 'how.step3title', desc: 'how.step3desc', delay: '200' },
];

const TESTIMONIALS = [
    { text: 'testimonials.quote1', name: 'testimonials.name1', role: 'testimonials.role1', initials: 'SD', delay: '0' },
    { text: 'testimonials.quote2', name: 'testimonials.name2', role: 'testimonials.role2', initials: 'ML', delay: '100' },
];

// Bouton translucide « Voir la démo » / « Voir les feedbacks »
const glassBtn =
    'inline-flex cursor-pointer items-center gap-3 rounded-[50px] border-2 border-solid border-white/40 bg-white/10 px-8 py-3.5 font-sans text-[1.05em] font-semibold tracking-[0.5px] text-snow backdrop-blur-[10px] ' +
    'transition-all duration-350 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-0.5 hover:border-white/70 hover:bg-white/20 hover:shadow-[0_0_25px_rgba(142,36,170,0.4),0_0_60px_rgba(106,27,154,0.15)] ' +
    'max-sm:px-[22px] max-sm:py-3 max-sm:text-[0.95em]';
const glassIcon =
    'inline-flex size-[38px] animate-demo-pulse items-center justify-center rounded-full bg-linear-135 from-brand to-brand-light text-[0.85em] text-white max-sm:size-8 max-sm:text-[0.75em]';

const LandingPage = () => {
    useScrollAnimation();
    const { t } = useTranslation();

    // En arrivant sur le site, on tombe directement sur la section d'accueil
    // (le navigateur ne restaure pas une ancienne position de défilement)
    useEffect(() => {
        if (window.location.hash) return; // lien direct vers une section (#features...) : on le respecte
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, []);
    const [showDemoModal, setShowDemoModal] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    const closeDemoModal = useCallback(() => {
        setShowDemoModal(false);
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
        }
    }, []);

    // Fermer le modal avec la touche Échap
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeDemoModal();
        };
        if (showDemoModal) {
            document.addEventListener('keydown', handleEsc);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleEsc);
            document.body.style.overflow = '';
        };
    }, [showDemoModal, closeDemoModal]);

    return (
        <>
            {/* HERO SECTION */}
            <section className="hero-placeholder relative isolate overflow-hidden py-[100px] text-center text-snow [perspective:1500px] max-md:py-20 max-[480px]:py-[60px]">
                {/* Image de fond pré-optimisée (AVIF, sinon WebP), à la taille de l'écran */}
                <picture>
                    <source type="image/avif" srcSet={HERO_IMAGE.avifSrcSet} sizes={HERO_IMAGE.sizes} />
                    <source type="image/webp" srcSet={HERO_IMAGE.webpSrcSet} sizes={HERO_IMAGE.sizes} />
                    <img
                        src={HERO_IMAGE.fallback}
                        alt=""
                        fetchPriority="high"
                        decoding="async"
                        className="absolute inset-0 -z-20 size-full object-cover"
                    />
                </picture>
                <div className="absolute inset-0 -z-10 bg-linear-to-b from-[rgba(12,11,11,0.55)] to-[rgba(52,73,94,0.35)]" />

                <div className={cn(containerClass, 'relative z-[1] flex flex-col items-center gap-10 [transform-style:preserve-3d]')}>
                    <div className="w-full max-w-[800px] text-center">
                        <h1 className="text-reveal mb-5 text-[3.5em] leading-[1.2] text-snow max-[992px]:text-[2.8em] max-md:text-[2.2em] max-[480px]:text-[1.8em]">
                            {t('landing.welcomeTitle')}
                        </h1>

                        <h3 className="mb-[30px] animate-fade-in-up text-[1.3em] font-bold text-silver opacity-0 [animation-delay:0.45s] max-md:text-[1.1em] max-[480px]:text-base">
                            {t('landing.subtitle')}
                        </h3>

                        <p className="mb-[30px] mt-5 animate-fade-in-up text-[0.9em] text-mist opacity-0 [animation-delay:0.65s]">
                            {t('landing.cta')}
                        </p>

                        <div className="mt-2.5 flex animate-fade-in-up flex-wrap justify-center gap-4 opacity-0 [animation-delay:0.85s]">
                            <Link href="/auth/signup" className={cn(btnPrimary, btnLarge, 'rounded-[50px]! tracking-[0.5px]')}>
                                {t('landing.joinButton')}
                            </Link>
                            <button onClick={() => setShowDemoModal(true)} className={glassBtn} id="btn-watch-demo">
                                <span className={glassIcon}><Play className="size-[1em] fill-current" aria-hidden /></span>
                                {t('landing.watchDemo')}
                            </button>
                            <Link href="/feedbacks" className={cn(glassBtn, 'border border-white/20 text-white')} id="btn-view-feedbacks">
                                <span className={glassIcon}><List className="size-[1.1em]" aria-hidden /></span>
                                {t('landing.viewFeedbacks')}
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* FEATURES SECTION : "Pourquoi choisir Yowyob Feedback ?" */}
            <section id="features" className={cn(sectionClass, 'bg-cloud')}>
                <div className={containerClass}>
                    <h2 className={sectionTitleClass} data-reveal data-delay="0">{t('features.title')}</h2>
                    <div className={gridClass}>
                        {FEATURES.map((f) => (
                            <div
                                key={f.img}
                                data-reveal
                                data-delay={f.delay}
                                className={cn(
                                    reveal3d,
                                    'group overflow-hidden rounded-[10px] bg-white p-[30px] text-center shadow-[0_5px_20px_rgba(0,0,0,0.08)] [transform-style:preserve-3d] max-md:p-5',
                                    'hover:shadow-[0_25px_60px_rgba(106,27,154,0.4)] data-visible:hover:[transform:translateZ(30px)_scale(1.05)_rotateX(5deg)]',
                                )}
                            >
                                <div className="relative h-[200px] w-full">
                                    <Image src={f.img} alt={f.alt} fill sizes="(max-width: 992px) 500px, 380px" className="object-cover" />
                                </div>
                                <h3 className="mb-[15px] text-[1.5em] font-bold text-brand transition-colors duration-300 group-hover:text-brand-light">{t(f.title)}</h3>
                                <p className="text-steel">{t(f.desc)}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* FEEDBACKS SECTION */}
            <LoadWhenNear placeholderClass="min-h-[300px] bg-[#080614]">
                <LandingFeed />
            </LoadWhenNear>

            {/* HOW IT WORKS SECTION : "Comment ça marche ?" */}
            <section id="how-it-works" className={cn(sectionClass, 'bg-mist text-ink')}>
                <div className={containerClass}>
                    <h2 className={sectionTitleClass} data-reveal data-delay="50">{t('how.title')}</h2>
                    <div className={cn(gridClass, 'text-center')}>
                        {STEPS.map((s) => (
                            <div
                                key={s.n}
                                data-reveal
                                data-delay={s.delay}
                                className={cn(
                                    reveal3d,
                                    'glow-on-hover group rounded-[10px] bg-white px-[30px] py-10 shadow-[0_5px_20px_rgba(0,0,0,0.05)] [transform-style:preserve-3d] max-md:p-5',
                                    'hover:shadow-[0_30px_70px_rgba(106,27,154,0.35)] data-visible:hover:[transform:translateZ(40px)_scale(1.08)]',
                                )}
                            >
                                <span className="mb-[25px] inline-block size-[60px] rounded-full bg-brand text-[1.8em] font-bold leading-[60px] text-snow transition-all duration-400 group-hover:rotate-360 group-hover:scale-110 group-hover:bg-linear-135 group-hover:from-brand group-hover:to-brand-light max-md:size-[50px] max-md:text-[1.5em] max-md:leading-[50px]">
                                    {s.n}
                                </span>
                                <h3 className="mb-[15px] text-[1.6em] font-bold text-ink">{t(s.title)}</h3>
                                <p className="text-steel">{t(s.desc)}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* TESTIMONIALS SECTION : "Ce que nos utilisateurs en disent" */}
            <section id="testimonials" className={cn(sectionClass, 'bg-night text-snow')}>
                <div className={containerClass}>
                    <h2 className={cn(sectionTitleClass, 'text-snow')} data-reveal data-delay="100">{t('testimonials.title')}</h2>
                    <div className="mx-auto grid max-w-[960px] grid-cols-2 gap-6 max-md:grid-cols-1">
                        {TESTIMONIALS.map((item) => (
                            <figure
                                key={item.name}
                                data-reveal
                                data-delay={item.delay}
                                className={cn(
                                    reveal3d,
                                    'relative m-0 flex flex-col rounded-2xl border border-solid border-white/10 bg-white/[0.04] p-8 text-left backdrop-blur-sm max-md:p-6',
                                    'transition-[border-color,background-color] duration-300 hover:border-brand-light/60 hover:bg-white/[0.06]',
                                )}
                            >
                                {/* Guillemet décoratif, dans la carte */}
                                <svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true" className="mb-5 text-brand-light">
                                    <path fill="currentColor" d="M0 28V16.8C0 7.9 4.6 2.3 13.7 0l1.8 3.9C10.6 5.6 8.1 8.6 7.9 12.9H14V28H0Zm21 0V16.8C21 7.9 25.6 2.3 34.7 0l1.8 3.9c-4.9 1.7-7.4 4.7-7.6 9H35V28H21Z" />
                                </svg>
                                <blockquote className="m-0 flex-1 text-[1.08rem] leading-relaxed text-snow/90">
                                    {t(item.text)}
                                </blockquote>
                                <figcaption className="mt-7 flex items-center gap-3.5 border-t border-solid border-white/10 pt-5">
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-linear-135 from-brand to-brand-light text-[0.9rem] font-bold text-white" aria-hidden="true">
                                        {item.initials}
                                    </span>
                                    <span className="leading-tight">
                                        <span className="block font-bold text-white">{t(item.name)}</span>
                                        <span className="block text-[0.88rem] text-white/55">{t(item.role)}</span>
                                    </span>
                                    <span className="ml-auto text-[0.95rem] tracking-[2px] text-amber-400" aria-label="5/5">★★★★★</span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA SECTION */}
            <section id="cta" className="bg-linear-90 from-brand to-brand-light py-20 text-center text-snow">
                <div className={containerClass}>
                    <h2 className="mb-5 animate-pulse-soft text-[2.8em] font-bold text-snow max-md:text-[2em]">{t('landing.cta')}</h2>
                    <p className="mb-10 text-[1.3em] max-md:text-[1.1em]">{t('landing.cta')}</p>
                </div>
            </section>

            {/* VIDEO DEMO MODAL — la vidéo n'est téléchargée qu'au clic */}
            {showDemoModal && (
                <div
                    className="fixed inset-0 z-[9999] flex animate-fade-in items-center justify-center bg-black/85 p-6 backdrop-blur-sm max-sm:p-3"
                    onClick={closeDemoModal}
                >
                    <div
                        className="relative w-full max-w-[900px] animate-scale-in overflow-hidden rounded-2xl shadow-[0_25px_80px_rgba(106,27,154,0.3),0_0_0_1px_rgba(255,255,255,0.08)] max-sm:rounded-[10px]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="absolute right-3 top-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full border-none bg-black/60 text-[1.1rem] text-white backdrop-blur-xs transition-all duration-200 hover:scale-110 hover:bg-brand/80"
                            onClick={closeDemoModal}
                            aria-label="Fermer"
                        >
                            <X className="size-5" aria-hidden />
                        </button>
                        <video
                            ref={videoRef}
                            src={DEMO_VIDEO_URL}
                            controls
                            autoPlay
                            playsInline
                            preload="none"
                            className="block h-auto max-h-[80vh] w-full rounded-2xl bg-black max-sm:rounded-[10px]"
                        />
                    </div>
                </div>
            )}
        </>
    );
};

export default LandingPage;
