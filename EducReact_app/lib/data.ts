import path from "path";
import { cache } from "react";
import { loadCatalog as loadSharedCatalog, printIssues } from "../../tools/catalog.mjs";
import type { ColorPalette, Etablissement, Resource, ResourceNature, StyleCatalog } from "../types/resources";

/**
 * Export de la base (catalogue.json à la racine du dépôt), utilisé quand Supabase n'est pas
 * configuré : version GitHub Pages, développement hors ligne. Surchargeable via CATALOGUE_FILE.
 */
const catalogueFile = process.env.CATALOGUE_FILE
  ? path.resolve(process.env.CATALOGUE_FILE)
  : path.join(process.cwd(), "..", "catalogue.json");

export interface CatalogData {
  resources: Resource[];
  levelOrder: string[];
  styleData: StyleCatalog;
  etablissements: Etablissement[];
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Supabase si l'URL et la clé publique sont définies (sauf DATA_SOURCE=json), sinon catalogue.json. */
export const dataSource: "supabase" | "json" =
  SUPABASE_URL && SUPABASE_KEY && process.env.DATA_SOURCE !== "json" ? "supabase" : "json";

/** Ordre d'affichage des types d'établissement (comme dans catalogue.json). */
const ORDRE_TYPES = ["Grandes écoles", "Universités", "Universités numériques", "Lycées et collèges", "Académies", "Autres"];

/**
 * Durée de cache des lectures Supabase (en secondes). Doit valoir la même chose que
 * « export const revalidate » des pages (Next.js exige une valeur littérale là-bas).
 */
const REVALIDATE_SECONDS = 3600;

/**
 * Charge le catalogue. Avec Supabase : la vue « catalogue » (une ligne par ressource × classe ×
 * matière) et les référentiels. Les requêtes passent par le cache de données de Next.js
 * (fetch + revalidate) : identiques d'une page à l'autre, elles ne sont faites qu'une fois par
 * période, au build comme lors des régénérations ISR sur Vercel. « cache » de React évite en plus
 * de refaire le travail plusieurs fois pendant le rendu d'une même page.
 */
export const loadCatalog = cache(
  (): Promise<CatalogData> => (dataSource === "supabase" ? loadFromSupabase() : Promise.resolve(loadFromJson()))
);

/* ---------- JSON (catalogue.json) ---------- */

function loadFromJson(): CatalogData {
  const { catalog, issues } = loadSharedCatalog(catalogueFile);
  printIssues(issues, { warnings: false });

  return {
    resources: catalog.resources,
    levelOrder: catalog.ordreNiveaux,
    styleData: { ...catalog.styles, ordreNiveaux: catalog.ordreNiveaux },
    etablissements: catalog.etablissements,
  };
}

/* ---------- Supabase (API REST, lecture publique) ---------- */

interface CatalogueRow {
  id: number;
  url: string;
  titre: string;
  type: Resource["type"];
  nature: ResourceNature;
  chapitre: string | null;
  parties: { titre: string; url: string }[] | null;
  niveau: string;
  niveau_ordre: number;
  matiere: string;
  source: string | null;
  etablissement: string | null;
  langue?: string;
}

interface RefRow {
  nom: string;
  icone: string | null;
  couleurs: ColorPalette | null;
}

/** Lit toutes les lignes d'une table ou d'une vue, par pages de 1 000 (limite par défaut de l'API). */
async function selectAll<T>(table: string, query: string): Promise<T[]> {
  const rows: T[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
      headers: { apikey: SUPABASE_KEY!, Range: `${from}-${from + PAGE - 1}` },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) throw new Error(`Supabase : lecture de « ${table} » impossible (HTTP ${res.status}) : ${await res.text()}`);
    const page = (await res.json()) as T[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

async function loadFromSupabase(): Promise<CatalogData> {
  const colonnes = "id,url,titre,type,nature,chapitre,parties,niveau,niveau_ordre,matiere,source,etablissement";
  const ordre = "order=niveau_ordre,matiere,id";
  // « langue » vient de la migration 20261213000000_langue.sql : si elle n'est pas encore appliquée,
  // on lit le catalogue sans (tout en français) plutôt que de casser le build.
  const lireCatalogue = () =>
    selectAll<CatalogueRow>("catalogue", `select=${colonnes},langue&${ordre}`).catch((e: Error) => {
      if (!/langue/.test(e.message)) throw e;
      console.warn("Supabase : colonne « langue » absente (migration 20261213000000_langue.sql à appliquer).");
      return selectAll<CatalogueRow>("catalogue", `select=${colonnes}&${ordre}`);
    });

  const [lignes, niveaux, matieres, etablissements] = await Promise.all([
    lireCatalogue(),
    selectAll<RefRow & { ordre: number }>("niveaux", "select=nom,ordre,icone,couleurs&order=ordre"),
    selectAll<RefRow>("matieres", "select=nom,icone,couleurs&order=nom"),
    selectAll<Etablissement & { id: number }>("etablissements", "select=id,nom,type&order=id"),
  ]);

  const resources: Resource[] = lignes.map((r) => ({
    niveau: r.niveau,
    matiere: r.matiere,
    chapitre: r.chapitre ?? "",
    titre: r.titre,
    type: r.type,
    nature: r.nature,
    source: r.source ?? "",
    url: r.url,
    langue: r.langue || "fr",
    ...(r.parties?.length ? { sousRessources: r.parties } : {}),
    ...(r.etablissement ? { etablissements: [r.etablissement] } : {}),
  }));

  // Même ordre que le catalogue JSON : classe, matière, nature (cours d'abord), titre.
  const rangNiveau = new Map(lignes.map((r) => [r.niveau, r.niveau_ordre]));
  const NATURES: ResourceNature[] = ["cours", "exercices", "ressource"];
  const fr = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" }) || a.localeCompare(b);
  resources.sort(
    (a, b) =>
      (rangNiveau.get(a.niveau) ?? 9999) - (rangNiveau.get(b.niveau) ?? 9999) ||
      fr(a.matiere, b.matiere) ||
      NATURES.indexOf(a.nature ?? "ressource") - NATURES.indexOf(b.nature ?? "ressource") ||
      fr(a.titre, b.titre)
  );

  const toMap = (rows: RefRow[], key: "icone" | "couleurs") =>
    Object.fromEntries(rows.filter((r) => r[key]).map((r) => [r.nom, r[key]]));

  const levelOrder = niveaux.map((n) => n.nom);
  const avecRessources = new Set(lignes.map((r) => r.etablissement).filter(Boolean));
  const rang = (t: string) => (ORDRE_TYPES.includes(t) ? ORDRE_TYPES.indexOf(t) : ORDRE_TYPES.length);

  console.log(`Catalogue lu depuis Supabase : ${resources.length} lignes, ${new Set(lignes.map((r) => r.id)).size} ressources.`);

  return {
    resources,
    levelOrder,
    styleData: {
      ordreNiveaux: levelOrder,
      niveaux: toMap(niveaux, "couleurs") as Record<string, ColorPalette>,
      matieres: toMap(matieres, "couleurs") as Record<string, ColorPalette>,
      icons: {
        niveaux: toMap(niveaux, "icone") as Record<string, string>,
        matieres: toMap(matieres, "icone") as Record<string, string>,
      },
    },
    etablissements: etablissements
      .filter((e) => avecRessources.has(e.nom))
      .sort((a, b) => rang(a.type) - rang(b.type) || a.id - b.id)
      .map(({ nom, type }) => ({ nom, type })),
  };
}
