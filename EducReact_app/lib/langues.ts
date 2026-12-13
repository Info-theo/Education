import type { Resource } from "../types/resources";

/** Langue d'une ressource : le français si elle n'en déclare pas. */
export const langueOf = (r: Pick<Resource, "langue">): string => r.langue || "fr";

const NOMS: Record<string, string> = {
  fr: "Français",
  en: "Anglais",
  es: "Espagnol",
  de: "Allemand",
  it: "Italien",
  pt: "Portugais",
  nl: "Néerlandais",
};

export const nomLangue = (code: string): string => NOMS[code] ?? code.toUpperCase();
/** Code court affiché dans les filtres (« FR », « EN »…) : les drapeaux ne s'affichent pas sous Windows. */
export const codeLangue = (code: string): string => code.toUpperCase();

/** Langues présentes dans une liste, le français d'abord, puis par nombre de ressources. */
export function languesPresentes(resources: Resource[]): { code: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of resources) counts.set(langueOf(r), (counts.get(langueOf(r)) ?? 0) + 1);
  return [...counts.entries()]
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => (a.code === "fr" ? -1 : b.code === "fr" ? 1 : b.count - a.count));
}
