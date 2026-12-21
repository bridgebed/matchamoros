import type { MetadataRoute } from "next";
import { APP_NAME } from "@/shared/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${APP_NAME}: café local`,
    short_name: APP_NAME,
    description: "Diario de café y directorio de cafeterías de Matamoros.",
    lang: "es-MX",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5ede1",
    theme_color: "#44604a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
