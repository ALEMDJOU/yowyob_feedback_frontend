'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from '@/components/I18nProvider';
import { cn } from '@/lib/ui';

/**
 * Mise en page des pages d'authentification : panneau de marque à gauche (masqué sur mobile),
 * formulaire centré à droite.
 */
export function AuthShell({ title, subtitle, children, footer, wide = false }:
    { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
    const { t } = useTranslation();
    const benefits = [
        { icon: 'fas fa-user-secret', text: t('auth.benefitAnonymous') },
        { icon: 'fas fa-folder-open', text: t('auth.benefitProjects') },
        { icon: 'fas fa-chart-line', text: t('auth.benefitInsights') },
    ];
    return (
        <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {/* Panneau de marque */}
            <aside className="relative hidden overflow-hidden bg-linear-150 from-primary-900 via-primary-700 to-primary-500 p-12 text-white lg:flex lg:flex-col">
                <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-primary-300/20 blur-3xl" />

                <Link href="/" className="relative flex items-center gap-3 text-white no-underline">
                    <Image src="/images/logo.jpg" alt="" width={40} height={40} className="size-10 rounded-xl ring-2 ring-white/20" />
                    <span className="text-[1.2rem] font-extrabold">Yowyob Feedback</span>
                </Link>

                <div className="relative mt-auto mb-auto max-w-md">
                    <h2 className="m-0 text-[2.1rem] font-extrabold leading-tight tracking-[-0.02em]">{t('auth.brandTitle')}</h2>
                    <p className="mt-4 text-[1.02rem] leading-relaxed text-white/75">{t('auth.brandText')}</p>
                    <ul className="m-0 mt-9 flex list-none flex-col gap-4 p-0">
                        {benefits.map((b) => (
                            <li key={b.icon} className="flex items-center gap-3.5">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/15">
                                    <i className={cn(b.icon, 'text-[0.95rem]')} aria-hidden="true" />
                                </span>
                                <span className="text-[0.95rem] text-white/90">{b.text}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="relative m-0 text-[0.8rem] text-white/50">© {new Date().getFullYear()} Yowyob</p>
            </aside>

            {/* Formulaire */}
            <main className="flex flex-col px-6 py-8 sm:px-10">
                <div className="flex items-center justify-between">
                    <Link href="/" className="inline-flex items-center gap-2 text-[0.88rem] font-semibold text-muted no-underline hover:text-primary-700">
                        <i className="fas fa-arrow-left text-[0.8rem]" aria-hidden="true" /> {t('auth.back')}
                    </Link>
                    <Link href="/" className="flex items-center gap-2 no-underline lg:hidden">
                        <Image src="/images/logo.jpg" alt="" width={30} height={30} className="size-[30px] rounded-lg" />
                        <span className="font-extrabold text-strong">Yowyob</span>
                    </Link>
                </div>

                <div className={cn('mx-auto my-auto w-full py-10', wide ? 'max-w-[560px]' : 'max-w-[400px]')}>
                    <h1 className="m-0 text-[1.85rem] font-extrabold tracking-[-0.02em] text-strong">{title}</h1>
                    {subtitle && <p className="m-0 mt-2 text-[0.98rem] text-muted">{subtitle}</p>}
                    <div className="mt-8">{children}</div>
                    {footer && <div className="mt-8 text-center text-[0.92rem] text-muted">{footer}</div>}
                </div>
            </main>
        </div>
    );
}

/* ------------------------------------------------------------------ Champs */

const inputBase =
    'h-12 w-full rounded-xl border border-solid border-line bg-surface px-4 text-[0.95rem] text-strong shadow-card ' +
    'placeholder:text-faint transition-[border-color,box-shadow] duration-200 ' +
    'hover:border-gray-300 focus:border-primary-500 focus:shadow-[0_0_0_4px_rgb(106_27_154/0.15)] focus:outline-none';

export function Field({ label, htmlFor, hint, error, className, children }:
    { label: string; htmlFor?: string; hint?: React.ReactNode; error?: string; className?: string; children: React.ReactNode }) {
    return (
        <div className={cn('flex flex-col gap-1.5', className)}>
            <label htmlFor={htmlFor} className="text-[0.85rem] font-semibold text-body">{label}</label>
            {children}
            {error ? <p className="m-0 text-[0.8rem] text-red-600">{error}</p>
                : hint ? <div className="text-[0.8rem] text-muted">{hint}</div> : null}
        </div>
    );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { icon?: string };

export function TextInput({ icon, className, ...props }: InputProps) {
    return (
        <div className="relative">
            {icon && <i className={cn(icon, 'pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.9rem] text-faint')} aria-hidden="true" />}
            <input {...props} className={cn(inputBase, icon && 'pl-11', className)} />
        </div>
    );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return <textarea {...props} className={cn(inputBase, 'h-auto min-h-[96px] resize-y py-3', props.className)} />;
}

export function PasswordInput(props: Omit<InputProps, 'type' | 'icon'>) {
    const { t } = useTranslation();
    const [visible, setVisible] = useState(false);
    return (
        <div className="relative">
            <i className="fas fa-lock pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.9rem] text-faint" aria-hidden="true" />
            <input {...props} type={visible ? 'text' : 'password'} className={cn(inputBase, 'pl-11 pr-12', props.className)} />
            <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
                className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-faint hover:bg-canvas hover:text-primary-700"
            >
                <i className={visible ? 'far fa-eye-slash' : 'far fa-eye'} aria-hidden="true" />
            </button>
        </div>
    );
}

export function SubmitButton({ loading, loadingLabel, children, className, ...props }:
    React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; loadingLabel?: string }) {
    return (
        <button
            type="submit"
            {...props}
            disabled={loading || props.disabled}
            className={cn(
                'flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-none bg-primary-600 text-[0.98rem] font-bold text-white shadow-glow',
                'transition-all duration-200 hover:bg-primary-700 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70',
                className,
            )}
        >
            {loading && <span className="size-4 animate-spin rounded-full border-2 border-solid border-white/40 border-t-white" aria-hidden="true" />}
            {loading ? loadingLabel : children}
        </button>
    );
}
