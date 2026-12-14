import type { Resource } from "../types/resources";
import { natureOf } from "./kinds";

/** Minuscules, sans accents : « Révolution » → « revolution ». */
export const normaliser = (texte: string): string =>
  texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Petits mots ignorés dans la recherche. */
const MOTS_VIDES = new Set(
  "de des du la le les l d en et a au aux un une pour sur par avec dans ressource ressources".split(" ")
);

export interface ResultatRecherche {
  resource: Resource;
  /** Classes et matières où ce lien est rangé (un même lien peut servir plusieurs classes). */
  niveaux: string[];
  matieres: string[];
  score: number;
}

/** Mots de catégorie, pour « exercices de maths » ou « vidéos d'histoire ». */
function motsNature(r: Resource): string[] {
  const mots: string[] = [natureOf(r)];
  if (natureOf(r) === "cours") mots.push("cours complet");
  if (r.type === "video" || /youtube\.com|youtu\.be/.test(r.url)) mots.push("video videos");
  return mots;
}

const RANG_NATURE: Record<string, number> = { cours: 0, exercices: 1, ressource: 2 };

/**
 * Recherche plein texte dans le catalogue : tous les mots doivent apparaître dans le titre, la source,
 * la classe, la matière, le chapitre, l'établissement ou l'adresse. Un mot trouvé dans le titre compte plus.
 * Un même lien rangé dans plusieurs classes n'apparaît qu'une fois.
 */
export function rechercher(resources: Resource[], requete: string, ordreNiveaux: string[] = []): ResultatRecherche[] {
  const mots = normaliser(requete)
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length >= 2 && !MOTS_VIDES.has(m));
  if (mots.length === 0) return [];

  const parUrl = new Map<string, Resource[]>();
  for (const r of resources) parUrl.set(r.url, [...(parUrl.get(r.url) ?? []), r]);

  const rangNiveau = (n: string) => {
    const i = ordreNiveaux.indexOf(n);
    return i < 0 ? 999 : i;
  };

  const resultats: ResultatRecherche[] = [];
  for (const entrees of parUrl.values()) {
    const titres = normaliser(entrees.map((r) => r.titre).join(" "));
    const reste = normaliser(
      entrees
        .flatMap((r) => [r.source, r.niveau, r.matiere, r.chapitre, ...(r.etablissements ?? []), r.url, ...motsNature(r)])
        .join(" ")
    );
    let score = 0;
    let complet = true;
    for (const m of mots) {
      if (titres.includes(m)) score += 3;
      else if (reste.includes(m)) score += 1;
      else {
        complet = false;
        break;
      }
    }
    if (!complet) continue;
    const niveaux = [...new Set(entrees.map((r) => r.niveau))].sort((a, b) => rangNiveau(a) - rangNiveau(b));
    resultats.push({
      resource: entrees[0],
      niveaux,
      matieres: [...new Set(entrees.map((r) => r.matiere))],
      score,
    });
  }

  return resultats.sort(
    (a, b) =>
      b.score - a.score ||
      (RANG_NATURE[natureOf(a.resource)] ?? 3) - (RANG_NATURE[natureOf(b.resource)] ?? 3) ||
      rangNiveau(a.niveaux[0]) - rangNiveau(b.niveaux[0])
  );
}
