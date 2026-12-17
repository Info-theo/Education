import { pageMeta } from "../../lib/site";
import { loadCatalog } from "../../lib/data";
import PageClient from "../page-client";

export const metadata = pageMeta({
  title: "Cours par établissement",
  description: "Les cours publiés en accès libre par des écoles, universités et lycées : X, ENS, MIT, Stanford…",
  path: "/etablissements/",
});

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function EtablissementsPage() {
  const { resources, levelOrder, styleData, etablissements } = await loadCatalog();

  return (
    <PageClient
      mode="etablissements"
      resources={resources}
      levelOrder={levelOrder}
      styleData={styleData}
      etablissements={etablissements}
    />
  );
}
