'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Heart, MessageCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from './I18nProvider';
import SmartImage from './SmartImage';
import { FeedbackData } from './FeedbackCard';
import { formatFeedbackDate } from '@/lib/feedback-display';
import { AnonAvatar } from './ui';
import { cn } from '@/lib/ui';

/**
 * Carte sombre pour la page d'accueil et les feedbacks d'un profil public.
 * Anonymat respecté : seul le pseudo de membre est affiché, avec un avatar d'initiales.
 */
export default function LandingFeedbackCard({ data }: { data: FeedbackData }) {
    const { t, locale } = useTranslation();
    const [isExpanded, setIsExpanded] = useState(false);
    const [isTruncated, setIsTruncated] = useState(false);
    const contentRef = useRef<HTMLParagraphElement>(null);

    const author = data.author?.name || t('feedbackUi.anonymous');
    const projectName = data.project?.name || '';
    const content = data.content || '';
    const dateStr = formatFeedbackDate(data.createdAt, locale, t('feedbackUi.justNow'));
    const images = (data.attachments ?? []).filter(Boolean);
    const commentCount = data.commentCount ?? data.comments?.length ?? 0;

    // Le contenu dépasse-t-il les lignes affichées ?
    useEffect(() => {
        const el = contentRef.current;
        if (el) setIsTruncated(el.scrollHeight > el.clientHeight + 1);
    }, [content]);

    return (
        <article
            className={cn(
                'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-solid border-white/10 bg-white/[0.04] text-white backdrop-blur-sm',
                'transition-[border-color,background-color,transform] duration-300 hover:-translate-y-1 hover:border-brand-light/50 hover:bg-white/[0.06]',
            )}
        >
            <div className="flex flex-1 flex-col p-6 max-sm:p-5">
                {/* En-tête : auteur anonyme + date, projet en étiquette */}
                <header className="flex items-start gap-3">
                    <AnonAvatar name={author} emoji={data.author?.emoji} size={40} dark />
                    <div className="min-w-0 flex-1 leading-tight">
                        <p className="m-0 truncate text-[0.95rem] font-bold text-white">{author}</p>
                        {dateStr && (
                            <time dateTime={data.createdAt} className="text-[0.78rem] text-white/50">{dateStr}</time>
                        )}
                    </div>
                    {projectName && (
                        <span title={projectName} className="max-w-[45%] shrink-0 truncate rounded-full border border-solid border-brand-light/40 bg-brand/25 px-2.5 py-1 text-[0.72rem] font-semibold text-[#e1bee7]">
                            #{projectName}
                        </span>
                    )}
                </header>

                {/* Contenu */}
                <div className="mt-4 flex-1">
                    <p
                        ref={contentRef}
                        className={cn('m-0 whitespace-pre-line text-[0.95rem] leading-[1.65] text-white/80', !isExpanded && (images.length ? 'line-clamp-3' : 'line-clamp-6'))}
                    >
                        {content}
                    </p>
                    {(isTruncated || isExpanded) && (
                        <button
                            onClick={() => setIsExpanded((v) => !v)}
                            className="mt-1.5 inline-flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-[0.82rem] font-bold text-[#ce93d8] hover:text-white"
                        >
                            {isExpanded ? <>{t('feedbackUi.readLess')} <ChevronUp className="size-3.5" aria-hidden /></>
                                : <>{t('feedbackUi.readMore')} <ChevronDown className="size-3.5" aria-hidden /></>}
                        </button>
                    )}
                </div>

                {/* Pièce jointe (première image + compteur) */}
                {images.length > 0 && (
                    <div className="relative mt-4 overflow-hidden rounded-xl border border-solid border-white/10">
                        <SmartImage
                            src={images[0]}
                            alt=""
                            width={480}
                            height={240}
                            sizes="(max-width: 560px) 100vw, 400px"
                            className="block h-40 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        {images.length > 1 && (
                            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[0.72rem] font-bold text-white backdrop-blur-sm">
                                +{images.length - 1}
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Pied : réactions */}
            <footer className="flex items-center gap-5 border-t border-solid border-white/10 px-6 py-3.5 text-[0.82rem] font-semibold text-white/60 max-sm:px-5">
                <span className="inline-flex items-center gap-1.5" title={t('feedbackUi.like')}>
                    <Heart className="size-4 text-[#ce93d8]" aria-hidden /> {data.likes ?? 0}
                </span>
                <span className="inline-flex items-center gap-1.5" title={t('feedbackUi.comments')}>
                    <MessageCircle className="size-4 text-[#ce93d8]" aria-hidden /> {commentCount}
                </span>
            </footer>
        </article>
    );
}
