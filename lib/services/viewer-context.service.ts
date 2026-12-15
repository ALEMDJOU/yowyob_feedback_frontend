import { jwtService } from './jwt.service';
import { userService } from './user.service';
import { projectService } from './project.service';
import { likeService } from './like.service';
import type { FeedbackViewerContext } from '../feedback-display';
import type { ProjectResponseDTO, UserResponseDTO } from '../types/api';

/** Identité publique de l'utilisateur dans un projet : pseudo choisi ou alias animal. */
export interface ProjectIdentity { name: string; emoji?: string | null; custom: boolean; }

export interface ViewerContext extends Required<FeedbackViewerContext> {
    user: UserResponseDTO | null;
    /** project_id -> identité affichée sur mes feedbacks dans ce projet. */
    myIdentities: Map<string, ProjectIdentity>;
    projects: ProjectResponseDTO[];
    likedIds: Set<string>;
}

const EMPTY: ViewerContext = {
    user: null,
    projects: [],
    likedIds: new Set(),
    myPseudos: new Map(),
    myIdentities: new Map(),
    myProjectIds: new Set(),
};

const CACHE_MS = 30_000;
let cached: { token: string; at: number; promise: Promise<ViewerContext> } | null = null;

async function load(): Promise<ViewerContext> {
    const user = await userService.getCurrentUser().catch(() => null);
    if (!user) return EMPTY;

    const [projects, likes] = await Promise.all([
        projectService.getUserProjects().catch(() => [] as ProjectResponseDTO[]),
        likeService.getLikesByUser(user.user_id).catch(() => []),
    ]);

    // Mon pseudo dans chaque projet. Le backend ne renvoie à un simple membre que sa propre fiche
    // (anonymat), et au créateur la liste complète : on garde uniquement la fiche de l'utilisateur.
    const myPseudos = new Map<string, string>();
    const myIdentities = new Map<string, ProjectIdentity>();
    await Promise.all(projects.map(async (p) => {
        const details = await projectService.getProjectDetailsByName(p.project_name).catch(() => null);
        const mine = details?.members?.find((m) => m.user_id === user.user_id);
        if (mine) {
            myPseudos.set(p.project_id, mine.member_pseudo);
            myIdentities.set(p.project_id, {
                name: mine.display_name || mine.member_pseudo,
                emoji: mine.display_emoji,
                custom: !!mine.custom_pseudo,
            });
        }
    }));

    return {
        user,
        projects,
        likedIds: new Set(likes.map((l) => l.feedback_id)),
        myPseudos,
        myIdentities,
        myProjectIds: new Set(projects.map((p) => p.project_id)),
    };
}

export const viewerContextService = {
    /** Contexte de l'utilisateur connecté (mis en cache 30 s, invalidé si le jeton change). */
    get(): Promise<ViewerContext> {
        const token = jwtService.getToken();
        if (!token) return Promise.resolve(EMPTY);
        if (cached && cached.token === token && Date.now() - cached.at < CACHE_MS) return cached.promise;
        cached = { token, at: Date.now(), promise: load() };
        return cached.promise;
    },

    /** À appeler après avoir rejoint / quitté / créé un projet. */
    invalidate(): void {
        cached = null;
    },
};
