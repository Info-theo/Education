import { imageApercu, OG_ALT, OG_SIZE } from "../../../lib/og";
import { routesCatalogue, trouverMatiere } from "../../../lib/routes";
import { SLUG_TOUTES, slugify } from "../../../lib/slug";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const { niveaux, matieresDe } = await routesCatalogue();
  return niveaux.flatMap((n) => [
    ...matieresDe(n).map((m) => ({ niveau: slugify(n), matiere: slugify(m) })),
    { niveau: slugify(n), matiere: SLUG_TOUTES },
  ]);
}

export default async function Image({ params }: { params: Promise<{ niveau: string; matiere: string }> }) {
  const p = await params;
  const { catalogue, niveau, matiere, toutes } = await trouverMatiere(p.niveau, p.matiere);
  const ressources = catalogue.resources.filter((r) => r.niveau === niveau && (toutes || r.matiere === matiere));
  const n = ressources.length;
  return imageApercu({
    surtitre: niveau ?? undefined,
    titre: toutes ? `Toutes les matières en ${niveau}` : `${matiere} en ${niveau}`,
    soustitre: `${n} ressource${n > 1 ? "s" : ""} gratuite${n > 1 ? "s" : ""} : cours, exercices et vidéos.`,
  });
}
