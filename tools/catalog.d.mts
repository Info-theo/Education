export const CATALOG_VERSION: number;
export const FORMAT_CATALOGUE: number;
export const CATALOGUE_FILE: string;

export interface CatalogIssue {
  level: "error" | "warning";
  file: string;
  message: string;
}

export interface CatalogSubResource {
  titre: string;
  url: string;
  /** Titre attendu de la page, vérifié par tools/check-links.mjs. */
  titrePage?: string;
}

export interface CatalogResource {
  niveau: string;
  matiere: string;
  chapitre: string;
  titre: string;
  type: "link" | "video" | "iframe";
  /** cours : cours complet du niveau · exercices : entraînement · ressource : outil ou site général. */
  nature: CatalogNature;
  source: string;
  url: string;
  /** Langue du contenu, code ISO 639-1 (« fr » par défaut, « en », « es »…). */
  langue: string;
  /** Titre attendu de la page, vérifié par tools/check-links.mjs. */
  titrePage?: string;
  sousRessources?: CatalogSubResource[];
  /** Établissement de la source (école, université, lycée…). */
  etablissements?: string[];
  sourceFile: string;
  courseLabel: string;
}

export interface CatalogPalette {
  base?: string;
  selected?: string;
  border?: string;
  text?: string;
  card?: string;
  accent?: string;
}

export interface Catalog {
  version: number;
  generatedAt: string;
  ordreNiveaux: string[];
  styles: {
    niveaux?: Record<string, CatalogPalette>;
    matieres?: Record<string, CatalogPalette>;
    icons?: { niveaux?: Record<string, string>; matieres?: Record<string, string> };
  };
  /** Établissements ayant au moins une ressource, dans l'ordre d'affichage. */
  etablissements: CatalogEtablissement[];
  resources: CatalogResource[];
}

export interface CatalogEtablissement {
  nom: string;
  /** « Grandes écoles », « Universités », « Lycées et collèges »… */
  type: string;
}

export type CatalogNature = "cours" | "exercices" | "ressource";
export const NATURES: readonly CatalogNature[];

export const STATUTS: readonly ("actif" | "archive")[];

/** Ressource archivée : conservée dans le catalogue, absente des applications. */
export interface ArchivedResource {
  sourceFile: string;
  titre: string;
  url: string;
  titrePage?: string;
  sousRessources: CatalogSubResource[];
  motif: string;
}

/** Lit et valide catalogue.json (par défaut celui de la racine du dépôt). */
export function loadCatalog(file?: string): {
  catalog: Catalog;
  issues: CatalogIssue[];
  archived: ArchivedResource[];
  donnees: unknown;
};

export function printIssues(
  issues: CatalogIssue[],
  options?: { warnings?: boolean; out?: Pick<Console, "error" | "warn"> }
): number;
