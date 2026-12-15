// app/layout.tsx
import './globals.css';
import localFont from 'next/font/local';
import type { Viewport } from 'next';
import { I18nProvider } from '@/components/I18nProvider';
import MagicPageEnhancer from '@/components/MagicPageEnhancer';
import YowbotLoader from '@/components/YowbotLoader';
import { ToastProvider } from '@/components/ToastProvider';

// Police Montserrat hébergée avec l'application (fichier variable 100-900, sous-ensemble latin) :
// aucun appel à Google Fonts, ni au build ni dans le navigateur.
const montserrat = localFont({
  src: './fonts/montserrat-latin-variable.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-montserrat',
  fallback: ['system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
});

// Métadonnées (pour le SEO)
export const metadata = {
  title: 'Yowyob Feedback - La plateforme ultime',
  description: 'La plateforme ultime pour émettre et consulter des feedbacks sur les stages et formations.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={montserrat.variable}>
      <body className="font-sans">
        {/* MagicPageEnhancer : fond de particules + animation d'entrée, monté une seule fois */}
        <MagicPageEnhancer>
          <I18nProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </I18nProvider>
        </MagicPageEnhancer>
        <YowbotLoader />
      </body>
    </html>
  );
}
