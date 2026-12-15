'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from './ToastProvider';
import { commentService } from '../lib/services/comment.service';
import { CommentResponseDTO } from '../lib/types/api';
import { userService } from '../lib/services/user.service';
import EmojiPicker from './EmojiPicker';
import { cn } from '@/lib/ui';


interface CommentSectionProps {
    feedbackId: string;
    initialCommentsCount?: number;
    onCommentCountChange?: (count: number) => void;
}

export default function CommentSection({ feedbackId, onCommentCountChange }: CommentSectionProps) {
    const { showToast } = useToast();
    const [comments, setComments] = useState<CommentResponseDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [newCommentText, setNewCommentText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentUserPseudo, setCurrentUserPseudo] = useState<string | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    // Editing state
    const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState("");

    // Deleting state
    const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

    // Emoji search states
    const [showNewEmojiPicker, setShowNewEmojiPicker] = useState(false);
    const [showEditEmojiPicker, setShowEditEmojiPicker] = useState(false);

    useEffect(() => {
        const fetchUserAndComments = async () => {
            try {
                // Fetch User
                const user = await userService.getCurrentUser();
                if (user) {
                    setCurrentUserPseudo(`${user.user_firstname} ${user.user_lastname}`);
                    setCurrentUserId(user.user_id);
                }

                // Fetch Comments
                const fetchedComments = await commentService.getCommentsByFeedbackId(feedbackId);
                setComments(fetchedComments);
                if (onCommentCountChange) onCommentCountChange(fetchedComments.length);
            } catch (error) {
                console.error("Error fetching comments:", error);
                showToast("Impossible de charger les commentaires.", "error");
            } finally {
                setLoading(false);
            }
        };

        fetchUserAndComments();
    }, [feedbackId]);

    const [pseudoInput, setPseudoInput] = useState("");

    useEffect(() => {
        if (currentUserPseudo) {
            setPseudoInput(currentUserPseudo);
        }
    }, [currentUserPseudo]);

    const handleCreateComment = async () => {
        if (!newCommentText.trim()) return;

        // If not logged in, we cannot obtain a commenter_id as required by backend
        if (!currentUserId) {
            showToast("Vous devez être connecté pour commenter.", "error");
            return;
        }

        setIsSubmitting(true);
        try {
            const newComment = await commentService.createComment({
                feedback_id: feedbackId,
                commenter_id: currentUserId,
                content: newCommentText
            });

            const updatedComments = [...comments, newComment];
            setComments(updatedComments);
            setNewCommentText("");
            if (onCommentCountChange) onCommentCountChange(updatedComments.length);
            showToast("Commentaire ajouté !", "success");
        } catch (error) {
            console.error("Error creating comment:", error);
            showToast("Erreur lors de l'ajout du commentaire.", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateComment = async () => {
        if (!editingCommentId || !editContent.trim()) return;

        try {
            const updatedComment = await commentService.updateComment(editingCommentId, { content: editContent });

            const updatedComments = comments.map(c =>
                c.comments_id === editingCommentId ? updatedComment : c
            );

            setComments(updatedComments);
            setEditingCommentId(null);
            setEditContent("");
            showToast("Commentaire modifié !", "success");
        } catch (error) {
            console.error("Error updating comment:", error);
            showToast("Erreur lors de la modification.", "error");
        }
    };

    const handleDeleteComment = async () => {
        if (!deletingCommentId) return;

        try {
            await commentService.deleteComment(deletingCommentId);

            const updatedComments = comments.filter(c => c.comments_id !== deletingCommentId);

            setComments(updatedComments);
            setDeletingCommentId(null);
            if (onCommentCountChange) onCommentCountChange(updatedComments.length);
            showToast("Commentaire supprimé.", "success");
        } catch (error) {
            console.error("Error deleting comment:", error);
            showToast("Erreur lors de la suppression.", "error");
        }
    };

    return (
        <div className="bg-[#f9fafb] p-5 border-t border-solid border-t-[#f3f4f6]">
            {/* Input Section */}
            <div className="flex flex-col gap-2.5 mb-5">
                {!currentUserPseudo && (
                    <input className="w-full py-2.5 px-[15px] rounded-[10px] border border-solid border-[#e5e7eb] text-[0.9rem] outline-none max-w-50"
                        type="text"
                        value={pseudoInput}
                        onChange={(e) => setPseudoInput(e.target.value)}
                        placeholder="Votre pseudo / Nom"
                    />
                )}
                <div className="flex gap-3">
                    <div className="flex-1 relative flex gap-2 items-center">
                        <input className="flex-1 py-3 px-5 rounded-[14px] border border-solid border-[#e5e7eb] text-[0.9rem] outline-none shadow-[0_2px_4px_rgba(0,0,0,0.02)]"
                            type="text"
                            value={newCommentText}
                            onChange={(e) => setNewCommentText(e.target.value)}
                            placeholder="Votre avis sur ce projet..."
                            onKeyPress={(e) => e.key === 'Enter' && handleCreateComment()}
                        />
                        <div className="relative">
                            <button className="bg-transparent border-none text-[1.2rem] cursor-pointer p-[5px] rounded-lg text-[#6b7280]"
                                onClick={() => setShowNewEmojiPicker(!showNewEmojiPicker)}
                            >
                                <i className="far fa-smile"></i>
                            </button>
                            {showNewEmojiPicker && (
                                <EmojiPicker
                                    onEmojiSelect={(emoji) => {
                                        setNewCommentText(prev => prev + emoji);
                                        setShowNewEmojiPicker(false);
                                    }}
                                />
                            )}
                        </div>
                    </div>
                    <button className={cn("py-0 px-6 rounded-[14px] border-none text-white cursor-pointer font-bold transition-all duration-200", newCommentText.trim() ? 'bg-[#8a2be2]' : 'bg-[#d1d5db]', isSubmitting && 'opacity-70')}
                        onClick={handleCreateComment}
                        disabled={!newCommentText.trim() || isSubmitting}
                    >
                        {isSubmitting ? '...' : 'Envoyer'}
                    </button>
                </div>
            </div>

            {/* Loading State */}
            {loading && <div className="text-center text-[#9ca3af] text-[0.9rem]">Chargement des commentaires...</div>}

            {/* Comments List */}
            <div className="flex flex-col gap-4">
                <AnimatePresence>
                    {comments.map((comment) => (
                        <motion.div className="flex gap-3"
                            key={comment.comments_id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, height: 0 }}
                        >
                            {/* Avatar Placeholder based on Name */}
                            <div className="w-9 h-9 rounded-full bg-[linear-gradient(135deg,#e9d5ff_0%,#d8b4fe_100%)] text-[#7c3aed] flex items-center justify-center font-bold text-[0.8rem] border-2 border-solid border-[#fff] shadow-[0_2px_5px_rgba(0,0,0,0.1)] shrink-0">
                                {comment.commenter_name ? comment.commenter_name.substring(0, 2).toUpperCase() : '??'}
                            </div>

                            <div className="flex-1">
                                <div className="bg-white rounded-[0_16px_16px_16px] py-3 px-4 relative border border-solid border-[#f3f4f6]">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[0.85rem] font-extrabold text-[#111]">
                                            {comment.commenter_name}
                                        </span>
                                        <span className="text-[0.7rem] text-[#9ca3af]">
                                            {new Date(comment.comments_date_time).toLocaleDateString()}
                                        </span>
                                    </div>

                                    {deletingCommentId === comment.comments_id ? (
                                        // Delete Confirmation Mode
                                        <div className="py-2 px-0 flex flex-col gap-2">
                                            <p className="text-[0.9rem] text-[#dc2626] font-medium m-0">
                                                Voulez-vous vraiment supprimer ce commentaire ?
                                            </p>
                                            <div className="flex gap-3 justify-end mt-1">
                                                <button className="text-[0.85rem] text-[#6b7280] bg-transparent border border-solid border-[#e5e7eb] py-1 px-3 rounded-md cursor-pointer"
                                                    onClick={() => setDeletingCommentId(null)}
                                                >
                                                    Annuler
                                                </button>
                                                <button className="text-[0.85rem] text-white bg-[#ef4444] border-none py-1 px-3 rounded-md cursor-pointer font-semibold"
                                                    onClick={handleDeleteComment}
                                                >
                                                    Supprimer
                                                </button>
                                            </div>
                                        </div>
                                    ) : editingCommentId === comment.comments_id ? (
                                        // Edit Mode
                                        <div className="flex flex-col gap-2">
                                            <textarea className="border border-solid w-full p-2 rounded-lg border-[#e5e7eb] text-[0.9rem]"
                                                value={editContent}
                                                onChange={(e) => setEditContent(e.target.value)}
                                            />
                                            <div className="flex gap-2 justify-between items-center">
                                                <div className="relative">
                                                    <button className="bg-transparent border-none text-[1.2rem] cursor-pointer p-[5px] rounded-lg text-[#6b7280]"
                                                        onClick={() => setShowEditEmojiPicker(!showEditEmojiPicker)}
                                                    >
                                                        <i className="far fa-smile"></i>
                                                    </button>
                                                    {showEditEmojiPicker && (
                                                        <EmojiPicker
                                                            onEmojiSelect={(emoji) => {
                                                                setEditContent(prev => prev + emoji);
                                                                setShowEditEmojiPicker(false);
                                                            }}
                                                        />
                                                    )}
                                                </div>
                                                <div className="flex gap-2">
                                                    <button className="text-[0.8rem] text-[#6b7280] bg-transparent border-none cursor-pointer" onClick={() => { setEditingCommentId(null); setShowEditEmojiPicker(false); }}>Annuler</button>
                                                    <button className="text-[0.8rem] text-[#8a2be2] bg-transparent border-none cursor-pointer font-bold" onClick={handleUpdateComment}>Enregistrer</button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        // Display Mode
                                        <p className="text-[0.9rem] text-[#374151] m-0 leading-[1.5]">
                                            {comment.content}
                                        </p>
                                    )}
                                </div>

                                {/* Actions - Hide actions if editing or deleting */}
                                {editingCommentId !== comment.comments_id && deletingCommentId !== comment.comments_id && (
                                    <div className="flex gap-4 mt-1.5 ml-2 text-[0.75rem] font-semibold text-[#6b7280]">
                                        {currentUserPseudo === comment.commenter_name && (
                                            <>
                                                <button className="bg-transparent border-none cursor-pointer text-[#6b7280] [transition:0.2s] hover:text-[#4b5563]"
                                                    onClick={() => { setEditingCommentId(comment.comments_id); setEditContent(comment.content); }}
                                                >
                                                    Modifier
                                                </button>
                                                <button className="bg-transparent border-none cursor-pointer text-[#ef4444] [transition:0.2s] hover:text-[#dc2626]"
                                                    onClick={() => setDeletingCommentId(comment.comments_id)}
                                                >
                                                    Supprimer
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
}
