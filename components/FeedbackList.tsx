'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import FeedbackCard, { FeedbackData } from './FeedbackCard';
import { cn } from '@/lib/ui';
import { useTranslation } from './I18nProvider';
import { Button, EmptyState, Segmented, Select } from './ui';

type SortMode = 'recent' | 'popular';
type Scope = 'all' | 'mine';

const PAGE_SIZE = 8;

interface FeedbackListProps {
    feedbacks: FeedbackData[];
    loading?: boolean;
    /** Masque le « #projet » sur les cartes (page d'un projet). */
    hideProjectInfo?: boolean;
    /** Affiche le filtre par projet (fil d'actualité). */
    showProjectFilter?: boolean;
    emptyMessage?: string;
    onDelete?: (id: string) => void;
}

/** Score de popularité : likes + commentaires (un commentaire pèse plus qu'un like). */
const popularity = (f: FeedbackData) => f.likes + 2 * (f.commentCount ?? 0);

/**
 * Liste de feedbacks avec onglets (Tous / Mes feedbacks), tri (récents / populaires),
 * filtre par projet, chargement progressif au défilement et squelettes de chargement.
 */
export default function FeedbackList({
    feedbacks,
    loading = false,
    hideProjectInfo = false,
    showProjectFilter = false,
    emptyMessage,
    onDelete,
}: FeedbackListProps) {
    const { t } = useTranslation();
    const [sort, setSort] = useState<SortMode>('recent');
    const [scope, setScope] = useState<Scope>('all');
    const [projectId, setProjectId] = useState<string>('');
    const [visible, setVisible] = useState(PAGE_SIZE);
    const sentinelRef = useRef<HTMLDivElement>(null);

    const mineCount = useMemo(() => feedbacks.filter((f) => f.canEdit).length, [feedbacks]);

    const projects = useMemo(() => {
        const map = new Map<string, string>();
        feedbacks.forEach((f) => f.project.id && f.project.name && map.set(f.project.id, f.project.name));
        return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    }, [feedbacks]);

    const filtered = useMemo(() => {
        const list = feedbacks.filter((f) =>
            (scope === 'all' || f.canEdit) && (!projectId || f.project.id === projectId));
        return [...list].sort((a, b) => sort === 'popular'
            ? popularity(b) - popularity(a) || (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
            : (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    }, [feedbacks, scope, projectId, sort]);

    // Revient à la première page quand les critères changent
    useEffect(() => setVisible(PAGE_SIZE), [scope, projectId, sort]);

    // Défilement infini : affiche la page suivante quand le bas de liste devient visible
    useEffect(() => {
        const el = sentinelRef.current;
        if (!el || visible >= filtered.length) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) setVisible((v) => v + PAGE_SIZE);
        }, { rootMargin: '300px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, [visible, filtered.length]);

    if (loading) {
        return (
            <div className="flex flex-col gap-4" aria-busy="true" aria-label={t('feedbackUi.loading')}>
                {[0, 1, 2].map((i) => <FeedbackSkeleton key={i} />)}
            </div>
        );
    }

    return (
        <div>
            {/* Barre d'outils */}
            {feedbacks.length > 0 && (
                <div className="mb-5 flex flex-wrap items-center gap-2.5">
                    <Segmented<Scope>
                        value={scope}
                        onChange={setScope}
                        options={[
                            { value: 'all', label: t('feedbackUi.all', { count: feedbacks.length }) },
                            { value: 'mine', label: t('feedbackUi.mine', { count: mineCount }) },
                        ]}
                    />
                    <div className="ml-auto flex flex-wrap items-center gap-2 max-sm:ml-0 max-sm:w-full">
                        {showProjectFilter && projects.length > 1 && (
                            <Select aria-label={t('feedbackUi.filterProject')} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                                <option value="">{t('feedbackUi.allProjects')}</option>
                                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </Select>
                        )}
                        <Select aria-label={t('feedbackUi.sort')} value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
                            <option value="recent">{t('feedbackUi.sortRecent')}</option>
                            <option value="popular">{t('feedbackUi.sortPopular')}</option>
                        </Select>
                    </div>
                </div>
            )}

            {filtered.length === 0 ? (
                <EmptyState
                    icon="far fa-comment-dots"
                    title={feedbacks.length === 0 ? (emptyMessage || t('feedbackUi.emptyDefault'))
                        : scope === 'mine' ? t('feedbackUi.emptyMine')
                            : t('feedbackUi.emptyFilter')}
                />
            ) : (
                <div className="flex flex-col gap-4">
                    {filtered.slice(0, visible).map((data, index) => (
                        <FeedbackCard
                            key={data.id}
                            data={data}
                            hideProjectInfo={hideProjectInfo}
                            onDelete={onDelete}
                            index={index % PAGE_SIZE}
                        />
                    ))}
                    {visible < filtered.length && (
                        <div ref={sentinelRef} className="flex justify-center py-4">
                            <Button type="button" variant="secondary" size="sm" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                                {t('feedbackUi.showMore', { count: filtered.length - visible })}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

/** Squelette d'une carte de feedback pendant le chargement. */
export function FeedbackSkeleton() {
    return (
        <div className="animate-pulse rounded-2xl border border-solid border-line bg-surface p-5 shadow-card">
            <div className="flex items-center gap-3.5">
                <div className="size-11 rounded-full bg-gray-200" />
                <div className="flex flex-col gap-2">
                    <div className="h-4 w-32 rounded bg-gray-200" />
                    <div className="h-3 w-24 rounded bg-gray-100" />
                </div>
            </div>
            <div className="mt-5 flex flex-col gap-2">
                <div className="h-3 w-full rounded bg-gray-100" />
                <div className="h-3 w-11/12 rounded bg-gray-100" />
                <div className="h-3 w-2/3 rounded bg-gray-100" />
            </div>
        </div>
    );
}
