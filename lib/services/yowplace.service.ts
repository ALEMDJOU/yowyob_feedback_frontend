import { apiClient } from '../api-client';
import type { FeedbackResponseDTO } from './feedback.service';

/** Catégories de YowPlace (identiques à l'énumération du backend). */
export const YOWPLACE_CATEGORIES = [
    'WEB', 'MOBILE', 'SAAS', 'ECOMMERCE', 'EDUCATION', 'FINANCE', 'HEALTH', 'GAME', 'OPEN_SOURCE', 'OTHER',
] as const;
export type YowPlaceCategory = (typeof YOWPLACE_CATEGORIES)[number];

export const YOWPLACE_CATEGORY_ICONS: Record<YowPlaceCategory, string> = {
    WEB: 'fas fa-globe',
    MOBILE: 'fas fa-mobile-screen',
    SAAS: 'fas fa-cloud',
    ECOMMERCE: 'fas fa-cart-shopping',
    EDUCATION: 'fas fa-graduation-cap',
    FINANCE: 'fas fa-coins',
    HEALTH: 'fas fa-heart-pulse',
    GAME: 'fas fa-gamepad',
    OPEN_SOURCE: 'fab fa-github',
    OTHER: 'fas fa-shapes',
};

export type YowPlaceSort = 'recent' | 'popular' | 'likes' | 'new' | 'name';

export interface YowPlaceListingDTO {
    listing_id: string;
    url: string;
    host: string;
    title: string;
    category: YowPlaceCategory;
    created_at: string;
    feedback_count: number;
    total_likes: number;
    total_comments: number;
    last_feedback_at: string | null;
    latest_excerpt: string | null;
}

export interface YowPlacePageDTO {
    items: YowPlaceListingDTO[];
    total: number;
    page: number;
    size: number;
    category_counts: Record<YowPlaceCategory, number>;
}

export interface YowPlaceDetailDTO {
    listing: YowPlaceListingDTO;
    feedbacks: FeedbackResponseDTO[];
}

export interface YowPlaceLinkCheckDTO {
    valid: boolean;
    url: string | null;
    host: string | null;
    /** Fiche existante : le projet est déjà sur YowPlace, le feedback y sera ajouté. */
    listing: YowPlaceListingDTO | null;
}

export interface YowPlaceSearchParams {
    search?: string;
    category?: YowPlaceCategory | 'ALL';
    sort?: YowPlaceSort;
    page?: number;
    size?: number;
}

class YowPlaceService {
    search(params: YowPlaceSearchParams = {}): Promise<YowPlacePageDTO> {
        const query = new URLSearchParams();
        if (params.search?.trim()) query.set('search', params.search.trim());
        if (params.category && params.category !== 'ALL') query.set('category', params.category);
        query.set('sort', params.sort ?? 'recent');
        query.set('page', String(params.page ?? 0));
        query.set('size', String(params.size ?? 12));
        return apiClient.get<YowPlacePageDTO>(`/yowplace?${query.toString()}`);
    }

    getListing(listingId: string): Promise<YowPlaceDetailDTO> {
        return apiClient.get<YowPlaceDetailDTO>(`/yowplace/${encodeURIComponent(listingId)}`);
    }

    checkLink(url: string): Promise<YowPlaceLinkCheckDTO> {
        return apiClient.get<YowPlaceLinkCheckDTO>(`/yowplace/check?url=${encodeURIComponent(url)}`);
    }
}

export const yowplaceService = new YowPlaceService();
