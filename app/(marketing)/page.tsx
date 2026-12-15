// app/page.tsx
import { preload } from 'react-dom';
import LandingPage from '@/components/LandingPage';
import { HERO_IMAGE } from '@/lib/hero';

export default function Home() {
  // Le navigateur commence à télécharger l'image de fond dès la lecture du <head>,
  // avant même que le CSS et le JavaScript soient chargés.
  preload(HERO_IMAGE.fallback, {
    as: 'image',
    imageSrcSet: HERO_IMAGE.avifSrcSet,
    imageSizes: HERO_IMAGE.sizes,
    type: 'image/avif',
    fetchPriority: 'high',
  });

  return (
    <main>
      <LandingPage />
    </main>
  );
}
