import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito } from "next/font/google";
import { OutboxAutoSync } from "@/modules/journal";
import { APP_NAME } from "@/shared/lib/config";
import { ServiceWorker } from "@/shared/ui/service-worker";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Cultura de café en Matamoros: diario personal y directorio de cafeterías.",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#6b4226",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Páginas que se guardan en el celular para abrirlas sin señal. */
const OFFLINE_PAGES = ["/diario", "/diario/visitas/nueva"];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${fraunces.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <ServiceWorker warmPaths={OFFLINE_PAGES} />
        <OutboxAutoSync />
      </body>
    </html>
  );
}
