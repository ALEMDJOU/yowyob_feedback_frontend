import { feedbackService, FeedbackResponseDTO } from './feedback.service';
import { subscriptionService } from './subscription.service';
import type { ProjectResponseDTO } from '../types/api';

export interface GlobalFeed {
    feedbacks: FeedbackResponseDTO[];
    /** Ids des comptes suivis par l'utilisateur connecté. */
    followingIds: Set<string>;
}

export const feedService = {
    /**
     * Fil de l'utilisateur : feedbacks des projets dont il est membre ou créateur,
     * plus ceux des projets créés par les comptes qu'il suit. Les feedbacks restent anonymes :
     * aucune information sur l'auteur n'est reconstituée ici.
     *
     * @param myProjects projets de l'utilisateur (déjà chargés par le contexte du lecteur)
     */
    getGlobalFeed: async (myProjects: ProjectResponseDTO[]): Promise<GlobalFeed> => {
        const following = await subscriptionService.getFollowing(0, 100).catch(() => ({ content: [] as any[] }));
        const followingIds = new Set<string>(following.content.map((p: any) => p.userId).filter(Boolean));

        // Une requête par créateur (projets rejoints + comptes suivis), sans doublon
        const creatorIds = new Set<string>([
            ...myProjects.map((p) => p.creator_id),
            ...followingIds,
        ]);
        const results = await Promise.allSettled(
            Array.from(creatorIds).map((id) => feedbackService.getFeedbacksByUserProjects(id)),
        );

        // Un même feedback peut arriver par deux chemins : on dédoublonne par id
        const byId = new Map<string, FeedbackResponseDTO>();
        results.forEach((r) => {
            if (r.status === 'fulfilled') r.value.forEach((fb) => fb?.feedback_id && byId.set(fb.feedback_id, fb));
        });

        return { feedbacks: Array.from(byId.values()), followingIds };
    },
};
