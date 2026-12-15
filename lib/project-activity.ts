/**
 * Suivi local des visites de projet : sert à compter les feedbacks publiés depuis la dernière visite.
 * Stocké dans localStorage (préférence propre à ce navigateur) ; sans stockage, rien n'est compté comme nouveau.
 */
const key = (userId: string, projectId: string) => `yy_last_visit_${userId}_${projectId}`;

export function getLastVisit(userId: string, projectId: string): number | null {
    try {
        const v = localStorage.getItem(key(userId, projectId));
        return v ? Number(v) : null;
    } catch {
        return null;
    }
}

export function markVisited(userId: string, projectId: string): void {
    try {
        localStorage.setItem(key(userId, projectId), String(Date.now()));
    } catch {
        /* stockage indisponible : ignoré */
    }
}
