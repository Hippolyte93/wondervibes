import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Photos envoyées depuis l'espace admin (Supabase Storage, dossier public).
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  async redirects() {
    // Les réseaux sont maintenant affichés directement sur la page d'accueil.
    return [
      { source: "/reseaux", destination: "/#reseaux", permanent: true },
      { source: "/tiktok", destination: "/#reseaux", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
