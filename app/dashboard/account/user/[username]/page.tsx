"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import SmartImage from '@/components/SmartImage';
import { useTranslation } from '@/components/I18nProvider';
import { userService } from '@/lib/services/user.service';
import { UserResponseDTO, UserType } from '@/lib/types/api';

export default function FollowerIndexPage() {
  const { t } = useTranslation();
  const [user, setUser] = useState<UserResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);

  // Dossier Supabase des photos de profil (pour les anciens comptes qui ne stockent que le nom du fichier)
  const BUCKET_NAME = 'yowyob_feedback';
  const FOLDER_NAME = 'profiles';
  const SUPABASE_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://rwjlcxbvpoozggzkjfmi.supabase.co';
  const SUPABASE_STORAGE_URL = `${SUPABASE_BASE}/storage/v1/object/public/${BUCKET_NAME}/${FOLDER_NAME}/`;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await userService.getCurrentUser();
        setUser(data);
      } catch (err) {
        console.error("Erreur lors de la récupération du profil:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  if (loading) return <div className="loading-state p-12.5 text-center">Chargement du profil...</div>;
  if (!user) return <div className="error-state p-12.5 text-center text-[red]">Erreur : Profil non trouvé.</div>;

  const isPerson = user.user_type === UserType.PERSON;

  const getProfileImage = () => {
    if (!user.user_logo) return '/images/porw.jpg';
    // URL complète ou fichier servi par l'application (/test-profiles/..., /images/...) : utilisé tel quel
    if (user.user_logo.startsWith('http') || user.user_logo.startsWith('/')) return user.user_logo;
    return `${SUPABASE_STORAGE_URL}${user.user_logo}`;
  };

  return (
    <>

      <div className="mb-[30px]">
        <div className="flex items-center [&_h1]:text-[1.8rem] [&_h1]:font-semibold [&_h1]:text-ink max-sm:[&_h1]:text-2xl">
          {/* Remplacement de Mon profil par Mon compte */}
          <h1>Mon compte</h1>
        </div>
      </div>

      <div className="-mt-6">
        <div className="mx-auto mb-8 flex max-w-[1000px] flex-col items-center rounded-2xl bg-white px-8 py-6 shadow-[0_10px_25px_rgba(0,0,0,0.05)] max-sm:px-4">

          <div className="relative mb-[1.2rem] flex items-center justify-center">
            <div className="relative size-[200px] overflow-hidden rounded-full border-[6px] border-solid border-[#8a2be2] bg-[#f0f0f0] shadow-[0_12px_35px_rgba(138,43,226,0.4)] max-sm:size-[150px]">
              <SmartImage className="object-cover"
                src={getProfileImage()}
                alt="Photo de profil"
                fill
                sizes="200px"
                priority
              />
            </div>

            {user.certified && (
              <div className="absolute bottom-3 right-3 z-10 flex items-center justify-center rounded-full bg-white text-[2.2rem] leading-none text-[#00ce2c] shadow-[0_4px_15px_rgba(0,0,0,0.2)]">
                <i className="fas fa-check-circle" title="Compte Certifié"></i>
              </div>
            )}
          </div>

          <div className="mb-6 rounded-[30px] border border-solid border-[rgba(138,43,226,0.2)] bg-[#f3e8ff] px-5 py-1.5 text-[0.9rem] font-extrabold uppercase tracking-[1.2px] text-[#8a2be2]">
            {isPerson ? 'Particulier' : 'Organisation'}
          </div>

          <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-[1.2rem]">
            <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
              <i className="fas fa-id-card"></i>
              <div>
                <span className="block text-xs font-semibold uppercase text-[#999]">Nom</span>
                <span className="break-all text-base font-medium text-[#222]">{user.user_lastname}</span>
              </div>
            </div>

            {isPerson && (
              <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
                <i className="fas fa-user"></i>
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#999]">Prénom</span>
                  <span className="break-all text-base font-medium text-[#222]">{user.user_firstname || 'N/A'}</span>
                </div>
              </div>
            )}

            <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
              <i className="fas fa-envelope"></i>
              <div>
                <span className="block text-xs font-semibold uppercase text-[#999]">Email</span>
                <span className="break-all text-base font-medium text-[#222]">{user.email}</span>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
              <i className="fas fa-phone-alt"></i>
              <div>
                <span className="block text-xs font-semibold uppercase text-[#999]">Contact</span>
                <span className="break-all text-base font-medium text-[#222]">{user.contact || 'Non renseigné'}</span>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
              <i className="fas fa-layer-group"></i>
              <div>
                <span className="block text-xs font-semibold uppercase text-[#999]">Domaine</span>
                <span className="break-all text-base font-medium text-[#222]">{user.domain || 'N/A'}</span>
              </div>
            </div>

            {/* Affiche l'occupation UNIQUEMENT si c'est un particulier */}
            {isPerson && (
              <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
                <i className="fas fa-briefcase"></i>
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#999]">Occupation</span>
                  <span className="break-all text-base font-medium text-[#222]">{user.occupation || 'N/A'}</span>
                </div>
              </div>
            )}

            <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
              <i className="fas fa-map-marker-alt"></i>
              <div>
                <span className="block text-xs font-semibold uppercase text-[#999]">Localisation</span>
                <span className="break-all text-base font-medium text-[#222]">
                  {(() => {
                    if (user.location) return user.location;
                    const match = (user.description || "").match(/\[Location:\s(.*)\]$/);
                    return match ? match[1] : 'Non renseignée';
                  })()}
                </span>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-4 rounded-xl border border-solid border-[#f0f0f0] bg-[#fafafa] p-4 [&>i]:w-[30px] [&>i]:text-center [&>i]:text-[1.3rem] [&>i]:text-[#8a2be2]">
              <i className="fas fa-calendar-alt"></i>
              <div>
                <span className="block text-xs font-semibold uppercase text-[#999]">Membre depuis le</span>
                <span className="break-all text-base font-medium text-[#222]">
                  {new Date(user.registration_date_time).toLocaleDateString('fr-FR', {
                    day: 'numeric', month: 'long', year: 'numeric'
                  })}
                </span>
              </div>
            </div>

            <div className="col-span-full mt-2 rounded-[15px] border-l-8 border-solid border-[#8a2be2] bg-[#f9f7ff] px-10 py-6 max-sm:px-5">
              <span className="block text-xs font-semibold uppercase text-[#999]"><i className="fas fa-info-circle"></i> Description</span>
              <p className="italic text-[#444] mt-2 text-[1rem]">
                {(() => {
                  const desc = user.description || "";
                  const match = desc.match(/(.*)\s\[Location:\s(.*)\]$/);
                  return match ? match[1] : (desc || "Aucune description disponible pour ce profil.");
                })()}
              </p>
            </div>
          </div>

          <Link href="/dashboard/account/edit" className="shine mt-8 flex items-center gap-2.5 rounded-[10px] border-2 border-solid border-brand bg-transparent px-[35px] py-3 font-bold text-brand transition-all duration-400 hover:-translate-y-0.5 hover:bg-brand hover:text-snow hover:shadow-[0_8px_20px_rgba(106,27,154,0.3)]">
            <i className="fas fa-pen"></i>
            {t('account.editProfile')}
          </Link>
        </div>
      </div>
    </>
  );
}