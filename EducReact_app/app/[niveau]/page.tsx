import { notFound } from "next/navigation";
import { routesCatalogue, trouverNiveau } from "../../lib/routes";
import { pageMeta } from "../../lib/site";
import { niveauHref, slugify } from "../../lib/slug";
import PageClient from "../page-client";

// Une page par classe (/6eme/, /terminale/…), générée au build ; régénérée toutes les heures sur Vercel.
export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const { niveaux } = await routesCatalogue();
  return niveaux.map((n) => ({ niveau: slugify(n) }));
}

type Params = { params: Promise<{ niveau: string }> };

export async function generateMetadata({ params }: Params) {
  const { niveau } = await trouverNiveau((await params).niveau);
  return niveau
    ? pageMeta({
        title: `Cours de ${niveau}`,
        description: `Cours, exercices et vidéos gratuits pour réviser en ${niveau}, classés par matière.`,
        path: niveauHref(niveau),
      })
    : {};
}

export default async function NiveauPage({ params }: Params) {
  const { catalogue, niveau } = await trouverNiveau((await params).niveau);
  if (!niveau) notFound();
  return (
    <PageClient
      key={niveau}
      resources={catalogue.resources.filter((r) => r.niveau === niveau)}
      levelOrder={catalogue.levelOrder}
      styleData={catalogue.styleData}
      initialNiveau={niveau}
    />
  );
}
