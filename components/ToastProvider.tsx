"use client";

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

// Types
type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastContextType {
    showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const showToast = useCallback((message: string, type: ToastType = 'info') => {
        const id = Math.random().toString(36).substr(2, 9);
        setToasts((prev) => [...prev, { id, message, type }]);

        // Auto remove after 3 seconds
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 3000);
    }, []);

    const removeToast = (id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div className="fixed right-5 top-5 z-[9999] flex flex-col gap-2.5 max-sm:left-4 max-sm:right-4">
                {toasts.map((toast) => (
                    <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

const ToastItem = ({ toast, onClose }: { toast: Toast; onClose: () => void }) => {
    // Couleur de la bordure et de l'icône selon le type de notification
    const colorClasses = {
        success: 'border-l-[#10B981] [&>svg:first-child]:text-[#10B981]',
        error: 'border-l-[#EF4444] [&>svg:first-child]:text-[#EF4444]',
        info: 'border-l-[#3B82F6] [&>svg:first-child]:text-[#3B82F6]',
        warning: 'border-l-[#F59E0B] [&>svg:first-child]:text-[#F59E0B]',
    };

    const icons = {
        success: CircleCheck,
        error: CircleAlert,
        info: Info,
        warning: TriangleAlert,
    };
    const Icon = icons[toast.type];

    return (
        <div
            role="status"
            className={`relative flex min-w-[300px] animate-toast-in max-w-[400px] items-center gap-3 overflow-hidden rounded-xl border-l-[6px] bg-white px-6 py-4 text-gray-800 shadow-[0_10px_30px_rgba(0,0,0,0.15)] max-sm:min-w-0 max-sm:max-w-none ${colorClasses[toast.type]}`}
        >
            <Icon className="size-6 shrink-0" aria-hidden />
            <span className="text-[0.95rem] font-semibold">{toast.message}</span>
            <button
                onClick={onClose}
                aria-label="Fermer"
                className="ml-auto cursor-pointer border-none bg-transparent text-base text-gray-400"
            >
                <X className="size-4" aria-hidden />
            </button>
        </div>
    );
};
