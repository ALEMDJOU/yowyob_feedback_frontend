"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/components/I18nProvider';
import { Button, ButtonLink, EmptyState, PageHeader, Select } from '@/components/ui';
import ListingCard from '@/components/yowplace/ListingCard';
import { cn } from '@/lib/ui';
import {
    YOWPLACE_CATEGORIES,
    YOWPLACE_CATEGORY_ICONS,
    yowplaceService,
    type YowPlaceCategory,
    type YowPlacePageDTO,
    type YowPlaceSort,
} from '@/lib/services/yowplace.service';

const PAGE_SIZE = 12;
type CategoryFilter = YowPlaceCategory | 'ALL';

/**
 * YowPlace : marketplace des projets évalués. Un projet n'y figure qu'une fois (lien unique côté serveur).
 * Recherche, filtre par catégorie, tri et pagination sont faits par le backend.
 */
export default function YowPlacePage() {
    const { t } = useTranslation();

    const [query, setQuery] = useState('');
    const [debounced, setDebounced] = useState('');
    const [category, setCategory] = useState<CategoryFilter>('ALL');
    const [sort, setSort] = useState<YowPlaceSort>('recent');
    const [page, setPage] = useState(0);
    const [data, setData] = useState<YowPlacePageDTO | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const requestId = useRef(0);
    const [reload, setReload] = useState(0);

    // Recherche « à la frappe » sans saturer le serveur
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(query), 300);
        return () => clearTimeout(timer);
    }, [query]);

    useEffect(() => setPage(0), [debounced, category, sort]);

    useEffect(() => {
        const id = ++requestId.current;
        setLoading(true);
        setError(false);
        yowplaceService
            .search({ search: debounced, category, sort, page, size: PAGE_SIZE })
            .then((result) => { if (id === requestId.current) setData(result); })
            .catch(() => { if (id === requestId.current) setError(true); })
            .finally(() => { if (id === requestId.current) setLoading(false); });
    }, [debounced, category, sort, page, reload]);

    const counts = data?.category_counts;
    const allCount = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined;
    const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
    const filtered = !!debounced.trim() || category !== 'ALL';
    const reset = () => { setQuery(''); setCategory('ALL'); setSort('recent'); };

    const chip = (value: CategoryFilter, label: string, icon: string, count?: number) => (
        <button
            key={value}
            type="button"
            onClick={() => setCategory(value)}
            aria-pressed={category === value}
            className={cn(
                'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3.5 py-1.5 text-[0.82rem] font-semibold transition-colors',
                category === value
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-surface text-body hover:border-primary-300 hover:text-primary-700',
            )}
        >
            <i className={icon} aria-hidden="true" />
            {label}
            {count !== undefined && (
                <span className={cn('rounded-full px-1.5 text-[0.72rem]', category === value ? 'bg-white/20' : 'bg-gray-100 text-muted')}>
                    {count}
                </span>
            )}
        </button>
    );

    return (
        <div className="mx-auto w-full max-w-[1100px] animate-page-in">
            <PageHeader
                icon="fas fa-store"
                title={t('yowplace.title')}
                subtitle={t('yowplace.subtitle')}
                actions={
                    <ButtonLink href="/dashboard/project" variant="secondary" size="sm">
                        <i className="fas fa-plus" aria-hidden="true" /> {t('yowplace.howTo')}
                    </ButtonLink>
                }
            />

            <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="relative min-w-[240px] flex-1">
                    <i className="fas fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[0.85rem] text-faint" aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        maxLength={80}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('yowplace.searchPlaceholder')}
                        aria-label={t('yowplace.searchPlaceholder')}
                        className="h-10 w-full rounded-xl border border-solid border-line bg-surface pl-10 pr-3 text-[0.9rem] text-strong shadow-card placeholder:text-faint focus:border-primary-500 focus:shadow-[0_0_0_4px_rgb(106_27_154/0.12)] focus:outline-none"
                    />
                </div>
                <Select aria-label={t('yowplace.sort')} value={sort} onChange={(e) => setSort(e.target.value as YowPlaceSort)} className="h-10">
                    <option value="recent">{t('yowplace.sortRecent')}</option>
                    <option value="popular">{t('yowplace.sortPopular')}</option>
                    <option value="likes">{t('yowplace.sortLikes')}</option>
                    <option value="new">{t('yowplace.sortNew')}</option>
                    <option value="name">{t('yowplace.sortName')}</option>
                </Select>
            </div>

            <div className="mb-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="toolbar" aria-label={t('yowplace.categoryLabel')}>
                {chip('ALL', t('yowplace.allCategories'), 'fas fa-border-all', allCount)}
                {YOWPLACE_CATEGORIES
                    .filter((c) => !counts || counts[c] > 0 || category === c)
                    .map((c) => chip(c, t(`yowplace.categories.${c}`), YOWPLACE_CATEGORY_ICONS[c], counts?.[c]))}
            </div>

            {data && !loading && (
                <p className="mb-3 text-[0.82rem] text-muted">{t('yowplace.resultCount', { count: data.total })}</p>
            )}

            {loading && !data ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-[210px] animate-pulse rounded-2xl border border-solid border-line bg-surface" />
                    ))}
                </div>
            ) : error ? (
                <EmptyState icon="fas fa-triangle-exclamation" title={t('yowplace.loadError')}
                    action={<Button variant="secondary" size="sm" onClick={() => setReload((r) => r + 1)}>{t('yowplace.retry')}</Button>} />
            ) : data && data.items.length === 0 ? (
                <EmptyState
                    icon="fas fa-store"
                    title={filtered ? t('yowplace.emptySearch') : t('yowplace.emptyTitle')}
                    description={filtered ? undefined : t('yowplace.howToDesc')}
                    action={filtered
                        ? <Button variant="secondary" size="sm" onClick={reset}>{t('yowplace.reset')}</Button>
                        : <ButtonLink href="/dashboard/project" size="sm">{t('yowplace.goToProjects')}</ButtonLink>}
                />
            ) : (
                <div className={cn('grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4 transition-opacity', loading && 'opacity-60')}>
                    {data?.items.map((listing) => <ListingCard key={listing.listing_id} listing={listing} />)}
                </div>
            )}

            {data && pages > 1 && (
                <nav className="mt-8 flex items-center justify-center gap-3" aria-label="pagination">
                    <Button variant="secondary" size="sm" disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}>
                        <i className="fas fa-chevron-left" aria-hidden="true" /> {t('yowplace.previous')}
                    </Button>
                    <span className="text-[0.85rem] text-muted">{t('yowplace.pageOf', { page: page + 1, pages })}</span>
                    <Button variant="secondary" size="sm" disabled={page + 1 >= pages || loading} onClick={() => setPage((p) => p + 1)}>
                        {t('yowplace.next')} <i className="fas fa-chevron-right" aria-hidden="true" />
                    </Button>
                </nav>
            )}
        </div>
    );
}
