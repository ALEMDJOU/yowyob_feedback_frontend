"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslation } from '@/components/I18nProvider';
import FeedbackList from '@/components/FeedbackList';
import type { FeedbackData } from '@/components/FeedbackCard';
import { Badge, ButtonLink, Card, EmptyState, Stat, buttonClass } from '@/components/ui';
import { ListingFavicon } from '@/components/yowplace/ListingCard';
import { toFeedbackList } from '@/lib/feedback-display';
import { viewerContextService } from '@/lib/services/viewer-context.service';
import { feedbackService } from '@/lib/services/feedback.service';
import { YOWPLACE_CATEGORY_ICONS, yowplaceService, type YowPlaceListingDTO } from '@/lib/services/yowplace.service';

/** Fiche YowPlace d'un projet : lien, statistiques et avis anonymes de la communauté. */
export default function YowPlaceListingPage() {
    const { t, locale } = useTranslation();
    const params = useParams<{ listing_id: string }>();
    const listingId = params?.listing_id;

    const [listing, setListing] = useState<YowPlaceListingDTO | null>(null);
    const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    const load = useCallback(async () => {
        if (!listingId) return;
        try {
            const [detail, viewer] = await Promise.all([
                yowplaceService.getListing(listingId),
                viewerContextService.get().catch(() => ({})),
            ]);
            setListing(detail.listing);
            setFeedbacks(toFeedbackList(detail.feedbacks, viewer));
        } catch {
            setNotFound(true);
        } finally {
            setLoading(false);
        }
    }, [listingId]);

    useEffect(() => { load(); }, [load]);

    const handleDelete = async (id: string) => {
        await feedbackService.deleteFeedback(id);
        await load();
    };

    if (!loading && (notFound || !listing)) {
        return (
            <div className="mx-auto w-full max-w-[900px] animate-page-in">
                <EmptyState icon="fas fa-store-slash" title={t('yowplace.notFound')}
                    action={<ButtonLink href="/dashboard/yowplace" variant="secondary" size="sm">{t('yowplace.back')}</ButtonLink>} />
            </div>
        );
    }

    const since = listing
        ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(listing.created_at))
        : '';

    return (
        <div className="mx-auto w-full max-w-[900px] animate-page-in">
            <ButtonLink href="/dashboard/yowplace" variant="ghost" size="sm" className="mb-4 -ml-2">
                <i className="fas fa-arrow-left" aria-hidden="true" /> {t('yowplace.back')}
            </ButtonLink>

            {listing ? (
                <Card className="mb-6 overflow-hidden">
                    <div className="h-20 bg-[linear-gradient(120deg,var(--color-primary-700),var(--color-primary-500))]" />
                    <div className="px-6 pb-6">
                        <div className="-mt-8 mb-4 flex flex-wrap items-end justify-between gap-4">
                            <div className="rounded-2xl bg-surface p-1.5 shadow-card"><ListingFavicon host={listing.host} title={listing.title} size={64} /></div>
                            <a href={listing.url} target="_blank" rel="noopener noreferrer nofollow ugc" className={buttonClass('primary', 'md')}>
                                {t('yowplace.visit')} <i className="fas fa-arrow-up-right-from-square text-[0.8rem]" aria-hidden="true" />
                            </a>
                        </div>
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                            <h1 className="m-0 text-[1.5rem] font-extrabold text-strong">{listing.title}</h1>
                            <Badge tone="neutral">
                                <i className={YOWPLACE_CATEGORY_ICONS[listing.category] ?? 'fas fa-shapes'} aria-hidden="true" />
                                {t(`yowplace.categories.${listing.category}`)}
                            </Badge>
                        </div>
                        <p className="m-0 mb-1 break-all text-[0.9rem] text-muted">{listing.url}</p>
                        <p className="m-0 mb-5 text-[0.78rem] text-faint">
                            <i className="fas fa-circle-info mr-1" aria-hidden="true" />{t('yowplace.externalNotice')}
                        </p>
                        <div className="flex flex-wrap gap-6 border-t border-solid border-line pt-4">
                            <Stat icon="far fa-comment-dots" value={listing.feedback_count} label={t('yowplace.statFeedbacks')} />
                            <Stat icon="far fa-heart" value={listing.total_likes} label={t('yowplace.statLikes')} />
                            <Stat icon="far fa-calendar" value={since} label={t('yowplace.statListedSince')} />
                        </div>
                    </div>
                </Card>
            ) : (
                <div className="mb-6 h-[260px] animate-pulse rounded-2xl border border-solid border-line bg-surface" />
            )}

            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="m-0 text-[1.05rem] font-bold text-strong">{t('yowplace.communityFeedbacks')}</h2>
            </div>
            <p className="m-0 mb-4 flex items-center gap-2 text-[0.82rem] text-muted">
                <span aria-hidden="true">🦊</span> {t('yowplace.anonymousNotice')}
            </p>
            <FeedbackList feedbacks={feedbacks} loading={loading} onDelete={handleDelete} />
        </div>
    );
}
