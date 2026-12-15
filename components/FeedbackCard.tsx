'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { feedbackService } from '../lib/services/feedback.service';
import { likeService } from '../lib/services/like.service';
import { useToast } from './ToastProvider';
import ConfirmationModal from './ConfirmationModal';
import CommentSection from './CommentSection';
import EmojiPicker from './EmojiPicker';
import SmartImage from './SmartImage';
import { cn } from '@/lib/ui';
import { formatFeedbackDate } from '@/lib/feedback-display';
import { AnonAvatar } from './ui';
import { useTranslation } from './I18nProvider';

// Types (Conservés)
export interface Author { name: string; avatar: string; /** Emoji de l'animal (alias anonyme). */ emoji?: string; }
export interface Comment {
    id: string;
    author: Author;
    text: string;
    likes: number;
    liked: boolean;
    replies: Comment[];
}
export interface FeedbackData {
    id: string;
    author: Author;
    createdAt: string;
    content: string;
    likes: number;
    liked: boolean;
    comments: Comment[];
    /** Nombre de commentaires renvoyé par l'API (affiché avant d'ouvrir la section). */
    commentCount?: number;
    /** linkable : l'utilisateur peut ouvrir ce projet (il en est créateur ou membre). */
    project: { name: string; id: string; linkable?: boolean };
    /** true si le feedback appartient à l'utilisateur connecté (menu Modifier / Supprimer). */
    canEdit?: boolean;
    imageUrl?: string;
    attachments?: string[];
    type?: 'person' | 'business';
}

const generateId = () => Math.random().toString(36).substr(2, 9);

