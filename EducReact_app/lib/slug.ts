/** « 6ème » → « 6eme », « Histoire-Géographie » → « histoire-geographie », « BCPST 1 » → « bcpst-1 ». */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Adresse de « Toutes les matières » d'une classe. */
export const SLUG_TOUTES = "toutes-les-matieres";

export const niveauHref = (niveau: string) => `/${slugify(niveau)}/`;
export const matiereHref = (niveau: string, matiere: string | null) =>
  `/${slugify(niveau)}/${matiere ? slugify(matiere) : SLUG_TOUTES}/`;
