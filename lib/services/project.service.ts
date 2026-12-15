import { apiClient } from '../api-client';

export interface CreateProjectRequestDTO {
  project_name: string;
  description?: string;
  project_logo?: string;
}

export interface JoinProjectRequestDTO {
  projectName: string;
  creatorId: string;
  code: string;
  /** Vide = identité automatique anonyme attribuée par le serveur. */
  memberPseudo?: string;
}

export interface ProjectResponseDTO {
  project_id: string;
  project_name: string;
  code: string;
  description?: string;
  project_logo?: string;
  creation_date_time: string;
  number_of_members: number;
  creator_id: string;
}

export interface MemberResponseDTO {
  member_id: string;
  member_pseudo: string;
  user_id: string;
  project_id: string;
  /** Vrai si le membre a choisi son pseudo, faux pour une identité automatique (alias animal). */
  custom_pseudo?: boolean;
  /** Nom affiché sur ses feedbacks : pseudo choisi ou alias animal. */
  display_name?: string;
  /** Emoji de l'alias animal (absent pour un pseudo choisi). */
  display_emoji?: string | null;
  user_firstname?: string;
  user_lastname?: string;
  user_email?: string;
}

export interface ProjectDetailResponseDTO extends ProjectResponseDTO {
  creator_name?: string;
  members?: MemberResponseDTO[];
}

const CACHE_KEY = 'yy_projects_cache_v1';

function getCachedProjects(): ProjectResponseDTO[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as ProjectResponseDTO[]) : [];
  } catch {
    return [];
  }
}

function setCachedProjects(projects: ProjectResponseDTO[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CACHE_KEY, JSON.stringify(projects));
}

function upsertCachedProject(project: ProjectResponseDTO) {
  const list = getCachedProjects();
  const idx = list.findIndex(p => p.project_id === project.project_id || p.project_name === project.project_name);
  if (idx >= 0) list[idx] = project; else list.unshift(project);
  setCachedProjects(list);
}

import { fileService } from './file.service';

export const projectService = {
  uploadLogo: async (file: File): Promise<string> => {
    return fileService.uploadFile(file, 'yowyob_feedback', 'projects');
  },

  createProject: async (payload: CreateProjectRequestDTO): Promise<ProjectResponseDTO> => {
    const created = await apiClient.post<ProjectResponseDTO>('/projects', payload);
    upsertCachedProject(created);
    return created;
  },

  getProjectDetailsByName: async (project_name: string): Promise<ProjectDetailResponseDTO> => {
    return apiClient.get<ProjectDetailResponseDTO>(`/projects/${encodeURIComponent(project_name)}`);
  },

  // Liste des projets de l'utilisateur (créés + rejoints)
  getUserProjects: async (): Promise<ProjectResponseDTO[]> => {
    try {
      // Direct call to /dashboard/projects which returns Flux<ProjectResponseDTO>
      const list = await apiClient.get<ProjectResponseDTO[]>('/dashboard/projects');
      setCachedProjects(list);
      return list;
    } catch (err) {
      return getCachedProjects();
    }
  },

  // Rejoindre un projet
  joinProject: async (payload: JoinProjectRequestDTO): Promise<MemberResponseDTO> => {
    const { projectName, creatorId, code, memberPseudo } = payload;
    // Sans pseudo, le serveur attribue une identité automatique anonyme (alias animal)
    const pseudoParam = memberPseudo?.trim() ? `&memberPseudo=${encodeURIComponent(memberPseudo.trim())}` : '';
    const endpoint = `/projects/${encodeURIComponent(projectName)}/members/join?creatorId=${encodeURIComponent(creatorId)}&code=${encodeURIComponent(code)}${pseudoParam}`;
    const result = await apiClient.post<MemberResponseDTO>(endpoint, {});

    if (typeof window !== 'undefined' && result.project_id && result.user_id) {
      localStorage.setItem(`yy_pseudo_${result.project_id}_${result.user_id}`, result.member_pseudo);
    }

    return result;
  },

  // Mettre à jour un projet
  updateProject: async (projectName: string, payload: any): Promise<ProjectResponseDTO> => {
    const updated = await apiClient.patch<ProjectResponseDTO>(`/projects/${encodeURIComponent(projectName)}`, payload);
    upsertCachedProject(updated);
    return updated;
  },

  // Supprimer un projet
  deleteProject: async (projectName: string): Promise<void> => {
    await apiClient.delete(`/projects/${encodeURIComponent(projectName)}`);
    const list = getCachedProjects().filter(p => p.project_name !== projectName);
    setCachedProjects(list);
  },

  // Quitter un projet
  leaveProject: async (projectName: string, creatorId: string): Promise<void> => {
    await apiClient.post(`/projects/${encodeURIComponent(projectName)}/members/leave?creatorId=${encodeURIComponent(creatorId)}`, {});
    const list = getCachedProjects().filter(p => p.project_name !== projectName);
    setCachedProjects(list);
  },

  // Récupérer les membres d'un projet
  getProjectMembers: async (projectName: string): Promise<MemberResponseDTO[]> => {
    return apiClient.get<MemberResponseDTO[]>(`/projects/${encodeURIComponent(projectName)}/members`);
  },

  // Mettre à jour son pseudo dans le projet
  updateMemberPseudo: async (projectName: string, memberId: string, newPseudo: string): Promise<MemberResponseDTO> => {
    return apiClient.patch<MemberResponseDTO>(`/projects/${encodeURIComponent(projectName)}/members/${memberId}?newPseudo=${encodeURIComponent(newPseudo)}`, {});
  }
};