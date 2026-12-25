import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Solo las fotos públicas de Supabase (las de visitas son privadas y no pasan por aquí).
    remotePatterns: supabaseUrl ? [new URL("/storage/v1/object/public/**", supabaseUrl)] : [],
    // Pocos tamaños y un año en caché (cada foto tiene su propia dirección): cada tamaño
    // nuevo gasta una de las 5,000 conversiones gratis al mes de Vercel.
    imageSizes: [160, 320],
    deviceSizes: [640, 828, 1200],
    minimumCacheTTL: 31_536_000,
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
