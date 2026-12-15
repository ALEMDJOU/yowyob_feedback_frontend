'use client';

import { useCallback, useState } from 'react';
import { subscriptionService } from '@/lib/services/subscription.service';
import { useToast } from '@/components/ToastProvider';
import { useTranslation } from '@/components/I18nProvider';

/** Ids des comptes suivis par l'utilisateur connecté. */
export async function fetchFollowingIds(): Promise<Set<string>> {
    const following = await subscriptionService.getFollowing(0, 200).catch(() => ({ content: [] as any[] }));
    return new Set<string>(following.content.map((p: any) => p.userId).filter(Boolean));
}

/**
 * État « suivi / non suivi » des comptes, partagé par le fil et l'annuaire.
 * Les mises à jour sont optimistes au niveau du bouton (état « busy » pendant l'appel).
 */
export function useFollow() {
    const { showToast } = useToast();
    const { t } = useTranslation();
    const [following, setFollowing] = useState<Set<string>>(new Set());
    const [busy, setBusy] = useState<Set<string>>(new Set());

    const mark = (setter: typeof setFollowing, id: string, on: boolean) =>
        setter((prev) => {
            const next = new Set(prev);
            if (on) next.add(id); else next.delete(id);
            return next;
        });

    const follow = useCallback(async (id: string) => {
        if (busy.has(id)) return;
        mark(setBusy, id, true);
        try {
            await subscriptionService.subscribe(id);
            mark(setFollowing, id, true);
        } catch (err: any) {
            // 409 : déjà abonné, on aligne simplement l'interface
            if (err?.status === 409) mark(setFollowing, id, true);
            else showToast(err?.message || t('feed.subscribeError'), 'error');
        } finally {
            mark(setBusy, id, false);
        }
    }, [busy, showToast, t]);

    const unfollow = useCallback(async (id: string) => {
        if (busy.has(id)) return;
        mark(setBusy, id, true);
        try {
            await subscriptionService.unsubscribe(id);
            mark(setFollowing, id, false);
        } catch (err: any) {
            showToast(err?.message || t('feed.unsubscribeError'), 'error');
        } finally {
            mark(setBusy, id, false);
        }
    }, [busy, showToast, t]);

    return { following, setFollowing, busy, follow, unfollow, isFollowing: (id: string) => following.has(id), isBusy: (id: string) => busy.has(id) };
}
