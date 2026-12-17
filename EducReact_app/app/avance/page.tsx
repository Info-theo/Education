import { pageMeta } from "../../lib/site";
import { loadCatalog } from "../../lib/data";
import AdvancedPageClient from "./page-client";

export const metadata = pageMeta({
  title: "Recherche avancée",
  description: "Combine classes, matières, établissements, catégories et langues pour composer ta sélection de cours gratuits.",
  path: "/avance/",
});

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function AdvancedPage() {
  const { resources, levelOrder, styleData, etablissements } = await loadCatalog();

  return <AdvancedPageClient resources={resources} levelOrder={levelOrder} styleData={styleData} etablissements={etablissements} />;
}
