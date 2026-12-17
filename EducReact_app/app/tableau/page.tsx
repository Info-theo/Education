import { pageMeta } from "../../lib/site";
import { loadCatalog } from "../../lib/data";
import TablePageClient from "./page-client";

export const metadata = pageMeta({
  title: "Tableau des ressources",
  description: "Toutes les ressources d'un coup d'œil : une ligne par matière, une colonne par classe.",
  path: "/tableau/",
});

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function TablePage() {
  const { resources, levelOrder, styleData } = await loadCatalog();

  return <TablePageClient resources={resources} levelOrder={levelOrder} styleData={styleData} />;
}
