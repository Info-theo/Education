import { pageMeta } from "../lib/site";
import { loadCatalog } from "../lib/data";
import PageClient from "./page-client";

export const metadata = pageMeta({ path: "/" });

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function Home() {
  const { resources, levelOrder, styleData, etablissements } = await loadCatalog();

  return <PageClient resources={resources} levelOrder={levelOrder} styleData={styleData} etablissements={etablissements} />;
}
