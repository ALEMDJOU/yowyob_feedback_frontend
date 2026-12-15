"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/components/I18nProvider';
import { userService } from '@/lib/services/user.service';
import { viewerContextService } from '@/lib/services/viewer-context.service';
import { fetchFollowingIds, useFollow } from '@/lib/hooks/useFollow';
import type { UserResponseDTO } from '@/lib/types/api';
import { Avatar, Badge, Button, ButtonLink, EmptyState, PageHeader, Segmented, Select } from '@/components/ui';
import { cn } from '@/lib/ui';

type Kind = 'all' | 'person' | 'organization' | 'following';
type Sort = 'name' | 'recent';

const PAGE_SIZE = 12;

const isOrganization = (u: UserResponseDTO) =>
    u.user_type === 'ORGANIZATION' || (!u.user_firstname && !!u.user_lastname);

const displayName = (u: UserResponseDTO) =>
    (isOrganization(u) ? u.user_lastname : `${u.user_firstname ?? ''} ${u.user_lastname ?? ''}`.trim()) || u.email || '—';

/** Comptes techniques à ne pas proposer (assistant YowBot). */
const isBot = (u: UserResponseDTO) => `${u.user_firstname ?? ''} ${u.user_lastname ?? ''}`.toLowerCase().includes('yowbot');

/** Normalise pour une recherche insensible à la casse et aux accents. */
const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Annuaire : toutes les personnes, entreprises, écoles et autres organisations inscrites,
 * avec recherche, filtres par type, tri et bouton Suivre.
 */
