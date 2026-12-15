"use client";
import React, { useEffect, useState } from 'react';
import { useTranslation } from './I18nProvider';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { userService } from '@/lib/services/user.service';
import { cn } from '@/lib/ui';

type Props = {
  /** Mode « mini » sur bureau (icônes seules). */
  isCollapsed: boolean;
  /** Tiroir ouvert sur mobile. */
  mobileOpen: boolean;
  toggleSidebar: () => void;
};

export default function FeedSidebar({ isCollapsed, mobileOpen, toggleSidebar }: Props) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();

  // URL dynamique du profil public
  const [profileUrl, setProfileUrl] = useState<string>('/dashboard/account');

  const isActive = (path: string) => pathname === path || pathname?.startsWith(path + '/');

  useEffect(() => {
    const fetchUserForLink = async () => {
      try {
        const user = await userService.getCurrentUser();
        // Le backend renvoie user_id ; on tolère d'autres noms par prudence
        const u = user as unknown as { user_id?: string; userId?: string; id?: string };
        const identifier = u.user_id || u.userId || u.id;
        if (identifier) {
          setProfileUrl(`/dashboard/account/user/${identifier}`);
        }
      } catch (error) {
        console.error("Impossible de récupérer l'utilisateur pour la sidebar", error);
      }
    };
    fetchUserForLink();
  }, []);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    await userService.logout();
    router.push('/');
  };

  // En mode mini (bureau uniquement), on masque les libellés et on centre les icônes
  const mini = isCollapsed ? 'md:hidden' : '';
  const linkClass = cn(
    'flex items-center rounded-lg px-[15px] py-3 text-snow no-underline transition-colors duration-300 hover:bg-shade',
    isCollapsed && 'md:justify-center',
  );

  const items = [
    { href: '/dashboard/feed', icon: 'fas fa-globe-americas', label: t('sidebar.feed') },
    { href: '/dashboard/follow', icon: 'fas fa-bell', label: t('sidebar.subscriptions') },
    { href: '/dashboard/project', icon: 'fas fa-folder-open', label: t('sidebar.projects') },
    { href: '/dashboard/yowplace', icon: 'fas fa-store', label: t('sidebar.yowplace') },
    { href: profileUrl, icon: 'fas fa-user-circle', label: t('sidebar.account') },
  ];

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-[1000] flex h-dvh w-[260px] flex-col overflow-y-auto bg-night p-5 text-snow shadow-[2px_0_10px_rgba(0,0,0,0.4)] no-scrollbar',
        'transition-[width,padding,transform] duration-300 ease-[ease]',
        // Mobile : tiroir qui glisse depuis la gauche
        mobileOpen ? 'max-md:translate-x-0' : 'max-md:-translate-x-full',
        // Bureau : largeur normale ou mode mini
        isCollapsed && 'md:w-20 md:px-0',
      )}
    >
      <div
        className={cn(
          'mb-[30px] flex items-center justify-between border-b border-solid border-white/10 pb-5',
          isCollapsed && 'md:flex-col md:justify-center md:gap-[15px]',
        )}
      >
        <div className="flex items-center gap-2.5">
          <Image src="/images/logo.jpg" alt="Logo" width={35} height={35} className="min-w-[35px]" />
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={cn('text-2xl font-black text-[whitesmoke]', mini)}
          >
            {t('sidebar.appName')}
          </motion.span>
        </div>

        <motion.button
          onClick={toggleSidebar}
          whileTap={{ scale: 0.9 }}
          aria-label="Replier le menu"
          className="flex cursor-pointer rounded-lg border border-solid border-[#D1C4E9] bg-linear-135 from-white via-[#F5F5F5] to-[#E1BEE7] p-2 text-brand"
        >
          <motion.svg
            animate={{ rotate: isCollapsed ? 180 : 0 }}
            width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          >
            <rect width="18" height="18" x="3" y="3" rx="2"></rect>
            <line x1="9" y1="3" x2="9" y2="21"></line>
          </motion.svg>
        </motion.button>
      </div>

      <nav className="w-full">
        <ul className="list-none p-0">
          {items.map((item) => (
            <li key={item.href} className="mb-2.5 w-full">
              <Link
                href={item.href}
                className={cn(linkClass, isActive(item.href) && 'bg-linear-90 from-accent to-brand font-medium')}
              >
                <i className={cn(item.icon, 'm-0 text-[1.2rem]')} />
                <span className={cn('ml-[15px]', mini)}>{item.label}</span>
              </Link>
            </li>
          ))}

          <li className="mb-2.5 mt-5">
            <a
              href="#"
              onClick={handleLogout}
              className={cn(linkClass, 'cursor-pointer text-[#ff5252]!')}
            >
              <i className="fas fa-sign-out-alt m-0 text-[1.2rem] text-[#ff5252]" />
              <span className={cn('ml-[15px] font-bold', mini)}>{t('sidebar.logout')}</span>
            </a>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
