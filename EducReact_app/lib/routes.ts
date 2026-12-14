import { loadCatalog } from "./data";
import { SLUG_TOUTES, slugify } from "./slug";

/** Classes et matières présentes dans le catalogue, avec leur adresse. */
export async function routesCatalogue() {
  const catalogue = await loadCatalog();
  const niveaux = catalogue.levelOrder.filter((n) => catalogue.resources.some((r) => r.niveau === n));
  const matieresDe = (niveau: string) =>
    [...new Set(catalogue.resources.filter((r) => r.niveau === niveau).map((r) => r.matiere))];
  return { catalogue, niveaux, matieresDe };
}

export async function trouverNiveau(slug: string) {
  const { catalogue, niveaux, matieresDe } = await routesCatalogue();
  const niveau = niveaux.find((n) => slugify(n) === slug) ?? null;
  return { catalogue, niveau, matieresDe };
}

export async function trouverMatiere(slugNiveau: string, slugMatiere: string) {
  const { catalogue, niveau, matieresDe } = await trouverNiveau(slugNiveau);
  if (!niveau) return { catalogue, niveau: null, matiere: null, toutes: false };
  if (slugMatiere === SLUG_TOUTES) return { catalogue, niveau, matiere: null, toutes: true };
  const matiere = matieresDe(niveau).find((m) => slugify(m) === slugMatiere) ?? null;
  return { catalogue, niveau, matiere, toutes: false };
}
