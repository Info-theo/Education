import { notFound } from "next/navigation";
import { routesCatalogue, trouverMatiere } from "../../../lib/routes";
import { pageMeta } from "../../../lib/site";
import { SLUG_TOUTES, matiereHref, slugify } from "../../../lib/slug";
import PageClient from "../../page-client";

// Une page par classe et matière (/6eme/mathematiques/), plus « toutes les matières » de chaque classe.
export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const { niveaux, matieresDe } = await routesCatalogue();
  return niveaux.flatMap((n) => [
    ...matieresDe(n).map((m) => ({ niveau: slugify(n), matiere: slugify(m) })),
    { niveau: slugify(n), matiere: SLUG_TOUTES },
  ]);
}

type Params = { params: Promise<{ niveau: string; matiere: string }> };

export async function generateMetadata({ params }: Params) {
  const p = await params;
  const { niveau, matiere, toutes } = await trouverMatiere(p.niveau, p.matiere);
  if (!niveau || (!matiere && !toutes)) return {};
  const quoi = toutes ? "Toutes les matières" : matiere;
  return pageMeta({
    title: `${quoi} en ${niveau}`,
    description: `Cours, exercices et vidéos gratuits${toutes ? "" : ` de ${matiere}`} pour réviser en ${niveau}.`,
    path: matiereHref(niveau, toutes ? null : matiere),
  });
}

export default async function MatierePage({ params }: Params) {
  const p = await params;
  const { catalogue, niveau, matiere, toutes } = await trouverMatiere(p.niveau, p.matiere);
  if (!niveau || (!matiere && !toutes)) notFound();
  return (
    <PageClient
      key={`${niveau}/${matiere ?? "toutes"}`}
      resources={catalogue.resources.filter((r) => r.niveau === niveau)}
      levelOrder={catalogue.levelOrder}
      styleData={catalogue.styleData}
      initialNiveau={niveau}
      initialMatiere={matiere}
      toutesMatieres={toutes}
    />
  );
}
