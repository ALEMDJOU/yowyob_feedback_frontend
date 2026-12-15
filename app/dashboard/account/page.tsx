"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/components/I18nProvider';
import { userService } from '@/lib/services';
import { UserResponseDTO, UserType } from '@/lib/types/api';
import { useToast } from '@/components/ToastProvider';
import SmartImage from '@/components/SmartImage';

const sectionTitle = 'mb-[25px] flex items-center border-b-2 border-solid border-mist pb-[5px] text-[1.3em] font-semibold text-brand';

export default function FollowerIndexPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [user, setUser] = useState<UserResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await userService.getCurrentUser();
        setUser(data);
      } catch (error) {
        showToast("Impossible de charger les informations du profil.", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [showToast]);

  if (loading) return <div className="p-10 text-center">Chargement...</div>;
  if (!user) return <div className="p-10 text-center">Veuillez vous reconnecter.</div>;

  const displayName = user.user_type === UserType.PERSON
    ? `${user.user_firstname} ${user.user_lastname}`
    : user.user_lastname;

  const displayHandle = user.email?.split('@')[0] || 'user';

  return (
    <>
      <div className="mb-[30px]">
        <div className="flex items-center">
          <h1 className="text-[1.8rem] font-semibold text-ink">{t('account.title')}</h1>
        </div>
      </div>

      <div className="mx-auto max-w-[1050px] px-[30px] py-5 max-[992px]:px-5 max-[992px]:py-0 max-sm:px-0">
        <section className="mb-10 flex py-[30px] max-md:flex-col max-md:items-center max-md:text-center">
          <div className="flex basis-[30%] items-start justify-center">
            <SmartImage
              src={user.user_logo}
              alt="Photo de profil"
              width={150}
              height={150}
              priority
              className="size-[150px] rounded-full border border-solid border-mist object-cover shadow-[0_4px_10px_rgba(0,0,0,0.05)] max-sm:size-[120px]"
            />
          </div>

          <div className="basis-[70%] pl-5 max-md:w-full max-md:pl-0 max-md:pt-5">
            <div className="mb-5 flex w-full items-center justify-between max-[480px]:flex-col max-[480px]:gap-[15px]">
              <div className="flex items-center">
                <h1 className="m-0 mr-[15px] text-[2em] font-light text-ink max-[480px]:mr-0 max-[480px]:text-[1.5em] break-all">{displayHandle}</h1>
                {user.certified && <i className="fas fa-check-circle m-0 ml-[5px] mr-[15px] text-[1.2em] text-brand"></i>}
              </div>
              <div className="flex items-center gap-2.5 max-[480px]:w-full">
                <Link
                  href="/dashboard/account/edit"
                  className="shine m-0 inline-block cursor-pointer rounded-[3px] border border-solid border-silver bg-main px-[15px] py-2 text-[0.9em] font-semibold text-ink no-underline transition-all duration-400 hover:-translate-y-0.5 hover:bg-mist hover:shadow-[0_8px_20px_rgba(106,27,154,0.3)] max-[480px]:w-full max-[480px]:text-center"
                >
                  {t('account.editProfile')}
                </Link>
                <a href="#" className="text-[1.5em] text-ink transition-colors duration-200 hover:text-accent" aria-label="Paramètres du compte">
                  <i className="fas fa-cog"></i>
                </a>
              </div>
            </div>

            <div className="mb-5 flex gap-10 text-[1.1em] max-md:justify-around max-md:border-y max-md:border-solid max-md:border-mist max-md:py-2.5 max-[480px]:flex-col max-[480px]:items-center max-[480px]:gap-2.5">
              <span className="text-ink no-underline"><span className="mr-[5px] font-semibold">...</span> {t('account.stats_feedbacks')}</span>
              <Link href="#" className="cursor-pointer text-ink no-underline hover:text-accent hover:underline"><span className="mr-[5px] font-semibold">...</span> {t('account.stats_followers')}</Link>
              <Link href="#" className="cursor-pointer text-ink no-underline hover:text-accent hover:underline"><span className="mr-[5px] font-semibold">...</span> {t('account.stats_following')}</Link>
            </div>

            <div>
              <p>{displayName}</p>
              <p>
                {(() => {
                  const desc = user.description || "";
                  const match = desc.match(/(.*)\s\[Location:\s(.*)\]$/);
                  return match ? match[1] : (desc || "Aucune description");
                })()}
              </p>
              {user.domain && <p className="text-[0.9rem] text-[#6A1B9A]"><strong>{user.domain}</strong></p>}
              <a href="#">
                {(() => {
                  if (user.location) return user.location;
                  const match = (user.description || "").match(/\[Location:\s(.*)\]$/);
                  return match ? match[1] : "Cameroun";
                })()}
              </a>
            </div>
          </div>
        </section>

        <hr className="mb-[30px] mt-10 h-px border-0 bg-mist" />

        <div className="grid grid-cols-[3fr_2fr] gap-10 pt-2.5 max-[992px]:grid-cols-1 max-[992px]:gap-5">
          <div>
            <h3 className={sectionTitle}><i className="fas fa-comment-dots mr-2.5 text-accent"></i> {t('account.section_feedbacks')}</h3>
            <p className="p-2.5 italic text-[#888]">Vos feedbacks apparaîtront ici.</p>
          </div>

          <div className="pt-0">
            <h3 className={sectionTitle}><i className="fas fa-search-plus mr-2.5 text-accent"></i> {t('account.section_discover')}</h3>
            <p className="p-2.5 italic text-[#888]">Découvrez d&apos;autres acteurs de Yowyob.</p>
          </div>
        </div>
      </div>
    </>
  );
}
