'use client';

import { viewerContextService } from '@/lib/services/viewer-context.service';
import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from '@/components/I18nProvider';
import Link from 'next/link';
import { projectService, ProjectResponseDTO } from '@/lib/services/project.service';
import { feedbackService } from '@/lib/services/feedback.service';
import { formatFeedbackDate } from '@/lib/feedback-display';
import { getLastVisit } from '@/lib/project-activity';
import { useToast } from '@/components/ToastProvider';
import ConfirmationModal from '@/components/ConfirmationModal';
import SmartImage, { DEFAULT_AVATAR } from '@/components/SmartImage';

interface Project {
    id: string;
    name: string;
    description: string;
    avatar: string;
    membersCount: number;
    lastActivity: string;
    /** Date ISO du dernier feedback (ou de création du projet s'il n'y en a pas) : sert au tri. */
    lastActivityAt: string;
    feedbackCount: number;
    /** Feedbacks publiés depuis ma dernière visite du projet. */
    unread: number;
    /** Mon pseudo (sert aux actions sur ma fiche de membre). */
    myPseudo?: string;
    /** Mon identité affichée sur mes feedbacks : alias animal ou pseudo choisi. */
    myIdentity?: { name: string; emoji?: string | null; custom: boolean };
    role: 'admin' | 'invite';
    creatorUsername: string; // Username du créateur du groupe
    creatorId: string; // ID du créateur pour quitter le projet
}

