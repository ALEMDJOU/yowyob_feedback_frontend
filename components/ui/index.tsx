/**
 * Composants d'interface de base (design system Yowyob).
 * Tokens dans app/globals.css : gamme primary-*, canvas, surface, line, strong, body, muted, faint,
 * ombres shadow-card / shadow-raised / shadow-glow.
 */
import React from 'react';
import Link from 'next/link';
import SmartImage from '@/components/SmartImage';
import { avatarColor, avatarInitials } from '@/lib/feedback-display';
import { cn } from '@/lib/ui';

/* ------------------------------------------------------------------ Boutons */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

const buttonBase =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold no-underline transition-all duration-200 ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ' +
    'disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer select-none';

const buttonVariants: Record<ButtonVariant, string> = {
    primary: 'border-none bg-primary-600 text-white shadow-glow hover:bg-primary-700 active:translate-y-px',
    secondary: 'border border-solid border-line bg-surface text-body shadow-card hover:border-primary-200 hover:text-primary-700',
    ghost: 'border-none bg-transparent text-muted hover:bg-primary-50 hover:text-primary-700',
    danger: 'border border-solid border-red-200 bg-surface text-red-600 hover:bg-red-50',
};

const buttonSizes: Record<ButtonSize, string> = {
    sm: 'h-9 px-3.5 text-[0.85rem]',
    md: 'h-11 px-5 text-[0.95rem]',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra?: string) {
    return cn(buttonBase, buttonVariants[variant], buttonSizes[size], extra);
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
    return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ href, variant = 'primary', size = 'md', className, children }:
    { href: string; variant?: ButtonVariant; size?: ButtonSize; className?: string; children: React.ReactNode }) {
    return <Link href={href} className={buttonClass(variant, size, className)}>{children}</Link>;
}

/* ------------------------------------------------------------------ Mise en page */

/** En-tête de page : titre, sous-titre et actions, aligné à gauche. */
export function PageHeader({ title, subtitle, icon, actions }:
    { title: React.ReactNode; subtitle?: React.ReactNode; icon?: string; actions?: React.ReactNode }) {
    return (
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 max-md:mb-5">
            <div className="flex min-w-0 items-center gap-3.5">
                {icon && (
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 max-sm:size-10">
                        <i className={cn(icon, 'text-[1.1rem]')} aria-hidden="true" />
                    </div>
                )}
                <div className="min-w-0">
                    <h1 className="m-0 truncate text-[1.75rem] font-extrabold leading-tight tracking-[-0.02em] text-strong max-sm:text-[1.4rem]">
                        {title}
                    </h1>
                    {subtitle && <p className="m-0 mt-1 text-[0.95rem] text-muted">{subtitle}</p>}
                </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </header>
    );
}

export function Card({ className, children, as: Tag = 'div' }:
    { className?: string; children: React.ReactNode; as?: 'div' | 'section' | 'article' | 'aside' }) {
    return (
        <Tag className={cn('rounded-2xl border border-solid border-line bg-surface shadow-card', className)}>
            {children}
        </Tag>
    );
}

/** Titre de section dans une page ou une carte. */
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
    return (
        <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="m-0 text-[1.05rem] font-bold text-strong">{children}</h2>
            {action}
        </div>
    );
}

/** État vide illustré : icône, titre, texte et action facultative. */
export function EmptyState({ icon = 'far fa-folder-open', title, description, action }:
    { icon?: string; title: string; description?: string; action?: React.ReactNode }) {
    return (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-14 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
                <i className={cn(icon, 'text-[1.4rem]')} aria-hidden="true" />
            </div>
            <h3 className="m-0 text-[1.05rem] font-bold text-strong">{title}</h3>
            {description && <p className="m-0 mt-1.5 max-w-sm text-[0.92rem] text-muted">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

/* ------------------------------------------------------------------ Éléments */

/** Avatar : photo si disponible, sinon pastille d'initiales à couleur stable. */
export function Avatar({ name, src, size = 40, className }:
    { name: string; src?: string | null; size?: number; className?: string }) {
    if (src) {
        return (
            <SmartImage
                src={src}
                alt={name}
                width={size}
                height={size}
                className={cn('shrink-0 rounded-full object-cover', className)}
                style={{ width: size, height: size }}
            />
        );
    }
    return (
        <div
            aria-hidden="true"
            className={cn('flex shrink-0 items-center justify-center rounded-full font-bold text-white', className)}
            style={{ width: size, height: size, fontSize: Math.round(size * 0.36), backgroundColor: avatarColor(name) }}
        >
            {avatarInitials(name)}
        </div>
    );
}

/** Avatar d'un auteur anonyme : emoji de l'animal de son alias sur une pastille teintée. */
export function AnonAvatar({ name, emoji, size = 40, dark = false, className }:
    { name: string; emoji?: string; size?: number; dark?: boolean; className?: string }) {
    const color = avatarColor(name);
    if (!emoji) return <Avatar name={name} size={size} className={className} />;
    return (
        <span
            aria-hidden="true"
            className={cn('flex shrink-0 items-center justify-center rounded-full leading-none', className)}
            style={{
                width: size, height: size, fontSize: Math.round(size * 0.55),
                backgroundColor: dark ? `${color}33` : `${color}1f`,
                boxShadow: `inset 0 0 0 1.5px ${color}${dark ? '66' : '40'}`,
            }}
        >
            {emoji}
        </span>
    );
}

type BadgeTone = 'primary' | 'neutral' | 'success' | 'danger';
const badgeTones: Record<BadgeTone, string> = {
    primary: 'bg-primary-50 text-primary-700',
    neutral: 'bg-gray-100 text-gray-600',
    success: 'bg-emerald-50 text-emerald-700',
    danger: 'bg-red-50 text-red-600',
};

export function Badge({ tone = 'primary', children, className, title }:
    { tone?: BadgeTone; children: React.ReactNode; className?: string; title?: string }) {
    return (
        <span title={title} className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.72rem] font-bold', badgeTones[tone], className)}>
            {children}
        </span>
    );
}

/** Statistique compacte (valeur + libellé), pour les en-têtes et les profils. */
export function Stat({ value, label, icon }: { value: React.ReactNode; label: string; icon?: string }) {
    return (
        <div className="flex items-center gap-2.5">
            {icon && (
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                    <i className={cn(icon, 'text-[0.9rem]')} aria-hidden="true" />
                </div>
            )}
            <div className="leading-tight">
                <div className="text-[1.05rem] font-extrabold text-strong">{value}</div>
                <div className="text-[0.78rem] text-muted">{label}</div>
            </div>
        </div>
    );
}

/** Champ de sélection stylé (tri, filtres). */
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <select
            {...props}
            className={cn(
                'h-9 cursor-pointer rounded-xl border border-solid border-line bg-surface px-3 text-[0.85rem] font-medium text-body shadow-card',
                'focus-visible:outline-2 focus-visible:outline-primary-500',
                props.className,
            )}
        />
    );
}

/** Onglets segmentés (ex. Tous / Mes feedbacks). */
export function Segmented<T extends string>({ value, onChange, options }:
    { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[] }) {
    return (
        <div role="tablist" className="inline-flex rounded-xl bg-gray-100 p-1">
            {options.map((o) => (
                <button
                    key={o.value}
                    role="tab"
                    type="button"
                    aria-selected={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={cn(
                        'cursor-pointer rounded-lg border-none px-3.5 py-1.5 text-[0.85rem] font-semibold transition-all duration-200',
                        value === o.value ? 'bg-surface text-primary-700 shadow-card' : 'bg-transparent text-muted hover:text-body',
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}
