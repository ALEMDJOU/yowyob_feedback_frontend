"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConfirmationModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    confirmText?: string;
    cancelText?: string;
    isDangerous?: boolean;
}

export default function ConfirmationModal({
    isOpen,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = "Confirmer",
    cancelText = "Annuler",
    isDangerous = false
}: ConfirmationModalProps) {
    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-xs">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="w-[90%] max-w-[400px] rounded-2xl border border-solid border-gray-200 bg-white p-6 shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_10px_10px_-5px_rgba(0,0,0,0.04)]"
                >
                    <h3 className="mb-2 text-xl font-semibold text-gray-900">{title}</h3>

                    <p className="mb-6 text-base leading-normal text-gray-500">{message}</p>

                    <div className="flex justify-end gap-3">
                        <button
                            onClick={onCancel}
                            className="cursor-pointer rounded-lg border border-solid border-gray-300 bg-white px-4 py-2.5 text-[0.95rem] font-medium text-gray-700 transition-colors duration-200 hover:bg-gray-100"
                        >
                            {cancelText}
                        </button>
                        <button
                            onClick={onConfirm}
                            className={`cursor-pointer rounded-lg border-none px-4 py-2.5 text-[0.95rem] font-medium text-white transition-opacity duration-200 hover:opacity-90 ${isDangerous ? 'bg-[#EF4444]' : 'bg-[#7C3AED]'}`}
                        >
                            {confirmText}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