export default function ProjectsPage() {
    const { t } = useTranslation();
    const [projects, setProjects] = useState<Project[]>([]);
    const [showMenu, setShowMenu] = useState(false);
    const [activeProjectMenu, setActiveProjectMenu] = useState<string | null>(null);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [editData, setEditData] = useState({ name: '', description: '' });
    const [isPseudoModalOpen, setIsPseudoModalOpen] = useState(false);
    const [newPseudo, setNewPseudo] = useState('');
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const { showToast } = useToast();
    const menuRef = useRef<HTMLDivElement>(null);
    const projectMenuRef = useRef<HTMLDivElement>(null);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowMenu(false);
            }
            if (projectMenuRef.current && !projectMenuRef.current.contains(event.target as Node)) {
                setActiveProjectMenu(null);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const loadProjects = async () => {
        try {
            viewerContextService.invalidate();
            const viewer = await viewerContextService.get();
            const me = viewer.user;
            setCurrentUser(me);

            // Statistiques de chaque projet à partir de ses feedbacks (chargés en parallèle)
            const mapped: Project[] = await Promise.all(viewer.projects.map(async (p: ProjectResponseDTO) => {
                const fbs = await feedbackService.getFeedbacksByProjectId(p.project_id).catch(() => []);
                const dates = fbs.map(f => Date.parse(f.feedback_date_time)).filter(t => !Number.isNaN(t));
                const last = dates.length ? Math.max(...dates) : null;
                const lastVisit = me ? getLastVisit(me.user_id, p.project_id) : null;
                const lastActivityAt = last ? new Date(last).toISOString() : p.creation_date_time;
                return {
                    id: p.project_name,
                    name: p.project_name,
                    description: p.description || '',
                    avatar: p.project_logo || DEFAULT_AVATAR,
                    membersCount: p.number_of_members ?? 0,
                    lastActivity: last ? `Dernier feedback ${formatFeedbackDate(lastActivityAt)}` : 'Aucun feedback',
                    lastActivityAt,
                    feedbackCount: fbs.length,
                    unread: lastVisit === null ? 0 : dates.filter(t => t > lastVisit).length,
                    myPseudo: viewer.myPseudos.get(p.project_id),
                    myIdentity: viewer.myIdentities.get(p.project_id),
                    role: p.creator_id === me?.user_id ? 'admin' : 'invite',
                    creatorUsername: '',
                    creatorId: p.creator_id,
                };
            }));
            // Projets les plus actifs en premier
            mapped.sort((x, y) => (Date.parse(y.lastActivityAt) || 0) - (Date.parse(x.lastActivityAt) || 0));
            setProjects(mapped);
        } catch (e) {
            console.error("Failed to load user projects", e);
            setProjects([]);
        }
    };

    useEffect(() => {
        loadProjects();
    }, []);

    const handleDeleteProject = async () => {
        if (!selectedProject) return;
        setIsActionLoading(true);
        try {
            viewerContextService.invalidate();
            await projectService.deleteProject(selectedProject.name);
            showToast("Projet supprimé avec succès", "success");
            setProjects(prev => prev.filter(p => p.id !== selectedProject.id));
            setIsDeleteDialogOpen(false);
        } catch (error: any) {
            showToast(error.message || "Erreur lors de la suppression", "error");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleLeaveProject = async () => {
        if (!selectedProject) return;
        setIsActionLoading(true);
        try {
            viewerContextService.invalidate();
            await projectService.leaveProject(selectedProject.name, selectedProject.creatorId);
            showToast("Vous avez quitté le projet", "success");
            setProjects(prev => prev.filter(p => p.id !== selectedProject.id));
            setIsLeaveDialogOpen(false);
        } catch (error: any) {
            showToast(error.message || "Erreur lors de l'action", "error");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleUpdateProject = async () => {
        if (!selectedProject) return;
        setIsActionLoading(true);
        try {
            await projectService.updateProject(selectedProject.name, {
                project_name: editData.name,
                description: editData.description
            });
            showToast("Projet mis à jour", "success");
            loadProjects();
            setIsEditModalOpen(false);
        } catch (error: any) {
            showToast(error.message || "Erreur lors de la mise à jour", "error");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleUpdatePseudo = async () => {
        if (!selectedProject || !currentUser) return;
        setIsActionLoading(true);
        try {
            // 1. Récupérer les membres pour trouver le memberId de l'utilisateur courant
            const members = await projectService.getProjectMembers(selectedProject.name);
            const myMember = members.find(m => m.user_id === currentUser.user_id);

            if (!myMember) {
                throw new Error("Impossible de récupérer vos informations de membre dans ce projet.");
            }

            // 2. Mettre à jour le pseudo
            await projectService.updateMemberPseudo(selectedProject.name, myMember.member_id, newPseudo);
            showToast("Pseudo mis à jour avec succès", "success");
            setIsPseudoModalOpen(false);
            setNewPseudo('');
        } catch (error: any) {
            showToast(error.message || "Erreur lors de la mise à jour du pseudo", "error");
        } finally {
            setIsActionLoading(false);
        }
    };

    return (
        <>

            <header className="flex justify-between items-center mb-6 pb-4 border-b border-solid border-b-[#E5E7EB] flex-wrap gap-4">
                <div className="flex items-center gap-3">
                    <i className="fas fa-layer-group text-[#7C3AED] text-[1.5rem]"></i>
                    <h1 className="text-[#1F2937] text-[1.75rem] m-0 font-bold">{t('sidebar.projects')}</h1>
                </div>

                <div className="relative" ref={menuRef}>
                    <button className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border-none bg-brand px-5 text-[0.95rem] font-semibold text-white shadow-[0_8px_24px_-6px_rgba(106,27,154,0.4)] transition-all duration-200 hover:bg-brand-dark active:translate-y-px"
                        onClick={() => setShowMenu(!showMenu)}
                        aria-haspopup="menu"
                        aria-expanded={showMenu}
                    >
                        <i className="fas fa-plus"></i>
                        Nouveau projet
                        <i className={`fas fa-chevron-down text-[0.7rem] transition-transform duration-200 ${showMenu ? 'rotate-180' : ''}`}></i>
                    </button>

                    {showMenu && (
                        <div className="absolute right-0 top-13 bg-white min-w-55 shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-2px_rgba(0,0,0,0.05)] rounded-[10px] py-2 px-0 z-[100] border border-solid border-[#E5E7EB] animate-fade-in">
                            <Link className="no-underline flex items-center py-3 px-4 text-[#1F2937] [transition:background-color_0.2s] cursor-pointer text-[0.95rem] font-medium hover:bg-[#F3F4F6]"
                                href="/dashboard/project/create"
                            >
                                <i className="fas fa-plus-circle mr-3 text-[#7C3AED] w-4 text-center"></i>
                                Créer un projet
                            </Link>
                            <Link className="no-underline flex items-center py-3 px-4 text-[#1F2937] [transition:background-color_0.2s] cursor-pointer text-[0.95rem] font-medium hover:bg-[#F3F4F6]"
                                href="/dashboard/project/join"
                            >
                                <i className="fas fa-user-plus mr-3 text-[#7C3AED] w-4 text-center"></i>
                                Rejoindre un projet
                            </Link>
                        </div>
                    )}
                </div>
            </header>

            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-5 p-2">
                <ConfirmationModal
                    isOpen={isDeleteDialogOpen}
                    title="Supprimer le projet"
                    message={`Êtes-vous sûr de vouloir supprimer définitivement le projet "${selectedProject?.name}" ?`}
                    onConfirm={handleDeleteProject}
                    onCancel={() => setIsDeleteDialogOpen(false)}
                    confirmText={isActionLoading ? "Suppression..." : "Oui, supprimer"}
                    cancelText="Annuler"
                    isDangerous={true}
                />

                <ConfirmationModal
                    isOpen={isLeaveDialogOpen}
                    title="Quitter le projet"
                    message={`Voulez-vous vraiment quitter le projet "${selectedProject?.name}" ?`}
                    onConfirm={handleLeaveProject}
                    onCancel={() => setIsLeaveDialogOpen(false)}
                    confirmText={isActionLoading ? "Départ..." : "Oui, quitter"}
                    cancelText="Annuler"
                    isDangerous={true}
                />

                {/* Modal d'édition simplifié */}
                {isEditModalOpen && (
                    <div className="fixed top-0 left-0 right-0 bottom-0 bg-[rgba(0,0,0,0.5)] flex items-center justify-center z-[1000]">
                        <div className="bg-white p-7.5 rounded-2xl w-100 max-w-[90%] shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]">
                            <h2 className="mb-5 text-[1.25rem]">Modifier le projet</h2>
                            <div className="mb-[15px]">
                                <label className="block mb-[5px] text-[0.9rem] font-semibold">Nom du projet</label>
                                <input className="w-full p-2.5 rounded-lg border border-solid border-[#E5E7EB]"
                                    type="text"
                                    value={editData.name}
                                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                                />
                            </div>
                            <div className="mb-[25px]">
                                <label className="block mb-[5px] text-[0.9rem] font-semibold">Description</label>
                                <textarea className="w-full p-2.5 rounded-lg border border-solid border-[#E5E7EB] min-h-20"
                                    value={editData.description}
                                    onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                                />
                            </div>
                            <div className="flex gap-2.5 justify-end">
                                <button className="py-2.5 px-4 rounded-lg border border-solid border-[#E5E7EB] bg-white"
                                    onClick={() => setIsEditModalOpen(false)}
                                >
                                    Annuler
                                </button>
                                <button className="py-2.5 px-4 rounded-lg border-none bg-[#7C3AED] text-white font-semibold disabled:opacity-70"
                                    onClick={handleUpdateProject}
                                    disabled={isActionLoading}
                                >
                                    {isActionLoading ? 'Enregistrement...' : 'Enregistrer'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal Changement de Pseudo */}
                {isPseudoModalOpen && (
                    <div className="fixed top-0 left-0 right-0 bottom-0 bg-[rgba(0,0,0,0.5)] flex items-center justify-center z-[1000]">
                        <div className="bg-white p-7.5 rounded-2xl w-100 max-w-[90%] shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]">
                            <h2 className="mb-5 text-[1.25rem]">Changer mon pseudo</h2>
                            <p className="mb-5 text-[#6B7280] text-[0.9rem]">
                                Ce pseudo sera visible par les autres membres du projet <strong>{selectedProject?.name}</strong>.
                            </p>
                            <div className="mb-[25px]">
                                <label className="block mb-[5px] text-[0.9rem] font-semibold">Nouveau pseudo</label>
                                <input className="w-full p-2.5 rounded-lg border border-solid border-[#E5E7EB]"
                                    type="text"
                                    value={newPseudo}
                                    onChange={(e) => setNewPseudo(e.target.value)}
                                    placeholder="Entrez votre nouveau pseudo"
                                />
                            </div>
                            <div className="flex gap-2.5 justify-end">
                                <button className="py-2.5 px-4 rounded-lg border border-solid border-[#E5E7EB] bg-white"
                                    onClick={() => setIsPseudoModalOpen(false)}
                                >
                                    Annuler
                                </button>
                                <button className="py-2.5 px-4 rounded-lg border-none bg-[#7C3AED] text-white font-semibold disabled:opacity-70"
                                    onClick={handleUpdatePseudo}
                                    disabled={isActionLoading || !newPseudo.trim()}
                                >
                                    {isActionLoading ? 'Enregistrement...' : 'Enregistrer'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {projects.map((project) => (
                    <Link className="no-underline" key={project.id} href={`/dashboard/project/${encodeURIComponent(project.name)}`}>
                        <div className="h-full bg-white hover:-translate-y-0.5 hover:shadow-[0_10px_20px_rgba(0,0,0,0.08)] rounded-xl p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_0_rgba(0,0,0,0.06)] border border-solid border-[#E5E7EB] transition-all duration-200 cursor-pointer flex flex-col gap-4 relative hover:shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-2px_rgba(0,0,0,0.05)] hover:[transform:translateY(-2px)]"
                        >
                            {/* Badge admin/invite */}
                            {project.role === 'admin' && (
                                <div className="absolute top-3 right-3 bg-[#7C3AED] text-white py-1 px-2.5 rounded-md text-[0.7rem] font-semibold uppercase">
                                    Admin
                                </div>
                            )}

                            {/* Menu 3 points verticaux */}
                            <div className="absolute top-10 right-3 z-[10]"
                                ref={activeProjectMenu === project.id ? projectMenuRef : null}
                            >
                                <button className="bg-transparent border-none text-[#6B7280] cursor-pointer p-1.5 rounded-full flex items-center justify-center hover:bg-[#F3F4F6]"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setActiveProjectMenu(activeProjectMenu === project.id ? null : project.id);
                                    }}
                                >
                                    <i className="fas fa-ellipsis-v"></i>
                                </button>

                                {activeProjectMenu === project.id && (
                                    <div className="absolute right-0 top-full bg-white rounded-lg shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1)] border border-solid border-[#E5E7EB] min-w-40 p-1 z-[20]">
                                        {project.role === 'admin' ? (
                                            <>
                                                <button className="w-full text-left py-2.5 px-3 rounded-md border-none bg-transparent flex items-center gap-2 cursor-pointer text-[0.9rem] text-[#1F2937] hover:bg-[#F3F4F6]"
                                                    onClick={(e) => {
                                                        e.preventDefault(); e.stopPropagation();
                                                        setSelectedProject(project);
                                                        setEditData({ name: project.name, description: project.description });
                                                        setIsEditModalOpen(true);
                                                        setActiveProjectMenu(null);
                                                    }}
                                                >
                                                    <i className="fas fa-edit text-[#4B5563]"></i> Modifier
                                                </button>
                                                <button className="w-full text-left py-2.5 px-3 rounded-md border-none bg-transparent flex items-center gap-2 cursor-pointer text-[0.9rem] text-[#EF4444] hover:bg-[#FEF2F2]"
                                                    onClick={(e) => {
                                                        e.preventDefault(); e.stopPropagation();
                                                        setSelectedProject(project);
                                                        setIsDeleteDialogOpen(true);
                                                        setActiveProjectMenu(null);
                                                    }}
                                                >
                                                    <i className="fas fa-trash-alt"></i> Supprimer
                                                </button>
                                                <button className="w-full text-left py-2.5 px-3 rounded-md border-none bg-transparent flex items-center gap-2 cursor-pointer text-[0.9rem] text-[#1F2937] hover:bg-[#F3F4F6]"
                                                    onClick={(e) => {
                                                        e.preventDefault(); e.stopPropagation();
                                                        setSelectedProject(project);
                                                        setNewPseudo('');
                                                        setIsPseudoModalOpen(true);
                                                        setActiveProjectMenu(null);
                                                    }}
                                                >
                                                    <i className="fas fa-user-edit text-[#4B5563]"></i> Changer mon pseudo
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button className="w-full text-left py-2.5 px-3 rounded-md border-none bg-transparent flex items-center gap-2 cursor-pointer text-[0.9rem] text-[#1F2937] hover:bg-[#F3F4F6]"
                                                    onClick={(e) => {
                                                        e.preventDefault(); e.stopPropagation();
                                                        setSelectedProject(project);
                                                        setNewPseudo('');
                                                        setIsPseudoModalOpen(true);
                                                        setActiveProjectMenu(null);
                                                    }}
                                                >
                                                    <i className="fas fa-user-edit text-[#4B5563]"></i> Changer mon pseudo
                                                </button>
                                                <button className="w-full text-left py-2.5 px-3 rounded-md border-none bg-transparent flex items-center gap-2 cursor-pointer text-[0.9rem] text-[#EF4444] hover:bg-[#FEF2F2]"
                                                    onClick={(e) => {
                                                        e.preventDefault(); e.stopPropagation();
                                                        setSelectedProject(project);
                                                        setIsLeaveDialogOpen(true);
                                                        setActiveProjectMenu(null);
                                                    }}
                                                >
                                                    <i className="fas fa-sign-out-alt"></i> Quitter le groupe
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Header avec avatar et nom */}
                            <div className="flex items-center gap-3.5">
                                <SmartImage className="size-15 shrink-0 rounded-xl border-2 border-solid border-[#E5E7EB] object-cover"
                                    src={project.avatar}
                                    alt={project.name}
                                    width={60}
                                    height={60}
                                />
                                <div className="flex-1 min-w-0">
                                    <h3 className="m-0 text-[#1F2937] text-[1.1rem] font-bold overflow-hidden text-ellipsis whitespace-nowrap">
                                        {project.name}
                                    </h3>
                                    <p className="mt-1 mb-0 mx-0 text-[#6B7280] text-[0.85rem] flex flex-wrap items-center gap-x-3 gap-y-1">
                                        <span className="flex items-center gap-1.5">
                                            <i className="fas fa-users text-[0.8rem]"></i>
                                            {project.membersCount} membre{project.membersCount > 1 ? 's' : ''}
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <i className="far fa-comment-dots text-[0.8rem]"></i>
                                            {project.feedbackCount} feedback{project.feedbackCount > 1 ? 's' : ''}
                                        </span>
                                    </p>
                                    {project.myIdentity && (
                                        <p className="mt-1 mb-0 flex items-center gap-1 text-[0.78rem] text-[#9CA3AF]" title={project.myIdentity.custom ? 'Pseudo choisi' : 'Identité anonyme automatique'}>
                                            {project.myIdentity.custom ? 'Votre pseudo' : 'Votre identité'} :
                                            <span className="font-semibold text-brand">{project.myIdentity.emoji ? `${project.myIdentity.emoji} ` : ''}{project.myIdentity.name}</span>
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Description */}
                            <p className="text-[#6B7280] text-[0.9rem] m-0 leading-[1.5] overflow-hidden [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] text-ellipsis">
                                {project.description}
                            </p>

                            {/* Footer avec activité et notifications */}
                            <div className="flex justify-between items-center pt-3 border-t border-solid border-t-[#F3F4F6]">
                                <span className="text-[0.8rem] text-[#9CA3AF] flex items-center gap-1.5">
                                    <i className="far fa-clock"></i>
                                    {project.lastActivity}
                                </span>

                                {project.unread > 0 && (
                                    <span title={`${project.unread} nouveau(x) feedback(s) depuis votre dernière visite`} className="bg-[#EF4444] text-white min-w-6 h-6 py-0 px-2 rounded-xl text-[0.75rem] font-bold flex items-center justify-center">
                                        {project.unread}
                                    </span>
                                )}
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </>
    );
}
