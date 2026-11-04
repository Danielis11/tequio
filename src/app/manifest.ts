import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Tequio · Jalpan de Serra",
    short_name: "Tequio",
    description: "Publica lo que necesitas arreglar y recibe ofertas de plomeros, electricistas y otros oficios de Jalpan de Serra.",
    lang: "es-MX",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5F6F3",
    theme_color: "#F5F6F3",
    categories: ["lifestyle", "business"],
    icons: [
      { src: "/iconos/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/iconos/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/iconos/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Accesos directos al dejar presionado el ícono (Android).
    shortcuts: [
      { name: "Publicar trabajo", url: "/?accion=publicar", icons: [{ src: "/iconos/icono-192.png", sizes: "192x192" }] },
      { name: "Mi actividad", url: "/?accion=actividad", icons: [{ src: "/iconos/icono-192.png", sizes: "192x192" }] },
    ],
  };
}
