import { loadCatalog } from "../../lib/data";
import TablePageClient from "./page-client";

export const metadata = {
  title: "Tableau des ressources · Ressources pédagogiques",
};

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function TablePage() {
  const { resources, levelOrder, styleData } = await loadCatalog();

  return <TablePageClient resources={resources} levelOrder={levelOrder} styleData={styleData} />;
}
