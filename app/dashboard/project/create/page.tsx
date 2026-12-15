'use client';

import { viewerContextService } from '@/lib/services/viewer-context.service';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { projectService } from '@/lib/services/project.service';
import { useToast } from '@/components/ToastProvider';
import SmartImage, { DEFAULT_AVATAR } from '@/components/SmartImage';
import { cn } from '@/lib/ui';

export default function CreateProjectPage() {
    const router = useRouter();
    const { showToast } = useToast();
    const [formData, setFormData] = useState({
        project_name: '',
        description: '',
        project_logo: ''
    });
    const [avatarPreview, setAvatarPreview] = useState<string>('');
    const [generatedCode, setGeneratedCode] = useState<string>('');
    const [isCreated, setIsCreated] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [createdProjectName, setCreatedProjectName] = useState<string>('');
    const [createdCreatorId, setCreatedCreatorId] = useState<string>('');

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const objectUrl = URL.createObjectURL(file);
            setAvatarPreview(objectUrl);
            const publicUrl = await projectService.uploadLogo(file);
            setFormData(prev => ({ ...prev, project_logo: publicUrl }));
            showToast("Logo téléchargé !", "success");
        } catch (err: any) {
            showToast(err.message || "Erreur lors de l'upload de l'image", "error");
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.project_name.trim() || !formData.description.trim()) {
            showToast('Veuillez remplir tous les champs obligatoires', "error");
            return;
        }
        setSubmitting(true);
        try {
            viewerContextService.invalidate();
            const created = await projectService.createProject({
                project_name: formData.project_name,
                description: formData.description,
                project_logo: formData.project_logo || undefined,
            });
            setGeneratedCode(created.code);
            setCreatedProjectName(created.project_name);
            setCreatedCreatorId(created.creator_id);
            setIsCreated(true);
            showToast("Groupe créé !", "success");
        } catch (err: any) {
            showToast(err.message || 'Erreur lors de la création du projet', "error");
        } finally {
            setSubmitting(false);
        }
    };

    const copyCode = () => {
        navigator.clipboard.writeText(generatedCode);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
    };

    if (isCreated) {
        return (
            <>

                <div className="max-w-150 mx-auto my-0 py-10 px-5">
                    <div className="bg-white rounded-2xl p-10 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1)] border border-solid border-[#E5E7EB] text-center">
                        <div className="w-20 h-20 mt-0 mx-auto mb-6 bg-[#10B981] rounded-full flex items-center justify-center">
                            <i className="fas fa-check text-[2.5rem] text-white"></i>
                        </div>

                        <h1 className="text-[1.75rem] font-bold text-[#1F2937] mb-3">
                            Groupe créé avec succès !
                        </h1>

                        <p className="text-[1rem] text-[#6B7280] mb-8">
                            Votre groupe <strong>{createdProjectName}</strong> a été créé.
                        </p>

                        <div className="bg-[#F9FAFB] border-2 border-dashed border-[#7C3AED] rounded-xl p-6 mb-6">
                            {/* Lien d'invitation simplifié */}
                            {createdProjectName && createdCreatorId && (
                                <div className="bg-white border border-solid border-[#E5E7EB] rounded-lg p-3 mb-4">
                                    <div className="font-bold mb-1.5 text-[#111827]">
                                        Lien d'invitation (à partager)
                                    </div>
                                    <div className="flex gap-2 items-center flex-wrap">
                                        <code className="bg-[#F3F4F6] border border-solid border-[#E5E7EB] py-2 px-2.5 rounded-md text-[0.85rem] text-[#374151]">
                                            {`${typeof window !== 'undefined' ? window.location.origin : ''}/dashboard/project/join?project=${encodeURIComponent(createdProjectName)}&creator=${encodeURIComponent(createdCreatorId)}`}
                                        </code>
                                        <button className="py-2 px-3 bg-[#7C3AED] text-white border-none rounded-md font-semibold cursor-pointer"
                                            type="button"
                                            onClick={() => {
                                                const link = `${window.location.origin}/dashboard/project/join?project=${encodeURIComponent(createdProjectName)}&creator=${encodeURIComponent(createdCreatorId)}`;
                                                navigator.clipboard.writeText(link);
                                                showToast('Lien d\'invitation copié.', "success");
                                            }}
                                        >
                                            Copier le lien
                                        </button>
                                    </div>
                                    <p className="text-[#6B7280] mt-2 mb-0">
                                        Le destinataire n'aura qu'à saisir <strong>le code</strong> et <strong>son pseudo</strong>.
                                    </p>
                                </div>
                            )}
                            <p className="text-[0.9rem] text-[#6B7280] mb-3 font-semibold">
                                Code d'adhésion au groupe
                            </p>

                            <div className="text-[2rem] font-bold text-[#7C3AED] [font-family:monospace] tracking-[4px] mb-4">
                                {generatedCode}
                            </div>

                            <button className={cn("py-2.5 px-5 text-white border-none rounded-lg text-[0.9rem] font-semibold cursor-pointer transition-all duration-200 inline-flex items-center gap-2", copiedCode ? 'bg-[#10B981]' : 'bg-[#7C3AED]')}
                                onClick={copyCode}
                            >
                                <i className={`fas ${copiedCode ? 'fa-check' : 'fa-copy'}`}></i>
                                {copiedCode ? 'Code copié !' : 'Copier le code'}
                            </button>

                            <p className="text-[0.85rem] text-[#9CA3AF] mt-4 leading-[1.5]">
                                <i className="fas fa-info-circle"></i> Partagez ce code avec les personnes que vous souhaitez inviter dans ce groupe.
                            </p>
                        </div>

                        <div className="flex gap-3 justify-center flex-wrap">
                            <Link className="py-3 px-6 bg-[#F3F4F6] text-[#1F2937] border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem] font-semibold no-underline transition-all duration-200 inline-block"
                                href="/dashboard/project"
                            >
                                Retour aux projets
                            </Link>

                            <button className="py-3 px-6 bg-[#7C3AED] text-white border-none rounded-lg text-[0.95rem] font-semibold cursor-pointer transition-all duration-200"
                                onClick={() => router.push(`/dashboard/project/${encodeURIComponent(createdProjectName)}`)}
                            >
                                Accéder au groupe
                            </button>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>

            <div className="max-w-175 mx-auto my-0 p-5">
                <Link className="inline-flex items-center gap-2 text-[#7C3AED] no-underline text-[0.95rem] font-semibold mb-6 [transition:color_0.2s]"
                    href="/dashboard/project"
                >
                    <i className="fas fa-arrow-left"></i>
                    Retour aux projets
                </Link>

                <div className="bg-white rounded-xl p-8 shadow-[0_1px_3px_0_rgba(0,0,0,0.1)] border border-solid border-[#E5E7EB]">
                    <h1 className="text-[1.75rem] font-bold text-[#1F2937] mb-2">
                        Créer un nouveau groupe
                    </h1>
                    <p className="text-[#6B7280] text-[0.95rem] mb-8">
                        Remplissez les informations ci-dessous pour créer votre groupe de projet
                    </p>

                    <form onSubmit={handleSubmit}>
                        <div className="mb-6">
                            <label className="block text-[0.9rem] font-semibold text-[#1F2937] mb-2">
                                Photo du groupe
                            </label>

                            <div className="flex items-center gap-5">
                                <div className="w-25 h-25 rounded-xl border-2 border-solid border-[#E5E7EB] overflow-hidden bg-[#F3F4F6] flex items-center justify-center">
                                    {avatarPreview ? (
                                        <SmartImage className="size-full object-cover" src={avatarPreview} alt="Aperçu" fill sizes="120px" />
                                    ) : (
                                        <i className="fas fa-image text-[2rem] text-[#9CA3AF]"></i>
                                    )}
                                </div>

                                <label className="py-2.5 px-5 bg-[#F3F4F6] border border-solid border-[#E5E7EB] rounded-lg text-[#1F2937] text-[0.9rem] font-semibold cursor-pointer inline-block">
                                    <i className="fas fa-upload mr-2"></i>
                                    Choisir une image
                                    <input className="hidden" type="file" accept="image/*" onChange={handleImageChange} />
                                </label>
                            </div>
                        </div>

                        <div className="mb-6">
                            <label className="block text-[0.9rem] font-semibold text-[#1F2937] mb-2" htmlFor="name">
                                Nom du groupe <span className="text-[#EF4444]">*</span>
                            </label>
                            <input className="w-full py-3 px-4 border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem]"
                                type="text"
                                id="name"
                                value={formData.project_name}
                                onChange={(e) => setFormData(prev => ({ ...prev, project_name: e.target.value }))}
                                placeholder=""
                                required
                            />
                        </div>

                        <div className="mb-8">
                            <label className="block text-[0.9rem] font-semibold text-[#1F2937] mb-2" htmlFor="description">
                                Description <span className="text-[#EF4444]">*</span>
                            </label>
                            <textarea className="w-full py-3 px-4 border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem] resize-y"
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                placeholder=""
                                required
                                rows={4}
                            />
                        </div>

                        <div className="flex gap-3 justify-end">
                            <Link className="py-3 px-6 bg-[#F3F4F6] text-[#1F2937] border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem] font-semibold no-underline"
                                href="/dashboard/project"
                            >
                                Annuler
                            </Link>

                            <button className="py-3 px-6 text-white border-none rounded-lg text-[0.95rem] font-semibold inline-flex items-center gap-2 cursor-pointer bg-[#7C3AED] disabled:cursor-not-allowed disabled:bg-[#A78BFA]"
                                type="submit"
                                disabled={submitting || uploading}
                            >
                                <i className="fas fa-plus-circle"></i>
                                {submitting ? 'Création...' : (uploading ? 'Upload image...' : 'Créer le groupe')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}