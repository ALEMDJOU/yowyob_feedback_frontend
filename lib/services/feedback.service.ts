import { apiClient } from '../api-client';

export interface FeedbackResponseDTO {
    feedback_id: string;
    feedback_date_time: string;
    content: string;
    attachments: string[];
    target_project_id: string;
    project_name: string;
    project_logo?: string; // Added to display project logo on feedbacks
    /** Alias anonyme de l'auteur, propre au projet (ex. « Panda Calme »). Jamais le compte ni le pseudo. */
    author_alias: string;
    /** Emoji de l'animal de l'alias, utilisé comme avatar. */
    author_emoji?: string;
    /** Vrai si le lecteur connecté est l'auteur (calculé par le serveur à partir du jeton). */
    is_mine?: boolean;
    number_of_likes: number;
    number_of_comments: number;
    /** Fiche YowPlace du projet évalué, si le feedback y est publié. */
    listing_id?: string | null;
}

export interface CreateFeedbackRequestDTO {
    project_id: string;
    /** Ignoré par le serveur : l'auteur est déduit du jeton. */
    member_pseudo?: string;
    content: string;
    attachments: string[];
    /** Lien public du projet évalué : publie le feedback sur YowPlace. */
    project_link?: string;
    /** Catégorie YowPlace (utilisée seulement si le projet n'y est pas encore). */
    listing_category?: string;
    /** Titre YowPlace (utilisé seulement si le projet n'y est pas encore). */
    listing_title?: string;
}

export interface UpdateFeedbackRequestDTO {
    content: string;
    attachments: string[];
}

class FeedbackService {
    async createFeedback(request: CreateFeedbackRequestDTO): Promise<FeedbackResponseDTO> {
        return apiClient.post<FeedbackResponseDTO>('/feedbacks', request);
    }

    async getFeedbackById(feedbackId: string): Promise<FeedbackResponseDTO> {
        return apiClient.get<FeedbackResponseDTO>(`/feedbacks/${feedbackId}`);
    }

    async getFeedbacksByProjectId(projectId: string): Promise<FeedbackResponseDTO[]> {
        if (!projectId) return [];
        try {
            return await apiClient.get<FeedbackResponseDTO[]>(`/feedbacks/project/${projectId}`);
        } catch (error) {
            console.error(`Failed to fetch feedbacks for project ${projectId}`, error);
            return [];
        }
    }

    async getFeedbacksByMemberAndProject(memberPseudo: string, projectId: string): Promise<FeedbackResponseDTO[]> {
        return apiClient.get<FeedbackResponseDTO[]>(`/feedbacks/member/${encodeURIComponent(memberPseudo)}/project/${projectId}`);
    }

    async getFeedbacksByUserProjects(userId: string): Promise<FeedbackResponseDTO[]> {
        return apiClient.get<FeedbackResponseDTO[]>(`/feedbacks/user/${userId}/projects`);
    }

    async updateFeedback(feedbackId: string, request: UpdateFeedbackRequestDTO): Promise<FeedbackResponseDTO> {
        return apiClient.put<FeedbackResponseDTO>(`/feedbacks/${feedbackId}`, request);
    }

    async deleteFeedback(feedbackId: string): Promise<void> {
        return apiClient.delete<void>(`/feedbacks/${feedbackId}`);
    }

    async getAllFeedbacks(): Promise<FeedbackResponseDTO[]> {
        return apiClient.get<FeedbackResponseDTO[]>('/feedbacks/all');

    }
}

export const feedbackService = new FeedbackService();
