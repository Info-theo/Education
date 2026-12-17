import type { Metadata } from "next";

/** Adresse publique de référence : celle que Google indexe et que les aperçus de partage affichent. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://educpopapp.vercel.app").replace(/\/+$/, "");
export const SITE_NAME = "Ressources pédagogiques";
export const SITE_DESCRIPTION =
  "Des cours gratuits de qualité, triés par classe et par matière, du CP au master : cours complets, exercices et vidéos.";

/**
 * Base des adresses relatives (images d'aperçu) pour le déploiement en cours de construction :
 * Vercel, GitHub Pages (Next ajoute lui-même le sous-chemin /Education) ou poste local.
 */
export const METADATA_BASE = new URL(
  process.env.VERCEL ? SITE_URL : process.env.NEXT_BASE_PATH ? "https://info-theo.github.io" : "http://localhost:3000"
);

/**
 * Titre, description, adresse canonique et aperçu de partage (WhatsApp, ENT, réseaux) d'une page.
 * `path` : chemin de la page, avec la barre finale (ex. « /6eme/mathematiques/ »).
 */
export function pageMeta({ title, description = SITE_DESCRIPTION, path }: { title?: string; description?: string; path: string }): Metadata {
  const url = `${SITE_URL}${path}`;
  const titre = title ?? SITE_NAME;
  return {
    title: title ? `${title} · ${SITE_NAME}` : SITE_NAME,
    description,
    alternates: { canonical: url },
    openGraph: { title: titre, description, url, siteName: SITE_NAME, locale: "fr_FR", type: "website" },
    twitter: { card: "summary_large_image", title: titre, description },
  };
}