// --- Composant Principal ---
export default function FeedbackCard({
    data,
    hideProjectInfo,
    onDelete,
    onUpdate,
    index = 0
}: {
    data: FeedbackData,
    hideProjectInfo?: boolean,
    onDelete?: (id: string) => void,
    onUpdate?: (updatedData: FeedbackData) => void,
    index?: number
}) {
    const { showToast } = useToast();
    const { t, locale } = useTranslation();
    const [feedback, setFeedback] = useState<FeedbackData>(data);
    const authorName = feedback.author.name || t('feedbackUi.anonymous');
    const [showCommentBox, setShowCommentBox] = useState(false);

    // États pour le menu d'actions (Modifier/Supprimer)
    const [showMenu, setShowMenu] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState(data.content);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [viewMode, setViewMode] = useState<'options' | 'comments'>('options');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const editRef = useRef<HTMLTextAreaElement>(null);

    // Fermer le menu si on clique ailleurs
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowMenu(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleFeedbackLike = async () => {
        const wasLiked = feedback.liked;

        // Optimistic update
        setFeedback(prev => ({
            ...prev,
            liked: !wasLiked,
            likes: wasLiked ? prev.likes - 1 : prev.likes + 1
        }));

        try {
            if (wasLiked) {
                await likeService.deleteLike(feedback.id);
            } else {
                await likeService.createLike(feedback.id);
            }
        } catch (error) {
            // Revert on error
            setFeedback(prev => ({
                ...prev,
                liked: wasLiked,
                likes: wasLiked ? prev.likes + 1 : prev.likes - 1
            }));
            showToast("Une erreur est survenue lors de l'action J'aime.", "error");
        }
    };

    // Ouverture du modal de suppression
    const handleDeleteClick = () => {
        setShowMenu(false);
        setIsDeleteModalOpen(true);
    };

    // Execution de la suppression après confirmation
    const handleConfirmDelete = async () => {
        setIsDeleteModalOpen(false);
        try {
            await feedbackService.deleteFeedback(feedback.id);
            if (onDelete) {
                onDelete(feedback.id);
            }
            showToast("Feedback supprimé avec succès !", "success");
        } catch (error: any) {
            if (error?.status === 403 || error?.response?.status === 403) {
                showToast("Vous n'êtes pas autorisé à supprimer ce feedback.", "error");
            } else {
                showToast("Une erreur est survenue lors de la suppression.", "error");
            }
        }
    };

    // Gestion de la modification
    const handleUpdate = async () => {
        if (!editContent.trim()) return;
        setIsSaving(true);
        try {
            const response = await feedbackService.updateFeedback(feedback.id, {
                content: editContent,
                attachments: feedback.attachments || [] // On garde les attachments existants pour l'instant
            });

            const updatedData = { ...feedback, content: response.content };
            setFeedback(updatedData);
            setIsEditing(false);
            if (onUpdate) onUpdate(updatedData);

            showToast("Feedback mis à jour avec succès !", "success");
        } catch (error: any) {
            if (error?.status === 403 || error?.response?.status === 403) {
                showToast("Vous n'êtes pas autorisé à modifier ce feedback.", "error");
                setIsEditing(false); // Sortir du mode édition
                setEditContent(feedback.content); // Reset content
            } else {
                showToast("Impossible de mettre à jour le feedback.", "error");
            }
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <motion.div
            className="relative rounded-2xl border border-solid border-line bg-surface shadow-card transition-[border-color,box-shadow] duration-200 hover:border-primary-200 hover:shadow-raised"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut", delay: Math.min(index, 6) * 0.05 }}
        >
            {/* Modal de Confirmation */}
            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                title="Supprimer le feedback"
                message="Êtes-vous sûr de vouloir supprimer ce feedback ? Cette action est irréversible."
                confirmText="Oui, supprimer"
                cancelText="Annuler"
                isDangerous={true}
                onConfirm={handleConfirmDelete}
                onCancel={() => setIsDeleteModalOpen(false)}
            />

            {/* Header */}
            <div className="flex items-start justify-between px-5 pb-3 pt-5 max-sm:px-4 max-sm:pt-4">
                <div className="flex min-w-0 gap-3.5">
                    <div className="relative shrink-0">
                        {feedback.author.avatar ? (
                            <SmartImage
                                src={feedback.author.avatar}
                                alt={authorName}
                                width={44}
                                height={44}
                                className="size-11 rounded-full object-cover"
                            />
                        ) : (
                            /* Feedbacks anonymes : avatar animal de l'alias, jamais la photo du compte */
                            <AnonAvatar name={authorName} emoji={feedback.author.emoji} size={44} />
                        )}
                        {feedback.type === 'business' && (
                            <div className="absolute bottom-0 right-0 flex size-[18px] items-center justify-center rounded-full bg-[#8a2be2] text-[10px] text-white">
                                <i className="fas fa-briefcase"></i>
                            </div>
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-[0.95rem] font-bold text-strong">{authorName}</span>
                            {feedback.canEdit && (
                                <span className="shrink-0 rounded-full bg-primary-50 px-2 py-0.5 text-[0.68rem] font-bold text-primary-700" title={t('feedbackUi.youTitle')}>
                                    {t('feedbackUi.you')}
                                </span>
                            )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[0.8rem] text-faint">
                            <time dateTime={feedback.createdAt} title={feedback.createdAt ? new Date(feedback.createdAt).toLocaleString(locale) : undefined}>
                                {formatFeedbackDate(feedback.createdAt, locale, t('feedbackUi.justNow'))}
                            </time>
                            {!hideProjectInfo && feedback.project.name && (
                                <>
                                    <span>•</span>
                                    {feedback.project.linkable ? (
                                        <Link href={`/dashboard/project/${encodeURIComponent(feedback.project.name)}`} className="font-semibold text-primary-700 no-underline hover:underline">
                                            #{feedback.project.name}
                                        </Link>
                                    ) : (
                                        <span className="font-semibold text-primary-700">#{feedback.project.name}</span>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Menu 3 points : seulement sur mes propres feedbacks */}
                {feedback.canEdit && <div className="relative shrink-0" ref={menuRef}>
                    <button
                        onClick={() => setShowMenu(!showMenu)}
                        aria-label="Options"
                        className="flex size-8 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-faint transition-colors duration-200 hover:bg-canvas hover:text-body"
                    >
                        <i className="fas fa-ellipsis-v"></i>
                    </button>

                    {showMenu && (
                        <div className="absolute right-0 top-full z-50 w-[150px] overflow-hidden rounded-xl border border-solid border-gray-200 bg-white p-1 shadow-[0_10px_25px_rgba(0,0,0,0.1)]">
                            <button
                                onClick={() => { setIsEditing(true); setShowMenu(false); }}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg border-none bg-white px-3 py-2.5 text-left text-[0.9rem] text-gray-700 hover:bg-gray-100"
                            >
                                <i className="fas fa-edit text-gray-500"></i> Modifier
                            </button>
                            <button
                                onClick={handleDeleteClick}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg border-none bg-white px-3 py-2.5 text-left text-[0.9rem] text-red-500 hover:bg-red-50"
                            >
                                <i className="fas fa-trash-alt"></i> Supprimer
                            </button>
                        </div>
                    )}
                </div>}
            </div>

            {/* Contenu Texte */}
            <div className="whitespace-pre-line break-words px-5 pb-4 text-[0.95rem] leading-[1.65] text-body max-sm:px-4">
                {isEditing ? (
                    <div className="relative flex flex-col gap-2.5">
                        <textarea
                            ref={editRef}
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="min-h-[100px] w-full resize-y rounded-xl border border-solid border-gray-300 p-3 text-base"
                            autoFocus
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <div className="relative">
                                <button
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                    className="cursor-pointer rounded-lg border-none bg-transparent p-[5px] text-[1.2rem] text-gray-500"
                                    title="Ajouter un emoji"
                                >
                                    <i className="far fa-smile"></i>
                                </button>
                                {showEmojiPicker && (
                                    <EmojiPicker
                                        onEmojiSelect={(emoji) => {
                                            setEditContent(prev => prev + emoji);
                                            setShowEmojiPicker(false);
                                            editRef.current?.focus();
                                        }}
                                    />
                                )}
                            </div>
                            <div className="flex gap-2.5">
                                <button
                                    onClick={() => { setIsEditing(false); setShowEmojiPicker(false); }}
                                    className="cursor-pointer rounded-lg border border-solid border-gray-300 bg-white px-4 py-2 font-semibold text-gray-700"
                                >
                                    Annuler
                                </button>
                                <button
                                    onClick={handleUpdate}
                                    disabled={isSaving}
                                    className="cursor-pointer rounded-lg border-none bg-[#8a2be2] px-4 py-2 font-semibold text-white disabled:opacity-70"
                                >
                                    {isSaving ? 'Enregistrement...' : 'Enregistrer'}
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    feedback.content
                )}
            </div>

            {/* Images/Attachments Optimisées */}
            {(feedback.imageUrl || (feedback.attachments && feedback.attachments.length > 0)) && (
                <div className={cn('grid gap-2 px-5 pb-4 max-sm:px-4', (feedback.attachments?.length ?? 0) > 1 && 'grid-cols-2')}>
                    {feedback.imageUrl && (
                        <div className="w-full overflow-hidden rounded-xl border border-solid border-line bg-canvas">
                            <SmartImage
                                src={feedback.imageUrl}
                                alt="Media"
                                width={800}
                                height={500}
                                sizes="(max-width: 768px) 100vw, 700px"
                                fallbackSrc="/images/arr.jpg"
                                className="block aspect-[4/3] h-auto max-h-[420px] w-full object-cover"
                            />
                        </div>
                    )}
                    {feedback.attachments && feedback.attachments.length > 0 && feedback.attachments.map((url, index) => (
                        url !== feedback.imageUrl && (
                            <div key={index} className="w-full overflow-hidden rounded-xl border border-solid border-line bg-canvas">
                                <SmartImage
                                    src={url}
                                    alt={`Attachment ${index + 1}`}
                                    width={800}
                                    height={500}
                                    sizes="(max-width: 768px) 100vw, 700px"
                                    fallbackSrc="/images/arr.jpg"
                                    className="block aspect-[4/3] h-auto max-h-[420px] w-full object-cover"
                                />
                            </div>
                        )
                    ))}
                </div>
            )}

            {/* Barre d'actions : compteurs intégrés aux boutons */}
            <div className="border-t border-solid border-line px-3 py-1.5 max-sm:px-2">
                <div className="flex items-center gap-1">
                    <button
                        onClick={handleFeedbackLike}
                        aria-pressed={feedback.liked}
                        aria-label={feedback.liked ? t('feedbackUi.unlikeAria') : t('feedbackUi.like')}
                        className={cn('flex h-9 cursor-pointer items-center gap-2 rounded-lg border-none px-3 text-[0.88rem] font-semibold transition-colors duration-200',
                            feedback.liked ? 'bg-primary-50 text-primary-700' : 'bg-transparent text-muted hover:bg-canvas hover:text-primary-700')}
                    >
                        <i className={feedback.liked ? "fas fa-heart" : "far fa-heart"}></i>
                        <span>{feedback.likes}</span>
                        <span className="max-sm:hidden">{feedback.liked ? t('feedbackUi.liked') : t('feedbackUi.like')}</span>
                    </button>
                    <button
                        onClick={() => {
                            if (showCommentBox) {
                                setShowCommentBox(false);
                            } else {
                                setShowCommentBox(true);
                                setViewMode('comments');
                            }
                        }}
                        aria-expanded={showCommentBox}
                        className={cn('flex h-9 cursor-pointer items-center gap-2 rounded-lg border-none px-3 text-[0.88rem] font-semibold transition-colors duration-200',
                            showCommentBox ? 'bg-canvas text-strong' : 'bg-transparent text-muted hover:bg-canvas hover:text-body')}
                    >
                        <i className="far fa-comment"></i>
                        <span>{feedback.commentCount ?? feedback.comments.length}</span>
                        <span className="max-sm:hidden">{(feedback.commentCount ?? feedback.comments.length) > 1 ? t('feedbackUi.comments') : t('feedbackUi.comment')}</span>
                    </button>
                </div>

                {/* Zone de Sélection / Commentaires */}
                <AnimatePresence>
                    {showCommentBox && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                        >
                            {viewMode === 'options' ? (
                                <div className="flex flex-wrap justify-center gap-3 py-5">
                                    <button
                                        onClick={() => setViewMode('comments')}
                                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-solid border-gray-200 bg-white px-5 py-2.5 text-[0.9rem] font-semibold text-gray-700 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors duration-200 hover:bg-gray-50"
                                    >
                                        <i className="fas fa-pen text-[#8a2be2]"></i>
                                        Écrire un commentaire
                                    </button>
                                    <button
                                        onClick={() => setViewMode('comments')}
                                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-solid border-gray-200 bg-white px-5 py-2.5 text-[0.9rem] font-semibold text-gray-700 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors duration-200 hover:bg-gray-50"
                                    >
                                        <i className="fas fa-list text-[#8a2be2]"></i>
                                        Voir les commentaires
                                    </button>
                                </div>
                            ) : (
                                <CommentSection
                                    feedbackId={feedback.id}
                                    onCommentCountChange={(count) => setFeedback(prev => ({ ...prev, commentCount: count }))}
                                />
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}