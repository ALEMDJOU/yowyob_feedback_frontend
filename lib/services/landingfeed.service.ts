import { apiClient } from '../api-client';
import { FeedbackResponseDTO } from './feedback.service';

export const landingfeedService = {
    /**
     * Tous les feedbacks publics (GET /feedbacks/all, route sans authentification).
     * Les feedbacks sont anonymes : rien n'est ajouté sur l'auteur. Les erreurs remontent à l'appelant,
     * qui peut ainsi afficher un état d'erreur plutôt qu'une liste vide trompeuse.
     */
    getAllFeedbacks: async (): Promise<FeedbackResponseDTO[]> => {
        const feedbacks = await apiClient.get<FeedbackResponseDTO[]>('/feedbacks/all');
        return Array.isArray(feedbacks) ? feedbacks : [];
    },
};
