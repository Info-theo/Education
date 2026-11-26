import { loadCatalog } from "../../lib/data";
import TablePageClient from "./page-client";

export const metadata = {
  title: "Tableau des ressources · Ressources pédagogiques",
};

export default function TablePage() {
  const { resources, levelOrder, styleData } = loadCatalog();

  return <TablePageClient resources={resources} levelOrder={levelOrder} styleData={styleData} />;
}
