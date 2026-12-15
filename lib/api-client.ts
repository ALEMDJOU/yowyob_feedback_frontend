import { ApiError } from './types/api';

// IMPORTANT : On utilise le chemin local défini dans next.config.ts
const BASE_URL = '/api/v1';
const TOKEN_KEY = 'yowyob_token';

/** Jeton expiré ou invalide : on l'efface et on renvoie vers la connexion (sauf depuis les pages d'auth). */
function handleUnauthorized(endpoint: string, hadToken: boolean) {
    if (typeof window === 'undefined' || !hadToken || endpoint.startsWith('/auth/')) return;
    localStorage.removeItem(TOKEN_KEY);
    if (!window.location.pathname.startsWith('/auth')) {
        const next = encodeURIComponent(window.location.pathname);
        window.location.href = `/auth/login?expired=1&next=${next}`;
    }
}

/** Construit un message lisible à partir de la réponse d'erreur du backend (ErrorResponse). */
function buildErrorMessage(data: any): string {
    const base = data?.message || data?.error || 'Une erreur inattendue est survenue';
    const fields = data?.validation_errors;
    if (fields && typeof fields === 'object' && Object.keys(fields).length > 0) {
        const details = Object.entries(fields).map(([field, msg]) => `${field} : ${msg}`).join(' ; ');
        return `${base} (${details})`;
    }
    return base;
}

class ApiClient {
    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;

        const headers: HeadersInit = {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        };

        const config: RequestInit = {
            ...options,
            headers,
        };

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, config);

            // Handle 204 No Content
            if (response.status === 204) return {} as T;

            // Check if response has content
            const contentType = response.headers.get('content-type');
            const hasJsonContent = contentType?.includes('application/json');

            // Get response text first to check if it's empty
            const text = await response.text();

            // Parse JSON only if we have content
            let data: any = {};
            if (text && hasJsonContent) {
                try {
                    data = JSON.parse(text);
                } catch (parseError) {
                    console.error('JSON parse error:', parseError, 'Response text:', text);
                    if (!response.ok) {
                        throw {
                            message: 'Erreur de format de réponse du serveur',
                            status: response.status
                        } as ApiError;
                    }
                    // If response is OK but JSON is invalid, return empty object
                    return {} as T;
                }
            }

            if (!response.ok) {
                if (response.status === 401) handleUnauthorized(endpoint, !!token);
                const error: ApiError = {
                    message: buildErrorMessage(data),
                    status: response.status,
                    validation_errors: data?.validation_errors,
                };
                if (process.env.NODE_ENV !== 'production') {
                    console.warn(`API ${config.method} ${endpoint} -> ${response.status}`, data);
                }
                throw error;
            }

            return data as T;
        } catch (err: any) {
            if (err.status) throw err;
            throw {
                message: err.message || 'Erreur de connexion au serveur',
                status: 500
            } as ApiError;
        }
    }

    get<T>(endpoint: string, options?: RequestInit): Promise<T> {
        return this.request<T>(endpoint, { ...options, method: 'GET' });
    }

    post<T>(endpoint: string, body: any, options?: RequestInit): Promise<T> {
        return this.request<T>(endpoint, {
            ...options,
            method: 'POST',
            body: JSON.stringify(body),
        });
    }

    put<T>(endpoint: string, body: any, options?: RequestInit): Promise<T> {
        return this.request<T>(endpoint, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(body),
        });
    }

    patch<T>(endpoint: string, body: any, options?: RequestInit): Promise<T> {
        return this.request<T>(endpoint, {
            ...options,
            method: 'PATCH',
            body: JSON.stringify(body),
        });
    }

    delete<T>(endpoint: string, options?: RequestInit): Promise<T> {
        return this.request<T>(endpoint, { ...options, method: 'DELETE' });
    }
}

export const apiClient = new ApiClient();