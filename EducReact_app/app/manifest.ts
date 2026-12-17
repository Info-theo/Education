import type { MetadataRoute } from "next";

// Permet d'« installer » le site sur l'écran d'accueil d'un téléphone, avec son logo.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ressources pédagogiques",
    short_name: "Ressources",
    description: "Des cours gratuits de qualité, triés par classe et par matière, du CP au master.",
    lang: "fr",
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#f6f8fb",
    theme_color: "#7e1d6b",
    icons: [
      { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
