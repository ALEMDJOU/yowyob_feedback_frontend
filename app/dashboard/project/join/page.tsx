'use client';

import { viewerContextService } from '@/lib/services/viewer-context.service';
import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { projectService, JoinProjectRequestDTO } from '@/lib/services/project.service';
import { useToast } from '@/components/ToastProvider';
import { useTranslation } from '@/components/I18nProvider';
import { cn } from '@/lib/ui';

function JoinProjectForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetProject = searchParams.get('project') || '';
  const presetCreator = searchParams.get('creator') || '';

  const { showToast } = useToast();
  const { t } = useTranslation();
  const [projectName, setProjectName] = useState('');
  const [creatorId, setCreatorId] = useState('');
  const [code, setCode] = useState('');
  const [memberPseudo, setMemberPseudo] = useState('');
  // « auto » : alias animal anonyme attribué par le serveur ; « custom » : pseudo choisi
  const [pseudoMode, setPseudoMode] = useState<'auto' | 'custom'>('auto');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (presetProject) setProjectName(presetProject);
    if (presetCreator) setCreatorId(presetCreator);
  }, [presetProject, presetCreator]);

  const hasPreset = Boolean(presetProject && presetCreator);

  const isValidCode = (val: string) => /^[A-Za-z0-9]{6}$/.test(val);
  const isUUID = (val: string) => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!projectName.trim() || !creatorId.trim() || !code.trim() || (pseudoMode === 'custom' && !memberPseudo.trim())) {
      showToast('Veuillez remplir tous les champs.', "error");
      return;
    }

    if (!isUUID(creatorId.trim())) {
      showToast("L'ID du créateur doit être un UUID valide.", "error");
      return;
    }

    if (!isValidCode(code.trim())) {
      showToast('Le code doit comporter exactement 6 caractères alphanumériques.', "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload: JoinProjectRequestDTO = {
        projectName: projectName.trim(),
        creatorId: creatorId.trim(),
        code: code.trim().toUpperCase(),
        memberPseudo: pseudoMode === 'custom' ? memberPseudo.trim() : undefined,
      };
      viewerContextService.invalidate();
      await projectService.joinProject(payload);

      showToast("Vous avez rejoint le projet !", "success");
      router.push(`/dashboard/project/${encodeURIComponent(projectName.trim())}`);
    } catch (err: any) {
      if (err?.status === 404) {
        showToast('Projet introuvable ou code invalide.', "error");
      } else if (err?.status === 409) {
        showToast("Vous êtes déjà membre de ce projet. Redirection...", "success");
        router.push(`/dashboard/project/${encodeURIComponent(projectName.trim())}`);
      } else if (err?.message) {
        showToast(err.message, "error");
      } else {
        showToast('Erreur inattendue lors de la tentative de rejoindre le projet.', "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>

      <div className="max-w-180 mx-auto my-0 p-5">
        <Link className="inline-flex items-center gap-2 text-[#7C3AED] no-underline text-[0.95rem] font-semibold mb-6"
          href="/dashboard/project"
        >
          <i className="fas fa-arrow-left"></i>
          Retour aux projets
        </Link>

        <div className="bg-white rounded-xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.1)] border border-solid border-[#E5E7EB]">
          <h1 className="text-[1.5rem] font-bold text-[#111827] mt-0 mx-0 mb-2">
            Rejoindre un projet par code
          </h1>
          <p className="text-[#6B7280] mb-5">
            Entrez le nom du projet, le code du créateur, le code à 6 caractères et votre pseudo.
          </p>

          {/* Erreurs gérées par Toasts */}

          <form onSubmit={handleSubmit}>
            <div className="grid gap-4">
              {hasPreset && (
                <div className="bg-[#F9FAFB] border border-solid border-[#E5E7EB] rounded-lg py-2.5 px-3">
                  <div className="font-semibold text-[#111827]">Projet ciblé</div>
                  <div className="text-[#6B7280]">
                    {projectName} • Créateur: {creatorId ? `${creatorId.slice(0, 8)}…` : ''}
                  </div>
                </div>
              )}

              <div className={cn(hasPreset && 'hidden')}>
                <label className="block font-semibold mb-1.5">Nom du projet</label>
                <input className="w-full py-2.5 px-3 border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem]"
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder=""
                  required={!hasPreset}
                />
              </div>

              <div className={cn(hasPreset && 'hidden')}>
                <label className="block font-semibold mb-1.5">Code du créateur</label>
                <input className="w-full py-2.5 px-3 border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem]"
                  type="text"
                  value={creatorId}
                  onChange={(e) => setCreatorId(e.target.value)}
                  placeholder=""
                  required={!hasPreset}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">{t('joinProject.codeLabel')}</label>
                <input className="w-full py-2.5 px-3 border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem] tracking-[2px] uppercase"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder=""
                  maxLength={6}
                  required
                />
              </div>

              <fieldset className="m-0 border-none p-0">
                <legend className="mb-1.5 p-0 font-semibold">Votre identité dans ce projet</legend>
                <p className="m-0 mb-3 text-[0.85rem] text-[#6B7280]">
                  Vos feedbacks sont anonymes : votre nom et votre photo ne sont jamais affichés.
                </p>
                <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1" role="radiogroup">
                  {([
                    { value: 'auto', icon: '🦊', title: 'Automatique', desc: 'Un animal anonyme vous est attribué (ex. « Renard Calme »). Recommandé.' },
                    { value: 'custom', icon: '✏️', title: 'Je choisis mon pseudo', desc: 'Il sera affiché sur vos feedbacks : évitez votre vrai nom.' },
                  ] as const).map((o) => {
                    const active = pseudoMode === o.value;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPseudoMode(o.value)}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border border-solid bg-white p-3.5 text-left transition-all duration-200 ${active ? 'border-brand shadow-[0_0_0_4px_rgba(106,27,154,0.12)]' : 'border-[#E5E7EB] hover:border-[#D1D5DB]'}`}
                      >
                        <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-[1.15rem] ${active ? 'bg-brand-soft' : 'bg-[#F3F4F6]'}`} aria-hidden="true">{o.icon}</span>
                        <span>
                          <span className="block text-[0.92rem] font-bold text-[#111827]">{o.title}</span>
                          <span className="block text-[0.78rem] leading-snug text-[#6B7280]">{o.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {pseudoMode === 'custom' && (
                  <input className="mt-3 w-full py-2.5 px-3 border border-solid border-[#E5E7EB] rounded-lg text-[0.95rem]"
                    type="text"
                    value={memberPseudo}
                    onChange={(e) => setMemberPseudo(e.target.value)}
                    placeholder="Ex. : Étoile du Nord"
                    aria-label="Votre pseudo"
                    maxLength={50}
                    autoFocus
                    required
                  />
                )}
              </fieldset>

              <div className="flex gap-3 justify-end mt-2">
                <Link className="py-2.5 px-4 bg-[#F3F4F6] border border-solid border-[#E5E7EB] text-[#111827] rounded-lg no-underline font-semibold"
                  href="/dashboard/project"
                >
                  Annuler
                </Link>
                <button className="py-2.5 px-4 text-white border-none rounded-lg font-bold cursor-pointer bg-[#7C3AED] disabled:cursor-not-allowed disabled:bg-[#A78BFA]"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? 'Vérification...' : 'Rejoindre le projet'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default function JoinProjectPage() {
  return (
    <Suspense fallback={
      <div className="max-w-180 mx-auto my-0 p-5 text-center">
        <p>Chargement...</p>
      </div>
    }>
      <JoinProjectForm />
    </Suspense>
  );
}