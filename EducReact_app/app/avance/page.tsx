import { loadCatalog } from "../../lib/data";
import AdvancedPageClient from "./page-client";

export const metadata = {
  title: "Recherche avancée · Ressources pédagogiques",
};

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function AdvancedPage() {
  const { resources, levelOrder, styleData, etablissements } = await loadCatalog();

  return <AdvancedPageClient resources={resources} levelOrder={levelOrder} styleData={styleData} etablissements={etablissements} />;
}
