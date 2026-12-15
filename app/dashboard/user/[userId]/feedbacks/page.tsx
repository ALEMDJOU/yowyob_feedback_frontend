'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useTranslation } from '@/components/I18nProvider';
import { feedbackService, FeedbackResponseDTO } from '@/lib/services/feedback.service';
import { userService } from '@/lib/services/user.service';
import { UserResponseDTO } from '@/lib/types/api';
import LandingFeedbackCard from '@/components/LandingFeedbackCard';
import { FeedbackData } from '@/components/FeedbackCard';
import { toFeedbackList } from '@/lib/feedback-display';
import { viewerContextService } from '@/lib/services/viewer-context.service';

import SmartImage, { DEFAULT_AVATAR } from '@/components/SmartImage';

export default function UserFeedbacksPage() {
    const { userId } = useParams<{ userId: string }>();
    const { t } = useTranslation();

    const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
    const [user, setUser] = useState<UserResponseDTO | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!userId) return;

        const load = async () => {
            setLoading(true);
            setError(false);
            try {
                // Load user info AND their project feedbacks in parallel
                const [allUsers, rawFeedbacks] = await Promise.all([
                    userService.getAllUsers().catch(() => [] as UserResponseDTO[]),
                    feedbackService.getFeedbacksByUserProjects(userId),
                ]);

                // Find the target user
                const found = allUsers.find((u: UserResponseDTO) => u.user_id === userId) || null;
                setUser(found);

                const viewer = await viewerContextService.get();
                setFeedbacks(toFeedbackList(rawFeedbacks, viewer));
            } catch (err) {
                console.error('Failed to load user feedbacks:', err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        load();
    }, [userId]);

    const isOrg = user?.user_type === 'ORGANIZATION' || (!user?.user_firstname && user?.user_lastname);
    const displayName = user
        ? (isOrg ? user.user_lastname : `${user.user_firstname ?? ''} ${user.user_lastname ?? ''}`.trim())
        : '...';
    const role = isOrg
        ? (user?.domain || t('userFeedbacksPage.organization'))
        : (user?.occupation || user?.domain || t('userFeedbacksPage.member'));

    return (
        <div className="min-h-screen bg-linear-135 from-[#f8f9fa] to-[#f0eafb] pb-20">
            {/* ─── HEADER ─── */}
            <header className="relative overflow-hidden bg-linear-160 from-accent to-brand-light pb-20 pt-[60px] text-center text-white before:pointer-events-none before:absolute before:-left-1/2 before:-top-1/2 before:size-[200%] before:bg-radial before:from-white/6 before:to-transparent before:to-60% before:content-[''] max-sm:pb-[70px] max-sm:pt-[50px]">
                <div className="relative z-[2] mx-auto max-w-[760px] px-5">
                    <Link href="/dashboard/feed" className="mb-[30px] inline-flex items-center gap-2 rounded-[30px] border border-solid border-white/30 bg-white/10 px-4 py-2 text-[0.9rem] font-semibold text-white/85 no-underline backdrop-blur-sm transition-all duration-300 hover:-translate-x-1 hover:bg-white/20 hover:text-white">
                        <i className="fas fa-arrow-left" />
                        {t('userFeedbacksPage.backToFeed')}
                    </Link>

                    <div className="relative mx-auto mb-6 size-[110px]">
                        <SmartImage
                            src={user?.user_logo}
                            alt={displayName}
                            width={110}
                            height={110}
                            priority
                            className="size-full rounded-full border-4 border-solid border-white/50 object-cover shadow-[0_12px_30px_rgba(0,0,0,0.25)]"
                        />
                        <div className="absolute -inset-2 animate-halo-pulse rounded-full border-2 border-solid border-white/30" />
                    </div>

                    <h1 className="mb-1.5 text-[2rem] font-extrabold tracking-[-0.5px] max-sm:text-2xl">{displayName}</h1>
                    <p className="mb-5 text-base opacity-80">{role}</p>

                    <span className="inline-flex items-center gap-1.5 rounded-[20px] border border-solid border-white/25 bg-white/15 px-4 py-1.5 text-[0.85rem] font-bold text-white backdrop-blur-[10px]">
                        <i className="fas fa-comments" />
                        {feedbacks.length} feedback{feedbacks.length !== 1 ? 's' : ''}
                    </span>
                </div>
            </header>

            {/* ─── CONTENT ─── */}
            <main className="relative z-10 mx-auto -mt-10 max-w-[1100px] px-5 max-sm:px-3">
                <h2 className="mb-[30px] flex items-center gap-3 text-[1.6rem] font-extrabold text-[#111827] before:block before:h-7 before:w-[5px] before:shrink-0 before:rounded-[3px] before:bg-linear-to-b before:from-accent before:to-brand-light before:content-[''] max-sm:text-[1.3rem]">{t('userFeedbacksPage.sectionTitle')}</h2>

                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-4 py-20 font-medium text-[#6B7280]">
                        <div className="size-12 animate-[spin_0.9s_linear_infinite] rounded-full border-4 border-solid border-accent/12 border-t-accent" />
                        <span>{t('userFeedbacksPage.loading')}</span>
                    </div>
                ) : error ? (
                    <div className="mt-5 rounded-[20px] bg-white px-5 py-[60px] text-center text-[#6B7280] shadow-[0_8px_24px_rgba(0,0,0,0.05)] [&_h3]:mb-2 [&_h3]:text-[1.3rem] [&_h3]:font-bold [&_h3]:text-gray-700 [&_i]:mb-4 [&_i]:block [&_i]:text-[3.5rem] [&_i]:text-[#D1C4E9] [&_p]:text-[0.95rem] [&_p]:leading-[1.6]">
                        <i className="fas fa-exclamation-circle" />
                        <h3>{t('userFeedbacksPage.error')}</h3>
                    </div>
                ) : feedbacks.length === 0 ? (
                    <div className="mt-5 rounded-[20px] bg-white px-5 py-[60px] text-center text-[#6B7280] shadow-[0_8px_24px_rgba(0,0,0,0.05)] [&_h3]:mb-2 [&_h3]:text-[1.3rem] [&_h3]:font-bold [&_h3]:text-gray-700 [&_i]:mb-4 [&_i]:block [&_i]:text-[3.5rem] [&_i]:text-[#D1C4E9] [&_p]:text-[0.95rem] [&_p]:leading-[1.6]">
                        <i className="fas fa-comment-slash" />
                        <h3>{t('userFeedbacksPage.noFeedbacks')}</h3>
                        <p>{displayName}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-[30px] pt-2.5 max-lg:grid-cols-2 max-lg:gap-6 max-sm:grid-cols-1">
                        {feedbacks.map((fb, index) => (
                            <motion.div
                                key={fb.id}
                                className="flex flex-col"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: Math.min(index * 0.06, 0.5) }}
                            >
                                <LandingFeedbackCard data={fb} />

                            </motion.div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