export default function ExplorePage() {
    const { t } = useTranslation();
    const { setFollowing, follow, unfollow, isFollowing, isBusy, following } = useFollow();

    const [users, setUsers] = useState<UserResponseDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState('');
    const [kind, setKind] = useState<Kind>('all');
    const [sort, setSort] = useState<Sort>('name');
    const [visible, setVisible] = useState(PAGE_SIZE);

    useEffect(() => {
        (async () => {
            try {
                const [viewer, all, followingIds] = await Promise.all([
                    viewerContextService.get(),
                    userService.getAllUsers(),
                    fetchFollowingIds(),
                ]);
                setUsers(all.filter((u) => u.user_id !== viewer.user?.user_id && !isBot(u)));
                setFollowing(followingIds);
            } finally {
                setLoading(false);
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const counts = useMemo(() => ({
        all: users.length,
        person: users.filter((u) => !isOrganization(u)).length,
        organization: users.filter(isOrganization).length,
        following: users.filter((u) => following.has(u.user_id)).length,
    }), [users, following]);

    const filtered = useMemo(() => {
        const q = normalize(query.trim());
        const list = users.filter((u) => {
            if (kind === 'person' && isOrganization(u)) return false;
            if (kind === 'organization' && !isOrganization(u)) return false;
            if (kind === 'following' && !following.has(u.user_id)) return false;
            if (!q) return true;
            return normalize([displayName(u), u.domain, u.occupation, u.location, u.description].filter(Boolean).join(' ')).includes(q);
        });
        return list.sort((a, b) => sort === 'recent'
            ? (Date.parse(b.registration_date_time) || 0) - (Date.parse(a.registration_date_time) || 0)
            : displayName(a).localeCompare(displayName(b)));
    }, [users, query, kind, sort, following]);

    useEffect(() => setVisible(PAGE_SIZE), [query, kind, sort]);

    return (
        <div className="mx-auto w-full max-w-[1180px]">
            <PageHeader
                icon="fas fa-compass"
                title={t('explore.title')}
                subtitle={t('explore.subtitle')}
                actions={<ButtonLink href="/dashboard/feed" variant="secondary" size="sm"><i className="fas fa-arrow-left" /> {t('explore.backToFeed')}</ButtonLink>}
            />

            {/* Barre d'outils */}
            <div className="mb-6 flex flex-wrap items-center gap-3">
                <div className="relative min-w-[240px] flex-1">
                    <i className="fas fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[0.85rem] text-faint" aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('explore.searchPlaceholder')}
                        aria-label={t('explore.searchPlaceholder')}
                        className="h-10 w-full rounded-xl border border-solid border-line bg-surface pl-10 pr-3 text-[0.9rem] text-strong shadow-card placeholder:text-faint focus:border-primary-500 focus:shadow-[0_0_0_4px_rgb(106_27_154/0.12)] focus:outline-none"
                    />
                </div>
                <Select aria-label={t('feedbackUi.sort')} value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-10">
                    <option value="name">{t('explore.sortName')}</option>
                    <option value="recent">{t('explore.sortRecent')}</option>
                </Select>
            </div>
            <div className="mb-6 overflow-x-auto no-scrollbar">
                <Segmented<Kind>
                    value={kind}
                    onChange={setKind}
                    options={[
                        { value: 'all', label: `${t('explore.all')} (${counts.all})` },
                        { value: 'person', label: <><i className="fas fa-user mr-1.5 text-[0.75rem]" />{t('explore.persons')} ({counts.person})</> },
                        { value: 'organization', label: <><i className="fas fa-building mr-1.5 text-[0.75rem]" />{t('explore.organizations')} ({counts.organization})</> },
                        { value: 'following', label: <><i className="fas fa-check mr-1.5 text-[0.75rem]" />{t('explore.following')} ({counts.following})</> },
                    ]}
                />
            </div>

            {/* Résultats */}
            {loading ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5" aria-busy="true">
                    {Array.from({ length: 6 }, (_, i) => (
                        <div key={i} className="h-[260px] animate-pulse rounded-2xl border border-solid border-line bg-surface shadow-card" />
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon="fas fa-user-group"
                    title={t('explore.emptyTitle')}
                    description={query ? t('explore.emptySearch', { query }) : t('explore.emptyDesc')}
                    action={(query || kind !== 'all') ? <Button variant="secondary" size="sm" onClick={() => { setQuery(''); setKind('all'); }}>{t('explore.reset')}</Button> : undefined}
                />
            ) : (
                <>
                    <p className="m-0 mb-4 text-[0.85rem] text-muted">{t('explore.resultCount', { count: filtered.length })}</p>
                    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5 p-0">
                        {filtered.slice(0, visible).map((u) => {
                            const org = isOrganization(u);
                            const name = displayName(u);
                            const sub = org ? (u.domain || t('feed.organizationRole')) : (u.occupation || u.domain || t('feed.defaultRole'));
                            const followed = isFollowing(u.user_id);
                            const profileHref = `/dashboard/user/${u.user_id}/feedbacks`;
                            return (
                                <li key={u.user_id} className="group flex flex-col overflow-hidden rounded-2xl border border-solid border-line bg-surface shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-raised">
                                    {/* Bandeau */}
                                    <div className={cn('h-16', org ? 'bg-linear-120 from-primary-700 to-primary-500' : 'bg-linear-120 from-primary-200 to-primary-100')} />
                                    <div className="-mt-9 flex flex-1 flex-col px-5 pb-5">
                                        <Link href={profileHref} className="self-start rounded-full ring-4 ring-surface" title={name}>
                                            <Avatar name={name} src={u.user_logo} size={64} className={org ? 'rounded-xl!' : undefined} />
                                        </Link>
                                        <div className="mt-3 flex items-center gap-1.5">
                                            <Link href={profileHref} className="truncate text-[1rem] font-bold text-strong no-underline hover:text-primary-700">{name}</Link>
                                            {u.certified && <i className="fas fa-circle-check text-[0.8rem] text-primary-600" title={t('explore.certified')} />}
                                        </div>
                                        <p className="m-0 mt-0.5 truncate text-[0.85rem] text-muted">{sub}</p>

                                        <div className="mt-3 flex flex-wrap gap-1.5">
                                            <Badge tone={org ? 'primary' : 'neutral'}>
                                                <i className={org ? 'fas fa-building' : 'fas fa-user'} /> {org ? t('explore.organization') : t('explore.person')}
                                            </Badge>
                                            {u.location && <Badge tone="neutral"><i className="fas fa-location-dot" /> {u.location}</Badge>}
                                        </div>

                                        {u.description && (
                                            <p className="m-0 mt-3 line-clamp-2 text-[0.85rem] leading-relaxed text-body">{u.description.replace(/\s*\[Location:[^\]]*\]\s*$/, '')}</p>
                                        )}

                                        <div className="mt-auto flex gap-2 pt-4">
                                            <Button
                                                size="sm"
                                                variant={followed ? 'secondary' : 'primary'}
                                                className="flex-1 shadow-none!"
                                                disabled={isBusy(u.user_id)}
                                                onClick={() => (followed ? unfollow(u.user_id) : follow(u.user_id))}
                                                aria-label={followed ? t('feed.unfollowAria', { name }) : t('feed.followAria', { name })}
                                            >
                                                <i className={followed ? 'fas fa-check' : 'fas fa-plus'} />
                                                {followed ? t('feed.following') : t('feed.follow')}
                                            </Button>
                                            <ButtonLink href={profileHref} size="sm" variant="secondary" className="px-3" >
                                                <i className="far fa-comments" /> <span className="sr-only">{t('explore.viewFeedbacks')}</span>
                                            </ButtonLink>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    {visible < filtered.length && (
                        <div className="mt-8 flex justify-center">
                            <Button variant="secondary" size="sm" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                                {t('feedbackUi.showMore', { count: filtered.length - visible })}
                            </Button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
