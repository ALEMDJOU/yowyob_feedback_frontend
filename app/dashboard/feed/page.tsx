"use client";

import { useState, useEffect } from 'react';
import { useTranslation } from '@/components/I18nProvider';
import type { FeedbackData } from '@/components/FeedbackCard';
import FeedbackList from '@/components/FeedbackList';
import { feedService } from '@/lib/services/feedService';
import { viewerContextService } from '@/lib/services/viewer-context.service';
import { toFeedbackList } from '@/lib/feedback-display';
import { ButtonLink, PageHeader } from '@/components/ui';

/**
 * Fil d'actualité : feedbacks des projets de l'utilisateur et des comptes qu'il suit, en pleine largeur.
 * Les personnes et organisations à découvrir ont leur propre page (/dashboard/explore).
 */
export default function FeedPage() {
    const { t } = useTranslation();
    const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFeedData = async () => {
            setLoading(true);
            try {
                const viewer = await viewerContextService.get();
                const feed = await feedService.getGlobalFeed(viewer.projects);
                setFeedbacks(toFeedbackList(feed.feedbacks, viewer));
            } catch (err) {
                console.error("Failed to load feed", err);
            } finally {
                setLoading(false);
            }
        };
        fetchFeedData();
    }, []);

    const handleDeleteFeedback = (feedbackId: string) => {
        setFeedbacks(prev => prev.filter(f => f.id !== feedbackId));
    };

    return (
        <div className="mx-auto w-full max-w-[900px]">
            <PageHeader
                icon="fas fa-globe-americas"
                title={t('feed.title')}
                subtitle={t('feed.explore')}
                actions={
                    <>
                        <ButtonLink href="/dashboard/explore" variant="secondary" size="sm">
                            <i className="fas fa-user-group" /> {t('explore.title')}
                        </ButtonLink>
                        <ButtonLink href="/dashboard/project" size="sm">
                            <i className="fas fa-pen" /> {t('feed.giveFeedback')}
                        </ButtonLink>
                    </>
                }
            />

            <section aria-label={t('feed.recentFeedback')}>
                <FeedbackList
                    feedbacks={feedbacks}
                    loading={loading}
                    showProjectFilter
                    emptyMessage={t('feed.noRecentFeedback')}
                    onDelete={handleDeleteFeedback}
                />
            </section>
        </div>
    );
}
