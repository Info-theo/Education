import type { MetadataRoute } from "next";
import { routesCatalogue } from "../lib/routes";
import { SITE_URL } from "../lib/site";
import { matiereHref, niveauHref } from "../lib/slug";

// Plan du site pour Google : accueil, pages fixes, une page par classe et par classe × matière.
export const dynamic = "force-static";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { niveaux, matieresDe } = await routesCatalogue();
  const maintenant = new Date();
  const page = (path: string, priority: number, changeFrequency: "weekly" | "monthly" = "weekly") => ({
    url: `${SITE_URL}${path}`,
    lastModified: maintenant,
    changeFrequency,
    priority,
  });
  return [
    page("/", 1),
    page("/etablissements/", 0.7),
    page("/avance/", 0.6),
    page("/tableau/", 0.5),
    page("/autres-ressources/", 0.4, "monthly"),
    page("/remerciements/", 0.3, "monthly"),
    page("/suggerer/", 0.3, "monthly"),
    ...niveaux.map((n) => page(niveauHref(n), 0.9)),
    ...niveaux.flatMap((n) => [
      ...matieresDe(n).map((m) => page(matiereHref(n, m), 0.8)),
      page(matiereHref(n, null), 0.6),
    ]),
  ];
}
