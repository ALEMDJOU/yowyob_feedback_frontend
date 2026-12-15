"use client"
import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { passwordResetService } from '@/lib/services';
import { authCard, authInput, authLabel, authPage, authSubmit, btnPrimary, cn } from '@/lib/ui';
import { useToast } from '@/components/ToastProvider';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const { showToast } = useToast();
    const [loading, setLoading] = useState(false);

    // Variantes pour l'apparition en cascade (Staggered)
    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 10 },
        visible: { opacity: 1, y: 0 }
    };

    const handleRequestReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            await passwordResetService.requestPasswordReset({ email });
            setIsSubmitted(true);
            showToast("Lien de récupération envoyé !", "success");
        } catch (err: any) {
            showToast(err.message || 'Une erreur est survenue lors de l\'envoi', "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={authPage}>
            <AnimatePresence mode="wait">
                {!isSubmitted ? (
                    <motion.div
                        key="form-view"
                        className={authCard}
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        exit={{ opacity: 0, scale: 0.95 }}
                    >
                        <motion.div variants={itemVariants} className="mb-[15px] text-center">
                            <Image src="/images/logo.jpg" alt="Logo" width={60} height={60} priority className="inline-block rounded-full object-cover" />
                        </motion.div>

                        <motion.h2 variants={itemVariants} className="mb-2.5 flex items-center justify-center gap-2 text-center text-[1.5em] font-bold text-brand">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M12 1a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V6h2v6z" fill="#6A1B9A" />
                            </svg>
                            Mot de passe oublié
                        </motion.h2>

                        <motion.p variants={itemVariants} className="mb-5 text-center text-[0.9em] text-[#666]">
                            Entrez votre email pour recevoir un lien de récupération.
                        </motion.p>

                        {/* Erreurs gérées par Toasts */}

                        <form onSubmit={handleRequestReset}>
                            <motion.div variants={itemVariants} className="mb-5">
                                <label htmlFor="email" className={authLabel}>Email</label>
                                <input
                                    type="email"
                                    id="email"
                                    className={authInput}
                                    placeholder="votre@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </motion.div>

                            <motion.button
                                variants={itemVariants}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                type="submit"
                                className={cn(authSubmit, 'rounded-lg! p-3! font-semibold! shadow-[0_4px_15px_rgba(106,27,154,0.2)]')}
                                disabled={loading}
                            >
                                {loading ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="animate-spin">
                                            <circle cx="12" cy="12" r="10" stroke="#6A1B9A" strokeWidth="4" opacity="0.3" />
                                            <path d="M22 12a10 10 0 00-10-10" stroke="#6A1B9A" strokeWidth="4" />
                                        </svg>
                                        Envoi en cours...
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                            <path d="M22 2L11 13" stroke="#6A1B9A" strokeWidth="2" />
                                            <path d="M22 2l-7 20-4-9-9-4 20-7z" stroke="#6A1B9A" strokeWidth="2" fill="none" />
                                        </svg>
                                        Envoyer le lien
                                    </span>
                                )}
                            </motion.button>
                        </form>

                        <motion.div variants={itemVariants} className="mt-5 text-center">
                            <Link href="/auth/login" className="text-[0.9em] font-semibold text-brand no-underline">
                                ← Retour à la connexion
                            </Link>
                        </motion.div>
                    </motion.div>
                ) : (
                    /* VUE SUCCÈS ANIMÉE */
                    <motion.div
                        key="success-view"
                        className={cn(authCard, 'text-center')}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1, rotate: 360 }}
                            transition={{ type: "spring", stiffness: 260, damping: 20 }}
                            className="mb-5 flex justify-center"
                        >
                            <svg width="58" height="58" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z" stroke="#6A1B9A" strokeWidth="2" fill="none" />
                                <path d="M22 6l-10 7L2 6" stroke="#6A1B9A" strokeWidth="2" fill="none" />
                            </svg>
                        </motion.div>
                        <h2 className="mb-[15px] text-[1.5em] font-bold text-brand">Vérifiez vos emails</h2>
                        <p className="mb-[25px] leading-normal text-[#666]">
                            Un lien a été envoyé à <strong>{email}</strong>.
                        </p>
                        <Link href="/auth/login" className={cn(btnPrimary, 'block rounded-lg! p-3! text-white no-underline')}>
                            Retour à la connexion
                        </Link>
                        <button
                            onClick={() => setIsSubmitted(false)}
                            className="mt-5 cursor-pointer border-none bg-transparent text-[0.9em] text-brand"
                        >
                            Renvoyer l'email
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}