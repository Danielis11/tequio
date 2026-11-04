import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { AvisoSinConexion, RegistroPwa } from "@/components/Pwa";
import "./globals.css";

const fuente = Schibsted_Grotesk({
  variable: "--fuente",
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Tequio · Jalpan de Serra",
  description: "Publica lo que necesitas arreglar y recibe ofertas de plomeros, electricistas y otros oficios de Jalpan de Serra.",
  applicationName: "Tequio",
  appleWebApp: { capable: true, title: "Tequio", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#F5F6F3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX">
      <body className={fuente.variable}>
        <AvisoSinConexion />
        {children}
        <RegistroPwa />
      </body>
    </html>
  );
}
