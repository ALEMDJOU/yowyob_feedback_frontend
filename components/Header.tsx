// components/Header.tsx
'use client';

import React, { useContext, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { I18nContext } from './I18nProvider';
import LanguageSwitcher from './LanguageSwitcher';
import { btnPrimary, btnSecondary, cn } from '@/lib/ui';
import { Menu, X } from 'lucide-react';

// Libellés utilisés si le Header est rendu hors de I18nProvider
const FALLBACK_LABELS: Record<string, string> = {
  'header.features': 'Features',
  'header.howItWorks': 'How it works',
  'header.testimonials': 'Testimonials',
  'header.contact': 'Contact',
  'header.login': 'Login',
  'header.register': 'Sign Up',
};

const NAV_LINKS = [
  { href: '#features', key: 'header.features' },
  { href: '#how-it-works', key: 'header.howItWorks' },
  { href: '#testimonials', key: 'header.testimonials' },
  { href: '#contact', key: 'header.contact' },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const context = useContext(I18nContext);
  const t = (key: string) => (context ? context.t(key) : FALLBACK_LABELS[key] ?? key);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="sticky top-0 z-[1000] animate-slide-in-down bg-night py-[15px] text-snow shadow-[0_2px_5px_rgba(0,0,0,0.2)]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-5">
        <Link href="/" className="block shrink-0">
          <Image
            src="/images/logo.jpg"
            alt="Yowyob Feedback Logo"
            width={150}
            height={50}
            priority
            className="inline-block h-[50px] w-auto"
          />
        </Link>

        <button
          className="z-[1001] cursor-pointer border-none bg-transparent text-2xl text-snow md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
        </button>

        {/* Voile sombre derrière le menu mobile */}
        {isMenuOpen && (
          <div className="fixed inset-0 z-[999] bg-black/50 md:hidden" onClick={closeMenu} aria-hidden="true" />
        )}

        {/* Navigation : barre horizontale sur desktop, panneau latéral sur mobile */}
        <div
          className={cn(
            'flex grow items-center justify-between',
            'max-md:fixed max-md:top-0 max-md:z-[1000] max-md:h-dvh max-md:w-4/5 max-md:max-w-[300px] max-md:flex-col max-md:items-start max-md:justify-start',
            'max-md:bg-night max-md:px-10 max-md:py-20 max-md:shadow-[-5px_0_15px_rgba(0,0,0,0.5)] max-md:transition-[right] max-md:duration-300',
            'md:ml-[30px]',
            isMenuOpen ? 'max-md:right-0' : 'max-md:-right-full',
          )}
        >
          <nav>
            <ul className="flex list-none max-md:mb-10 max-md:flex-col max-md:items-start max-md:gap-5">
              {NAV_LINKS.map(({ href, key }) => (
                <li key={href} className="md:ml-5">
                  <a
                    href={href}
                    onClick={closeMenu}
                    className="link-underline text-[0.95rem] font-bold tracking-[0.5px] text-snow transition-colors duration-300 hover:text-brand"
                  >
                    {t(key)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex h-full items-center max-md:flex-col max-md:items-start max-md:gap-5">
            <div className="flex flex-wrap items-center gap-2.5 md:gap-0">
              <Link href="/auth/login" className={cn(btnSecondary, 'md:ml-[15px] md:mr-2.5')}>
                {t('header.login')}
              </Link>
              <Link href="/auth/signup" className={cn(btnPrimary, 'md:ml-[15px]')}>
                {t('header.register')}
              </Link>
            </div>
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}
