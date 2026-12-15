/**
 * Logique d'affichage des feedbacks, partagée par toutes les pages (fil, projet, page publique, profil).
 *
 * Règle métier : les feedbacks sont ANONYMES. Le serveur ne renvoie ni le compte, ni le pseudo, ni l'id
 * de membre de l'auteur : seulement un alias propre au projet (ex. « Panda Calme » 🐼), stable dans le
 * projet mais différent d'un projet à l'autre, et un indicateur is_mine pour le lecteur connecté.
 */
import type { FeedbackData } from '@/components/FeedbackCard';
import type { FeedbackResponseDTO } from '@/lib/services/feedback.service';

/** Contexte de l'utilisateur connecté, pour savoir ce qu'il a liké et quels feedbacks sont les siens. */
export interface FeedbackViewerContext {
    /** Ids des feedbacks likés par l'utilisateur connecté. */
    likedIds?: Iterable<string>;
    /** Mon pseudo dans chaque projet : project_id -> member_pseudo. */
    myPseudos?: Map<string, string>;
    /** Projets que l'utilisateur peut ouvrir (créés ou rejoints) : project_id. */
    myProjectIds?: Set<string>;
}

const PALETTE = ['#8a2be2', '#e5484d', '#0091ff', '#30a46c', '#f76b15', '#d6409f', '#12a594', '#6e56cf'];

/** Couleur stable dérivée du pseudo : le même pseudo a toujours la même couleur. */
export function avatarColor(seed: string): string {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
    return PALETTE[Math.abs(hash) % PALETTE.length];
}

/** Initiales du pseudo (« alice » -> « AL », « Jean Paul » -> « JP »). */
export function avatarInitials(name: string): string {
    const words = name.trim().split(/[\s._-]+/).filter(Boolean);
    if (words.length === 0) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Date lisible, localisée et tolérante : « il y a 5 min », « hier », « 3 déc. » (fr) /
 * « 5 min ago », « yesterday », « Dec 3 » (en). Chaîne vide si la date est absente ou invalide.
 */
export function formatFeedbackDate(iso?: string | null, locale: string = 'fr', justNow = "à l'instant"): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const diffSec = (date.getTime() - Date.now()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
    const abs = Math.abs(diffSec);
    if (abs < 60) return justNow;
    if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
    if (abs < 7 * 86400) return rtf.format(Math.round(diffSec / 86400), 'day');
    return date.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
    });
}

/** Transforme un feedback de l'API en données d'affichage, sans jamais planter sur un champ manquant. */
export function toFeedbackData(fb: FeedbackResponseDTO, ctx: FeedbackViewerContext = {}): FeedbackData {
    const liked = new Set(ctx.likedIds ?? []);
    const projectId = fb.target_project_id ?? '';
    return {
        id: fb.feedback_id,
        // Alias anonyme propre au projet, calculé par le serveur ; vide = « Membre anonyme » (traduit à l'affichage)
        author: { name: fb.author_alias?.trim() || '', avatar: '', emoji: fb.author_emoji },
        createdAt: fb.feedback_date_time ?? '',
        content: fb.content ?? '',
        likes: fb.number_of_likes ?? 0,
        liked: !!fb.feedback_id && liked.has(fb.feedback_id),
        comments: [],
        commentCount: fb.number_of_comments ?? 0,
        project: {
            id: projectId,
            name: fb.project_name ?? '',
            linkable: !!projectId && !!ctx.myProjectIds?.has(projectId),
        },
        attachments: fb.attachments ?? [],
        canEdit: !!fb.is_mine,
    };
}

/** Transforme et trie une liste (plus récent d'abord), en ignorant les entrées sans identifiant. */
export function toFeedbackList(list: FeedbackResponseDTO[] | null | undefined, ctx: FeedbackViewerContext = {}): FeedbackData[] {
    return (list ?? [])
        .filter((fb) => !!fb?.feedback_id)
        .map((fb) => toFeedbackData(fb, ctx))
        .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
}
