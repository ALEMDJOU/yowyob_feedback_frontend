'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from '../../components/I18nProvider';
import { landingfeedService } from '../../lib/services/landingfeed.service';
import LandingFeedbackCard from '../../components/LandingFeedbackCard';
import { FeedbackData } from '../../components/FeedbackCard';
import { toFeedbackList } from '../../lib/feedback-display';
import { ArrowLeft, MessageSquareOff, TriangleAlert } from 'lucide-react';


const FeedbacksPage = () => {
    const { t } = useTranslation();
    const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        const fetchFeedbacks = async () => {
            try {
                const data = await landingfeedService.getAllFeedbacks();

                setFeedbacks(toFeedbackList(data));
            } catch (err) {
                console.error("Failed to fetch feedbacks:", err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        fetchFeedbacks();
    }, []);

    return (
        <div className="min-h-screen bg-linear-135 from-[#f8f9fa] to-[#e9ecef] pb-20">
            <header className="relative mb-[50px] overflow-hidden bg-linear-160 from-accent to-brand-light pb-[60px] pt-20 text-center text-white shadow-[0_10px_30px_rgba(0,0,0,0.15)] max-sm:pb-10 max-sm:pt-[60px]">
                <div className="relative z-[2] mx-auto max-w-[1200px] px-5">
                    <Link href="/" className="mb-[25px] inline-flex items-center gap-2 rounded-[30px] border border-solid border-white/20 bg-white/10 px-4 py-2 text-[0.95rem] font-semibold text-white/85 no-underline transition-all duration-300 hover:-translate-x-[5px] hover:bg-white/20 hover:text-white">
                        <ArrowLeft className="size-4" aria-hidden />
                        {t('feedbacksPage.backToHome')}
                    </Link>
                    <h1 className="mb-5 text-[clamp(2rem,5vw,3.5rem)] font-extrabold tracking-[-1px]">{t('feedbacksPage.title')}</h1>
                    <p className="mx-auto max-w-[600px] text-[1.2rem] leading-[1.6] opacity-90">{t('feedbacksPage.subtitle')}</p>
                </div>
            </header>

            <main className="mx-auto max-w-[1200px] px-5">
                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-5 py-[100px] font-semibold text-accent">
                        <div className="size-[50px] animate-spin rounded-full border-[5px] border-solid border-brand/10 border-t-accent"></div>
                        <p>{t('feedbacksPage.loading')}</p>
                    </div>
                ) : error ? (
                    <div className="mx-auto max-w-[500px] rounded-3xl bg-white px-5 py-20 text-center shadow-[0_10px_25px_rgba(0,0,0,0.05)] [&_h3]:mb-[15px] [&_h3]:text-2xl [&_h3]:font-bold [&_h3]:text-[#343a40] [&_i]:mb-[25px] [&_i]:block [&_i]:text-[4rem] [&_i]:text-[#dee2e6]">
                        <TriangleAlert className="mx-auto mb-[25px] block size-16 text-[#dee2e6]" aria-hidden />
                        <h3>{t('feedbacksPage.error')}</h3>
                    </div>
                ) : feedbacks.length === 0 ? (
                    <div className="mx-auto max-w-[500px] rounded-3xl bg-white px-5 py-20 text-center shadow-[0_10px_25px_rgba(0,0,0,0.05)] [&_h3]:mb-[15px] [&_h3]:text-2xl [&_h3]:font-bold [&_h3]:text-[#343a40] [&_i]:mb-[25px] [&_i]:block [&_i]:text-[4rem] [&_i]:text-[#dee2e6]">
                        <MessageSquareOff className="mx-auto mb-[25px] block size-16 text-[#dee2e6]" aria-hidden />
                        <h3>{t('feedbacksPage.noFeedbacks')}</h3>
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-[30px] max-lg:grid-cols-2 max-lg:gap-6 max-sm:grid-cols-1">
                        {feedbacks.map((fb, index) => (
                            <div key={fb.id} className="mb-[30px] break-inside-avoid">
                                <LandingFeedbackCard data={fb} />

                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default FeedbacksPage;
