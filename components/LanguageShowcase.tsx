'use client';

import React, { useContext } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { LOCALE_NAMES } from '@/lib/i18n';
import { I18nContext } from '@/components/I18nProvider';
import { cn } from '@/lib/ui';

const LanguageShowcase = () => {
  const context = useContext(I18nContext);
  const { locale, changeLocale } = useI18n();

  // Hors de I18nProvider : rien à afficher
  if (!context) {
    return null;
  }

  return (
    <section className="bg-linear-135 from-[#667eea]/5 to-[#764ba2]/5 px-5 py-[60px] max-[480px]:px-4 max-[480px]:py-10">
      <div className="mx-auto max-w-[1200px] px-5">
        <h3 className="mb-10 text-center text-[28px] font-bold uppercase tracking-[1px] text-[#333] max-md:mb-[30px] max-md:text-[22px] max-[480px]:mb-6 max-[480px]:text-lg">
          Disponible en plusieurs langues
        </h3>
        <div className="mx-auto grid max-w-[800px] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-5 max-md:grid-cols-2 max-md:gap-4 max-[480px]:gap-3">
          {Object.entries(LOCALE_NAMES).map(([code, info]) => {
            const active = locale === code;
            return (
              <button
                key={code}
                className={cn(
                  'relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-solid p-6 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-[#667eea] hover:shadow-[0_8px_24px_rgba(102,126,234,0.15)] max-md:p-4 max-[480px]:p-3',
                  active
                    ? 'border-[#667eea] bg-linear-135 from-[#667eea] to-[#764ba2] text-white shadow-[0_8px_24px_rgba(102,126,234,0.3)]'
                    : 'border-mist bg-white',
                )}
                onClick={() => changeLocale(code)}
              >
                <div className="mb-3 block text-5xl max-md:mb-2 max-md:text-[40px] max-[480px]:mb-1.5 max-[480px]:text-[32px]">{info.flag}</div>
                <h4 className="mb-1 mt-2 text-base font-bold max-md:text-sm max-[480px]:text-xs">{info.nativeName}</h4>
                <p className={cn('m-0 text-xs max-[480px]:text-[10px]', active ? 'text-white/80' : 'text-[#999]')}>{info.name}</p>
                {active && (
                  <div className="absolute right-2 top-2 rounded-md bg-white/30 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-[10px]">
                    ✓ Actif
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default LanguageShowcase;
