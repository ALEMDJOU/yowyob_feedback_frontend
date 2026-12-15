'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { FeedbackData } from '@/components/FeedbackCard';
import FeedbackList from '@/components/FeedbackList';
import { projectService } from '@/lib/services/project.service';
import { feedbackService } from '@/lib/services/feedback.service';
import { fileService } from '@/lib/services/file.service';
import { ProjectDetailResponseDTO, UserResponseDTO, MemberResponseDTO } from '@/lib/types/api';
import SmartImage, { DEFAULT_AVATAR } from '@/components/SmartImage';
import EmojiPicker from '@/components/EmojiPicker';
import { useToast } from '@/components/ToastProvider';
import { useTranslation } from '@/components/I18nProvider';
import { cn } from '@/lib/ui';
import { viewerContextService } from '@/lib/services/viewer-context.service';
import { toFeedbackList } from '@/lib/feedback-display';
import { AnonAvatar } from '@/components/ui';
import { markVisited } from '@/lib/project-activity';
import YowPlacePublishFields, { EMPTY_YOWPLACE_VALUE, type YowPlacePublishValue } from '@/components/yowplace/YowPlacePublishFields';

export default function ProjectDetailPage() {
    const params = useParams();
    const projectName = params?.project_name ? decodeURIComponent(params.project_name as string) : '';

    const [project, setProject] = useState<ProjectDetailResponseDTO | null>(null);
    const [currentUser, setCurrentUser] = useState<UserResponseDTO | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const { showToast } = useToast();
    const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
    const [feedbacksLoading, setFeedbacksLoading] = useState(true);
    const [isProjectInfoOpen, setIsProjectInfoOpen] = useState(false);
    const [globalMembers, setGlobalMembers] = useState<MemberResponseDTO[]>([]);
    const [viewerUserId, setViewerUserId] = useState<string | null>(null);
    const projectInfoRef = useRef<HTMLDivElement>(null);

    // New feedback state
    const { t } = useTranslation();
    const [newFeedbackContent, setNewFeedbackContent] = useState('');
    const [yowplace, setYowplace] = useState<YowPlacePublishValue>(EMPTY_YOWPLACE_VALUE);
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [userLikes, setUserLikes] = useState<Set<string>>(new Set());
    // Mon pseudo dans ce projet (identité anonyme sous laquelle je publie)
    const [myPseudo, setMyPseudo] = useState<string | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const feedbackInputRef = useRef<HTMLTextAreaElement>(null);

    // Fetch user and project details
    useEffect(() => {
        const fetchData = async () => {
            if (!projectName) return;
            setLoading(true);
            setLoadError(null);
            try {
                const viewer = await viewerContextService.get();
                setCurrentUser(viewer.user);
                setViewerUserId(viewer.user?.user_id ?? null);
                setUserLikes(viewer.likedIds);

                // Créateur : liste complète des membres. Simple membre : uniquement sa propre fiche (anonymat).
                const projectData = await projectService.getProjectDetailsByName(projectName);
                const members = projectData.members ?? [];
                setGlobalMembers(members);
                setMyPseudo(members.find(m => m.user_id === viewer.user?.user_id)?.member_pseudo ?? null);
                setProject(projectData);
                if (viewer.user) markVisited(viewer.user.user_id, projectData.project_id);
            } catch (err: any) {
                console.error("Failed to fetch project details.", err);
                const msg = err?.message || "Impossible de charger ce projet.";
                setProject(null);
                setLoadError(msg);
                showToast(msg, "error");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [projectName]);

    // Fetch feedbacks
    const fetchFeedbacks = async () => {
        if (!project?.project_id) return;

        setFeedbacksLoading(true);
        try {
            const responses = await feedbackService.getFeedbacksByProjectId(project.project_id);
            setFeedbacks(toFeedbackList(responses, {
                likedIds: userLikes,
                myPseudos: myPseudo ? new Map([[project.project_id, myPseudo]]) : new Map(),
                myProjectIds: new Set([project.project_id]),
            }));
        } catch (e) {
            console.error("Failed to fetch feedbacks", e);
            setFeedbacks([]);
        } finally {
            setFeedbacksLoading(false);
        }
    };

    useEffect(() => {
        if (project) fetchFeedbacks();
    }, [project]);

    // Close project info dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (projectInfoRef.current && !projectInfoRef.current.contains(event.target as Node)) {
                setIsProjectInfoOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setAttachedFiles(Array.from(e.target.files));
        }
    };

    const handleFeedbackSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newFeedbackContent.trim() || !project) return;
        if (yowplace.enabled && !yowplace.link.trim()) {
            showToast(t('yowplace.linkRequired'), "error");
            return;
        }

        setIsSubmitting(true);
        try {
            // 1. Je publie sous mon pseudo de membre (renvoyé par le backend avec le détail du projet)
            const memberPseudo = myPseudo;
            if (!memberPseudo) {
                throw new Error("Vous n'êtes pas membre de ce projet : rejoignez-le pour publier un feedback.");
            }

            // 2. Upload files if any
            let attachmentUrls: string[] = [];
            if (attachedFiles.length > 0) {
                attachmentUrls = await fileService.uploadMultipleFiles(attachedFiles);
            }

            // 3. Submit feedback
            await feedbackService.createFeedback({
                project_id: project.project_id,
                member_pseudo: memberPseudo,
                content: newFeedbackContent,
                attachments: attachmentUrls,
                ...(yowplace.enabled ? {
                    project_link: yowplace.link.trim(),
                    listing_category: yowplace.category,
                    listing_title: yowplace.title.trim() || undefined,
                } : {}),
            });
            const publishedOnYowPlace = yowplace.enabled;
            setYowplace(EMPTY_YOWPLACE_VALUE);

            setNewFeedbackContent('');
            setAttachedFiles([]);
            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
            if (fileInput) fileInput.value = '';

            // 4. Refresh feedbacks
            await fetchFeedbacks();

            showToast(publishedOnYowPlace ? t('yowplace.published') : "Feedback envoyé avec succès !", "success");
        } catch (err: any) {
            console.error("Failed to submit feedback", err);
            const msg = err.message || (typeof err === 'object' ? JSON.stringify(err) : String(err));
            showToast(`Erreur lors de l'envoi du feedback: ${msg}`, "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div className="p-10 text-center">Chargement...</div>;

    if (!project) {
        return (
            <div className="mx-auto my-0 max-w-200 p-10 text-center">
                <h2 className="mb-3 text-xl font-semibold">Projet introuvable</h2>
                <p className="mb-6 text-[#666]">{loadError || "Ce projet n'existe pas ou vous n'y avez pas accès."}</p>
                <Link href="/dashboard/project" className="font-semibold text-[#8a2be2]">← Retour à mes projets</Link>
            </div>
        );
    }

    // Determine Admin Name
    // Nom du compte créateur (public), pas son pseudo : sinon on saurait quels feedbacks sont les siens
    const adminName = project?.creator_name || "Admin";

    return (
        <div className="p-5 max-w-200 mx-auto my-0">

            {/* Back button */}
            <Link className="flex items-center gap-[5px] text-[#7C3AED] no-underline font-semibold mb-5" href="/dashboard/project">
                <i className="fas fa-arrow-left"></i> Retour aux projets
            </Link>

            {/* Circular Project Header */}
            <div className="flex flex-col items-center mb-7.5 relative" ref={projectInfoRef}>
                <div className="group relative">
                    <button
                        className="bg-white group-hover:scale-108 border-2 border-solid border-[#7C3AED] rounded-full p-[5px] cursor-pointer shadow-[0_8px_16px_rgba(124,58,237,0.15)] w-32 h-32 overflow-hidden flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] relative z-[1]"
                        onClick={() => setIsProjectInfoOpen(!isProjectInfoOpen)}
                    >
                        <SmartImage className="size-full rounded-full object-cover"
                            src={project?.project_logo}
                            alt={project?.project_name ?? 'Projet'}
                            width={128}
                            height={128}
                            priority
                        />
                    </button>
                    {/* Hover Info Overlay */}
                    <div className="group-hover:opacity-100 absolute top-0 left-0 w-full h-full bg-[rgba(124,58,237,0.6)] rounded-full flex items-center justify-center text-white font-bold pointer-events-none opacity-0 transition-opacity duration-300 z-[2] text-[0.9rem]">
                        <span><i className="fas fa-info-circle"></i> Détails</span>
                    </div>

                    {/* Affordance Pulse Effect */}
                    <div className="absolute -top-[5px] -left-[5px] -right-[5px] -bottom-[5px] border-2 border-solid border-[rgba(124,58,237,0.3)] rounded-full animate-ring-pulse z-[0]"></div>
                </div>

                <h1 className="mt-[15px] text-[1.75rem] font-extrabold text-[#1F2937] tracking-[-0.02em]">{project?.project_name}</h1>

                {/* Project Info Dropdown */}
                {isProjectInfoOpen && project && (
                    <div className="absolute top-[130%] bg-white rounded-2xl p-6 w-80 shadow-[0_15px_35px_rgba(0,0,0,0.15)] border border-solid border-[#F3F4F6] z-[50] text-left">
                        <div className="mb-4">
                            <label className="text-[0.8rem] text-[#9CA3AF] uppercase tracking-[0.05em]">Admin du projet</label>
                            <div className="font-semibold text-[#374151]">{adminName}</div>
                        </div>
                        <div className="mb-4">
                            <label className="text-[0.8rem] text-[#9CA3AF] uppercase tracking-[0.05em]">Membres ({project.number_of_members})</label>
                            <div className="flex flex-col gap-2 mt-2 max-h-37.5 overflow-y-auto">
                                {/* Ma fiche : mon identité de feedback. Autres membres (vus par le créateur) : nom du compte
                                    seulement ; le serveur ne transmet jamais leur pseudo ni leur alias. */}
                                {globalMembers.map(member => {
                                    const isMe = member.user_id === viewerUserId;
                                    const label = isMe
                                        ? (member.display_name || member.member_pseudo)
                                        : ([member.user_firstname, member.user_lastname].filter(Boolean).join(' ') || 'Membre');
                                    return (
                                        <div className="flex items-center gap-2.5" key={member.member_id}>
                                            <AnonAvatar name={label} emoji={isMe ? member.display_emoji ?? undefined : undefined} size={32} />
                                            <span className="text-[0.9rem] text-[#374151] font-medium">
                                                {label}{isMe ? ' (vous)' : ''}
                                            </span>
                                        </div>
                                    );
                                })}
                                {globalMembers.length < (project.number_of_members ?? 0) && (
                                    <span className="text-[0.8rem] italic text-[#9CA3AF]">Les autres membres restent anonymes.</span>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="text-[0.8rem] text-[#9CA3AF] uppercase tracking-[0.05em]">Description</label>
                            <p className="text-[#4B5563] mt-1 mb-0 mx-0 text-[0.95rem] leading-[1.5]">{project.description || 'Aucune description fournie.'}</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Feedback Creation Form */}
            <div className="bg-white rounded-2xl p-5 shadow-[0_4px_10px_rgba(0,0,0,0.05)] mb-7.5">
                <h3 className="mb-[15px] font-bold">Donner votre feedback</h3>
                <form onSubmit={handleFeedbackSubmit}>
                    <div className="relative">
                        <textarea className="w-full min-h-25 border border-solid border-[#E5E7EB] rounded-xl p-3 resize-y mb-2.5"
                            ref={feedbackInputRef}
                            value={newFeedbackContent}
                            onChange={(e) => setNewFeedbackContent(e.target.value)}
                            placeholder="Qu'en pensez-vous ?"
                        />
                    </div>
                    <YowPlacePublishFields value={yowplace} onChange={setYowplace} projectName={project.project_name} />
                    <div className="flex justify-between items-center">
                        <div className="flex gap-2.5">
                            <div className="relative">
                                <input className="hidden"
                                    type="file"
                                    id="file-upload"
                                    multiple
                                    onChange={handleFileChange}
                                />
                                <label className="flex items-center gap-2 text-[#6B7280] cursor-pointer text-[0.9rem] py-2 px-3 rounded-lg bg-[#F9FAFB]" htmlFor="file-upload">
                                    <i className="fas fa-paperclip"></i>
                                    {attachedFiles.length > 0 ? `${attachedFiles.length} fichier(s)` : 'Joindre un fichier'}
                                </label>
                            </div>

                            <div className="relative">
                                <button className="flex items-center gap-2 text-[#6B7280] cursor-pointer text-[1.2rem] py-[5px] px-2.5 rounded-lg bg-[#F9FAFB] border-none"
                                    type="button"
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                    title="Ajouter un emoji"
                                >
                                    <i className="far fa-smile"></i>
                                </button>
                                {showEmojiPicker && (
                                    <EmojiPicker
                                        onEmojiSelect={(emoji) => {
                                            setNewFeedbackContent(prev => prev + emoji);
                                            setShowEmojiPicker(false);
                                            feedbackInputRef.current?.focus();
                                        }}
                                    />
                                )}
                            </div>
                        </div>
                        <button className={cn("bg-[#7C3AED] text-white border-none rounded-[10px] py-2.5 px-6 font-semibold cursor-pointer disabled:cursor-not-allowed", isSubmitting && 'opacity-70')}
                            type="submit"
                            disabled={isSubmitting || !newFeedbackContent.trim()}
                        >
                            {isSubmitting ? 'Envoi...' : 'Envoyer'}
                        </button>
                    </div>
                </form>
            </div>

            {/* Feedbacks List */}
            <div className="grow">
                <h3 className="mb-5 font-bold">Feedbacks récents</h3>
                <FeedbackList
                    feedbacks={feedbacks}
                    loading={feedbacksLoading}
                    hideProjectInfo
                    emptyMessage="Aucun feedback disponible. Soyez le premier à en donner un !"
                    onDelete={(id) => setFeedbacks(prev => prev.filter(f => f.id !== id))}
                />
            </div>
        </div>
    );
}