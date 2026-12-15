'use client';

import React, { useEffect, useState } from 'react';
import Image, { type ImageProps } from 'next/image';

/** Image affichée si l'image demandée est absente ou ne se charge pas. */
export const DEFAULT_AVATAR = '/images/porw.jpg';

// Hôtes autorisés pour l'optimiseur Next.js (doivent correspondre à images.remotePatterns de next.config.ts)
const OPTIMIZED_HOSTS = new Set<string>(['rwjlcxbvpoozggzkjfmi.supabase.co']);
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (supabaseUrl) {
    try { OPTIMIZED_HOSTS.add(new URL(supabaseUrl).hostname); } catch { /* URL invalide : ignorée */ }
}

/** true si Next.js peut redimensionner/convertir l'image (fichier local ou hôte autorisé). */
function canOptimize(src: string): boolean {
    if (src.startsWith('/')) return true;
    if (src.startsWith('blob:') || src.startsWith('data:')) return false;
    try {
        return OPTIMIZED_HOSTS.has(new URL(src).hostname);
    } catch {
        return false;
    }
}

type SmartImageProps = Omit<ImageProps, 'src'> & {
    src?: string | null;
    /** Image de remplacement en cas d'absence ou d'erreur. */
    fallbackSrc?: string;
};

/**
 * next/image avec deux garde-fous :
 *  - les URL d'hôtes non déclarés (ou blob:/data:) sont affichées sans optimisation
 *    au lieu de faire planter la page ;
 *  - une image cassée est remplacée par fallbackSrc.
 * Le chargement reste différé (lazy) sauf si `priority` est passé.
 */
export default function SmartImage({ src, fallbackSrc = DEFAULT_AVATAR, alt, ...props }: SmartImageProps) {
    const [failed, setFailed] = useState(false);
    // Nouvelle source : on retente le chargement
    useEffect(() => setFailed(false), [src]);
    const finalSrc = !src || failed ? fallbackSrc : src;

    return (
        <Image
            {...props}
            src={finalSrc}
            alt={alt}
            unoptimized={props.unoptimized ?? !canOptimize(finalSrc)}
            onError={() => setFailed(true)}
        />
    );
}
