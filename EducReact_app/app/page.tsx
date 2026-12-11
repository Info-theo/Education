import { loadCatalog } from "../lib/data";
import PageClient from "./page-client";

export default async function Home() {
  const { resources, levelOrder, styleData, etablissements } = await loadCatalog();

  return <PageClient resources={resources} levelOrder={levelOrder} styleData={styleData} etablissements={etablissements} />;
}
