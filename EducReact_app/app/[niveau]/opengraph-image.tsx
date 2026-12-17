import { imageApercu, OG_ALT, OG_SIZE } from "../../lib/og";
import { routesCatalogue, trouverNiveau } from "../../lib/routes";
import { slugify } from "../../lib/slug";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const { niveaux } = await routesCatalogue();
  return niveaux.map((n) => ({ niveau: slugify(n) }));
}

export default async function Image({ params }: { params: Promise<{ niveau: string }> }) {
  const { catalogue, niveau } = await trouverNiveau((await params).niveau);
  const ressources = catalogue.resources.filter((r) => r.niveau === niveau);
  const matieres = new Set(ressources.map((r) => r.matiere)).size;
  return imageApercu({
    surtitre: "Réviser en",
    titre: niveau ?? "Ressources pédagogiques",
    soustitre: `${ressources.length} cours, exercices et vidéos gratuits dans ${matieres} matière${matieres > 1 ? "s" : ""}.`,
  });
}
