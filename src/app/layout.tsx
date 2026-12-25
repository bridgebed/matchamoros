import type { Metadata, Viewport } from "next";
import { Caveat, Fraunces, Nunito } from "next/font/google";
import { Suspense } from "react";
import { OutboxAutoSync } from "@/modules/journal";
import { APP_NAME } from "@/shared/lib/config";
import { BottomNav, NavBar } from "@/shared/ui/bottom-nav";
import { PressFeedback } from "@/shared/ui/press-feedback";
import { ServiceWorker } from "@/shared/ui/service-worker";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
/** Letra a mano, solo para las notas del diario. */
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Cultura de café en Matamoros: diario personal y directorio de cafeterías.",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#44604a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Páginas que se guardan en el celular para abrirlas sin señal. */
const OFFLINE_PAGES = ["/diario", "/diario/visitas/nueva"];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${fraunces.variable} ${nunito.variable} ${caveat.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        {/* La ruta actual solo se conoce al pedir la página: en rutas dinámicas llega después. */}
        <Suspense fallback={<NavBar pathname={null} />}>
          <BottomNav />
        </Suspense>
        <PressFeedback />
        <ServiceWorker warmPaths={OFFLINE_PAGES} />
        <OutboxAutoSync />
      </body>
    </html>
  );
}
