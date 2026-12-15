'use client';

import React, { useState, useContext } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { LOCALE_NAMES } from '@/lib/i18n';
import { I18nContext } from '@/components/I18nProvider';
import { cn } from '@/lib/ui';

const LanguageSwitcher = () => {
  const context = useContext(I18nContext);
  const [isOpen, setIsOpen] = useState(false);
  const { locale, changeLocale } = useI18n();

  // Hors de I18nProvider : rien à afficher
  if (!context) {
    return null;
  }

  const currentLanguage = LOCALE_NAMES[locale as keyof typeof LOCALE_NAMES];

  return (
    <div className="relative ml-[15px] inline-flex h-full items-center">
      <button
        className="group flex cursor-pointer items-center gap-2 rounded-[5px] border-2 border-solid border-brand bg-transparent px-4 py-2 text-sm font-semibold text-snow transition-all duration-300 hover:border-brand-light hover:bg-linear-90 hover:from-brand hover:to-brand-light max-md:px-3 max-md:py-1.5 max-md:text-xs"
        onClick={() => setIsOpen(!isOpen)}
        title="Change language"
        aria-expanded={isOpen}
      >
        <span className="text-lg max-md:text-base">{currentLanguage.flag}</span>
        <span className="capitalize max-md:hidden">{currentLanguage.nativeName}</span>
        <span className="text-xs transition-transform duration-300 group-hover:rotate-180">▼</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-[1000] mt-2 min-w-[180px] overflow-hidden rounded-[5px] border-2 border-solid border-brand bg-night shadow-[0_4px_12px_rgba(0,0,0,0.3)] max-md:min-w-[150px] max-md:left-0 max-md:right-auto">
          {Object.entries(LOCALE_NAMES).map(([code, info]) => (
            <button
              key={code}
              className={cn(
                'flex w-full cursor-pointer items-center justify-between border-none bg-transparent px-4 py-3 text-left text-sm text-snow transition-all duration-200 hover:bg-brand max-md:px-3 max-md:py-2.5',
                locale === code && 'bg-linear-90 from-brand to-brand-light font-semibold',
              )}
              onClick={() => {
                changeLocale(code);
                setIsOpen(false);
              }}
            >
              <span className="mr-2 text-lg max-md:text-base">{info.flag}</span>
              <span className="flex-1 capitalize">{info.nativeName}</span>
              {locale === code && <span className="ml-2 font-bold text-brand-light">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
