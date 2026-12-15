"use client";

import React from 'react';
import Link from 'next/link';
import { useTranslation } from '@/components/I18nProvider';
import { Badge } from '@/components/ui';
import { avatarColor, formatFeedbackDate } from '@/lib/feedback-display';
import { YOWPLACE_CATEGORY_ICONS, type YowPlaceListingDTO } from '@/lib/services/yowplace.service';

/** Pastille du projet : initiale du site sur une couleur stable (aucune requête vers un service tiers). */
export function ListingFavicon({ host, title, size = 44 }: { host: string; title?: string; size?: number }) {
    const color = avatarColor(host);
    const letter = (title?.trim() || host.replace(/^www\./, '')).charAt(0);
    return (
        <span
            aria-hidden="true"
            className="flex shrink-0 items-center justify-center rounded-xl font-extrabold uppercase text-white shadow-card"
            style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}
        >
            {letter}
        </span>
    );
}

/** Carte d'un projet sur YowPlace. */
export default function ListingCard({ listing }: { listing: YowPlaceListingDTO }) {
    const { t, locale } = useTranslation();
    const href = `/dashboard/yowplace/${listing.listing_id}`;

    return (
        <article className="group relative flex flex-col rounded-2xl border border-solid border-line bg-surface p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-[0_10px_30px_rgb(106_27_154/0.10)]">
            <div className="mb-3 flex items-start gap-3">
                <ListingFavicon host={listing.host} title={listing.title} />
                <div className="min-w-0 flex-1">
                    <h3 className="m-0 truncate text-[1rem] font-bold text-strong">
                        <Link href={href} className="text-inherit no-underline after:absolute after:inset-0 after:content-['']">
                            {listing.title}
                        </Link>
                    </h3>
                    <p className="m-0 mb-1.5 truncate text-[0.8rem] text-muted">{listing.host}</p>
                    <Badge tone="neutral" className="max-w-full">
                        <i className={YOWPLACE_CATEGORY_ICONS[listing.category] ?? 'fas fa-shapes'} aria-hidden="true" />
                        {t(`yowplace.categories.${listing.category}`)}
                    </Badge>
                </div>
            </div>

            {listing.latest_excerpt && (
                <p className="m-0 mb-4 line-clamp-3 text-[0.88rem] leading-relaxed text-body">
                    « {listing.latest_excerpt.trim()} »
                </p>
            )}

            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-solid border-line pt-3 text-[0.8rem] text-muted">
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-primary-700">
                        <i className="far fa-comment-dots" aria-hidden="true" />
                        {t('yowplace.feedbacks', { count: listing.feedback_count })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <i className="far fa-heart" aria-hidden="true" />
                        {listing.total_likes}
                    </span>
                </div>
                {listing.last_feedback_at && (
                    <span>{formatFeedbackDate(listing.last_feedback_at, locale, t('feedbackUi.justNow'))}</span>
                )}
            </div>

            <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="relative z-[1] mt-3 inline-flex w-fit items-center gap-1.5 text-[0.8rem] font-semibold text-primary-700 no-underline hover:underline"
            >
                {t('yowplace.visit')} <i className="fas fa-arrow-up-right-from-square text-[0.7rem]" aria-hidden="true" />
            </a>
        </article>
    );
}
