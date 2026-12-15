"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/components/I18nProvider';
import { Select } from '@/components/ui';
import { cn } from '@/lib/ui';
import {
    YOWPLACE_CATEGORIES,
    yowplaceService,
    type YowPlaceCategory,
    type YowPlaceLinkCheckDTO,
} from '@/lib/services/yowplace.service';

export interface YowPlacePublishValue {
    enabled: boolean;
    link: string;
    category: YowPlaceCategory;
    title: string;
}

export const EMPTY_YOWPLACE_VALUE: YowPlacePublishValue = { enabled: false, link: '', category: 'WEB', title: '' };

type CheckState = { status: 'idle' | 'checking' | 'done' | 'error'; result?: YowPlaceLinkCheckDTO };

const inputClass =
    'h-10 w-full rounded-xl border border-solid border-line bg-surface px-3 text-[0.9rem] text-strong placeholder:text-faint ' +
    'focus:border-primary-500 focus:shadow-[0_0_0_4px_rgb(106_27_154/0.12)] focus:outline-none';

/**
 * Option « Publier sur YowPlace » du formulaire de feedback.
 * Vérifie le lien en direct : s'il est déjà sur YowPlace, le feedback rejoindra la fiche existante (pas de doublon),
 * et la catégorie / le nom ne sont alors pas demandés.
 */
export default function YowPlacePublishFields({ value, onChange, projectName }:
    { value: YowPlacePublishValue; onChange: (v: YowPlacePublishValue) => void; projectName?: string }) {
    const { t } = useTranslation();
    const [check, setCheck] = useState<CheckState>({ status: 'idle' });
    const set = (patch: Partial<YowPlacePublishValue>) => onChange({ ...value, ...patch });

    useEffect(() => {
        const link = value.link.trim();
        if (!value.enabled || link.length < 4) {
            setCheck({ status: 'idle' });
            return;
        }
        let cancelled = false;
        setCheck({ status: 'checking' });
        const timer = setTimeout(() => {
            yowplaceService.checkLink(link)
                .then((result) => { if (!cancelled) setCheck({ status: 'done', result }); })
                .catch(() => { if (!cancelled) setCheck({ status: 'error' }); });
        }, 450);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [value.link, value.enabled]);

    const existing = check.result?.valid ? check.result.listing : null;
    const invalid = check.status === 'done' && check.result && !check.result.valid;

    return (
        <div className={cn('mb-3 rounded-xl border border-solid p-3 transition-colors', value.enabled ? 'border-primary-200 bg-primary-50/60' : 'border-line bg-[#F9FAFB]')}>
            <label className="flex cursor-pointer items-start gap-3">
                <input
                    type="checkbox"
                    checked={value.enabled}
                    onChange={(e) => set({ enabled: e.target.checked })}
                    className="mt-1 size-4 cursor-pointer accent-[#6a1b9a]"
                />
                <span>
                    <span className="flex items-center gap-2 text-[0.92rem] font-bold text-strong">
                        <i className="fas fa-store text-primary-700" aria-hidden="true" /> {t('yowplace.publish')}
                    </span>
                    <span className="block text-[0.8rem] text-muted">{t('yowplace.publishHint')}</span>
                </span>
            </label>

            {value.enabled && (
                <div className="mt-3 grid gap-3 pl-7 max-sm:pl-0">
                    <div>
                        <label htmlFor="yowplace-link" className="mb-1 block text-[0.8rem] font-semibold text-body">{t('yowplace.linkLabel')}</label>
                        <div className="relative">
                            <i className="fas fa-link pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.8rem] text-faint" aria-hidden="true" />
                            <input
                                id="yowplace-link"
                                type="url"
                                inputMode="url"
                                maxLength={512}
                                value={value.link}
                                onChange={(e) => set({ link: e.target.value })}
                                placeholder={t('yowplace.linkPlaceholder')}
                                aria-invalid={invalid || undefined}
                                className={cn(inputClass, 'pl-9', invalid && 'border-red-400')}
                            />
                        </div>
                        <p className="m-0 mt-1.5 min-h-[1.1rem] text-[0.78rem]" aria-live="polite">
                            {check.status === 'checking' && <span className="text-muted"><i className="fas fa-spinner fa-spin mr-1" />{t('yowplace.checking')}</span>}
                            {invalid && <span className="text-red-600"><i className="fas fa-circle-exclamation mr-1" />{t('yowplace.invalidLink')}</span>}
                            {existing && (
                                <span className="text-primary-700">
                                    <i className="fas fa-circle-check mr-1" />
                                    {t('yowplace.alreadyListed', { title: existing.title, count: existing.feedback_count })}{' '}
                                    <Link href={`/dashboard/yowplace/${existing.listing_id}`} target="_blank" className="font-semibold">↗</Link>
                                </span>
                            )}
                            {check.status === 'done' && check.result?.valid && !existing && (
                                <span className="text-emerald-700"><i className="fas fa-circle-plus mr-1" />{t('yowplace.newListing', { url: check.result.url ?? '' })}</span>
                            )}
                        </p>
                    </div>

                    {!existing && (
                        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3 max-sm:grid-cols-1">
                            <div>
                                <label htmlFor="yowplace-category" className="mb-1 block text-[0.8rem] font-semibold text-body">{t('yowplace.categoryLabel')}</label>
                                <Select id="yowplace-category" value={value.category} onChange={(e) => set({ category: e.target.value as YowPlaceCategory })} className="h-10 w-full">
                                    {YOWPLACE_CATEGORIES.map((c) => <option key={c} value={c}>{t(`yowplace.categories.${c}`)}</option>)}
                                </Select>
                            </div>
                            <div>
                                <label htmlFor="yowplace-title" className="mb-1 block text-[0.8rem] font-semibold text-body">{t('yowplace.titleLabel')}</label>
                                <input
                                    id="yowplace-title"
                                    type="text"
                                    maxLength={120}
                                    value={value.title}
                                    onChange={(e) => set({ title: e.target.value })}
                                    placeholder={projectName || t('yowplace.titlePlaceholder')}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
