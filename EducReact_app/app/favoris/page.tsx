import { loadCatalog } from "../../lib/data";
import { pageMeta } from "../../lib/site";
import FavorisClient from "./page-client";

export const metadata = {
  ...pageMeta({ title: "Mes favoris", description: "Les cours que tu as mis de côté.", path: "/favoris/" }),
  // Page propre à chaque visiteur : rien à indexer.
  robots: { index: false, follow: true },
};

export const revalidate = 3600;

export default async function FavorisPage() {
  const { resources, levelOrder, styleData } = await loadCatalog();
  return <FavorisClient resources={resources} levelOrder={levelOrder} styleData={styleData} />;
}
