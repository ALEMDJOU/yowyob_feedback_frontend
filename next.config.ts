import type { NextConfig } from 'next';

// Hôte Supabase (stockage des images) : celui du .env s'il est défini, sinon celui du projet actuel
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname;
  } catch {
    return 'rwjlcxbvpoozggzkjfmi.supabase.co';
  }
})();

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Capture toutes les requêtes vers /api/v1/... et les envoie au backend
        source: '/api/v1/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL}/:path*`,
      },
    ];
  },
  images: {
    // AVIF puis WebP : jusqu'à 50 % plus léger que le JPEG d'origine
    formats: ['image/avif', 'image/webp'],
    // Les images optimisées sont mises en cache 30 jours
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: supabaseHost,
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'rwjlcxbvpoozggzkjfmi.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
