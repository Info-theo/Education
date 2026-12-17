import { pageMeta } from "../../lib/site";
import { loadCatalog } from "../../lib/data";
import SuggestPageClient from "./page-client";

export const metadata = pageMeta({
  title: "Suggérer une ressource",
  description: "Tu connais un bon cours gratuit en ligne ? Propose-le pour qu'il soit ajouté au catalogue.",
  path: "/suggerer/",
});

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function SuggestPage() {
  const { resources, levelOrder } = await loadCatalog();
  const niveaux = levelOrder.filter((n) => resources.some((r) => r.niveau === n));
  const matieres = [...new Set(resources.map((r) => r.matiere))].sort((a, b) => a.localeCompare(b, "fr"));
  return <SuggestPageClient niveaux={niveaux} matieres={matieres} />;
}
