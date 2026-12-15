'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from './I18nProvider';
import { landingfeedService } from '../lib/services/landingfeed.service';
import LandingFeedbackCard from './LandingFeedbackCard';
import { FeedbackData } from './FeedbackCard';
import { toFeedbackList } from '../lib/feedback-display';

// Split an array into chunks of n
function chunk<T>(arr: T[], n: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < arr.length; i += n) result.push(arr.slice(i, i + n));
    return result;
}

const INTERVAL_MS = 4500;

const LandingFeed = () => {
    const { t } = useTranslation();
    const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
    const [loading, setLoading] = useState(true);
    const [current, setCurrent] = useState(0);   // current group index
    const [visible, setVisible] = useState(true); // animation toggle

    useEffect(() => {
        const fetchFeedbacks = async () => {
            try {
                const data = await landingfeedService.getAllFeedbacks();

                setFeedbacks(toFeedbackList(data));
            } catch (error) {
                console.error('Failed to fetch landing feedbacks:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchFeedbacks();
    }, []);

    // Auto-advance groups
    const groups = chunk(feedbacks, 3);
    const totalGroups = groups.length;

    const advance = useCallback(() => {
        // Fade-out → swap → fade-in
        setVisible(false);
        setTimeout(() => {
            setCurrent(prev => (prev + 1) % totalGroups);
            setVisible(true);
        }, 500);
    }, [totalGroups]);

    useEffect(() => {
        if (totalGroups <= 1) return;
        const timer = setInterval(advance, INTERVAL_MS);
        return () => clearInterval(timer);
    }, [advance, totalGroups]);

    if (loading) {
        return (
            <section className="bg-[#080614] py-20 text-center">
                <div className="inline-block size-11 animate-[spin_0.9s_linear_infinite] rounded-full border-4 border-solid border-brand-light/15 border-t-brand-light" />
            </section>
        );
    }

    if (feedbacks.length === 0) return null;

    const currentGroup = groups[current] || [];

    const goTo = (i: number) => {
        setVisible(false);
        setTimeout(() => { setCurrent(i); setVisible(true); }, 500);
    };

    return (
        <section id="landing-feed" className="relative overflow-hidden bg-linear-to-b from-[#080614] to-[#0d0924] py-[90px] max-md:py-[60px]">
            {/* Halos d'ambiance */}
            <div className="pointer-events-none absolute left-[5%] top-[10%] size-[400px] rounded-full bg-radial from-brand/12 to-transparent to-70% max-md:size-[250px]" />
            <div className="pointer-events-none absolute bottom-[10%] right-[5%] size-[350px] rounded-full bg-radial from-brand-light/10 to-transparent to-70% max-md:size-[220px]" />

            <div className="relative z-[1] mx-auto max-w-[1200px] px-5">
                {/* ─── En-tête ─── */}
                <div className="mb-[55px] text-center max-md:mb-10">
                    <span className="mb-5 inline-block rounded-[30px] border border-solid border-brand-light/35 bg-brand-light/15 px-[18px] py-1.5 text-[0.8rem] font-bold uppercase tracking-[1.5px] text-[#c084fc]">
                        {t('landing.communityBadge')}
                    </span>
                    <h2 className="mb-3.5 text-[clamp(1.8rem,4vw,2.8rem)] font-extrabold tracking-[-0.5px] text-white">
                        {t('landing.latestFeedbacks')}
                    </h2>
                    <p className="mx-auto max-w-[580px] text-[1.05rem] leading-[1.7] text-[rgba(200,180,230,0.65)]">
                        {t('landing.latestFeedbacksDesc')}
                    </p>
                </div>

                {/* ─── Groupe de cartes (fondu + glissement) ─── */}
                <div className={`transition-[opacity,transform] duration-500 ease-[ease] ${visible ? 'translate-y-0 opacity-100' : 'translate-y-[18px] opacity-0'}`}>
                    <div className="grid grid-cols-3 gap-6 max-[900px]:grid-cols-2 max-[560px]:grid-cols-1">
                        {currentGroup.map((fb, idx) => (
                            <LandingFeedbackCard key={fb.id + '-' + idx} data={fb} />
                        ))}
                    </div>
                </div>

                {/* ─── Indicateurs ─── */}
                {totalGroups > 1 && (
                    <div className="mt-11 flex justify-center gap-2.5">
                        {groups.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => goTo(i)}
                                aria-label={`Groupe ${i + 1}`}
                                className={`h-2.5 cursor-pointer rounded-[5px] border-none p-0 transition-all duration-400 ease-[ease] ${i === current ? 'w-7 bg-brand-light' : 'w-2.5 bg-brand-light/30'}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};

export default LandingFeed;
