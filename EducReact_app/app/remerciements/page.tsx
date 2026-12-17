import { pageMeta } from "../../lib/site";
// Page « Remerciements » : la liste sobre des sites et auteurs dont les ressources
// sont référencées, chacun avec ses matières et ses niveaux. Générée à partir du
// catalogue : un nouveau site ajouté dans Resources/ y apparaît automatiquement.
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import { loadCatalog } from "../../lib/data";
import type { Resource } from "../../types/resources";

export const metadata = pageMeta({
  title: "Remerciements",
  description: "Les professeurs, écoles, universités et sites éducatifs qui publient gratuitement les cours recensés ici.",
  path: "/remerciements/",
});

interface Site {
  nom: string;
  lien: string;
  hote: string;
  niveaux: string[];
  matieres: string[];
  natures: Set<string>;
  ressources: number;
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Adresse à afficher pour un site : l'accueil, sauf pour les plateformes (YouTube…) où l'on garde la ressource. */
function siteLink(r: Resource) {
  const u = new URL(r.url);
  const platform = /(^|\.)(youtube\.com|youtu\.be|forge\.apps\.education\.fr|jimdofree\.com)$/.test(u.hostname);
  return platform ? r.url : `${u.protocol}//${u.hostname}/`;
}

/** Un site par nom de source, avec ses niveaux et ses matières. */
function groupSites(resources: Resource[], levelOrder: string[]): Site[] {
  const map = new Map<string, Site & { levelSet: Set<string>; subjectCount: Map<string, number> }>();
  for (const r of resources) {
    const hote = hostOf(r.url);
    const nom = r.source || hote;
    const key = nom.toLocaleLowerCase("fr");
    const site = map.get(key) ?? {
      nom,
      hote,
      lien: siteLink(r),
      niveaux: [],
      matieres: [],
      natures: new Set<string>(),
      ressources: 0,
      levelSet: new Set<string>(),
      subjectCount: new Map<string, number>(),
    };
    site.ressources++;
    site.levelSet.add(r.niveau);
    site.natures.add(r.nature ?? "cours");
    site.subjectCount.set(r.matiere, (site.subjectCount.get(r.matiere) ?? 0) + 1);
    map.set(key, site);
  }
  const rank = (n: string) => (levelOrder.includes(n) ? levelOrder.indexOf(n) : 999);
  return [...map.values()]
    .map(({ levelSet, subjectCount, ...s }) => ({
      ...s,
      niveaux: [...levelSet].sort((a, b) => rank(a) - rank(b)),
      // Les matières les plus fournies d'abord.
      matieres: [...subjectCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr")).map(([m]) => m),
    }))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" }));
}

// ---------- Mise en phrase ----------

type Etape = "primaire" | "college" | "lycee" | "prepa" | "sup";

const PRIMAIRE = new Set(["CP", "CE1", "CE2", "CM1", "CM2"]);
const COLLEGE = new Set(["6ème", "5ème", "4ème", "3ème"]);
const LYCEE = new Set(["Seconde", "Première", "Terminale"]);
const SUP = new Set(["L1", "L2", "L3", "M1", "M2"]);

function etapeOf(n: string): Etape {
  if (PRIMAIRE.has(n)) return "primaire";
  if (COLLEGE.has(n)) return "college";
  if (LYCEE.has(n)) return "lycee";
  if (SUP.has(n)) return "sup";
  return "prepa";
}

/** Niveaux masculins (« du CP », « au M2 ») ; les autres sont féminins (« de la 6ème », « à la Terminale »). */
const masculin = (n: string) => PRIMAIRE.has(n) || n === "M1" || n === "M2";
const depuis = (n: string) => (masculin(n) ? `du ${n}` : `de la ${n}`);
const jusqua = (n: string) => (masculin(n) ? `au ${n}` : `à la ${n}`);
const VERS_ETAPE: Record<Etape, string> = {
  primaire: "à l'école primaire",
  college: "au collège",
  lycee: "au lycée",
  prepa: "aux classes prépa",
  sup: "à l'université",
};

function joinFr(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

/** « du CP au lycée », « de la 6ème à la 3ème », « en MPSI et PCSI »… */
function niveauxPhrase(niveaux: string[]) {
  if (niveaux.length === 1) return `en ${niveaux[0]}`;
  const premiere = niveaux[0];
  const derniere = niveaux[niveaux.length - 1];
  if (niveaux.every((n) => etapeOf(n) === "prepa")) {
    return niveaux.length <= 3 ? `en ${joinFr(niveaux.map(minuscule))}` : "en classes prépa";
  }
  if (etapeOf(premiere) === etapeOf(derniere)) return `${depuis(premiere)} ${jusqua(derniere)}`;
  return `${depuis(premiere)} ${VERS_ETAPE[etapeOf(derniere)]}`;
}

/** « mathématiques », mais « SVT » ou « NSI (option) » restent tels quels. */
const minuscule = (m: string) =>
  m.replace(/(^|[-\s])(\p{Lu})(?=\p{Ll})/gu, (_, avant: string, lettre: string) => avant + lettre.toLocaleLowerCase("fr"));
/** « de mathématiques », « d'anglais », « d'histoire-géographie », « d'EMC » */
const de = (m: string) => (/^[aeiouyhàâéèêëîïôöûüAEIOUYHÀÂÉÈÊËÎÏÔÖÛÜ]/.test(m) ? `d'${m}` : `de ${m}`);

/** « ses cours de mathématiques, de français et de SVT » */
function matieresPhrase(site: Site) {
  const quoi = site.natures.has("cours")
    ? "ses cours"
    : site.natures.has("exercices") && site.natures.size === 1
      ? "ses exercices"
      : "ses ressources";
  const MAX = 4;
  const liste =
    site.matieres.length > MAX + 1
      ? [...site.matieres.slice(0, MAX).map(minuscule), `${site.matieres.length - MAX} autres matières`]
      : site.matieres.map(minuscule);
  return `${quoi} ${joinFr(liste.map(de))}`;
}

/** « Cours de mathématiques, de la 6ème à la 3ème » */
function description(s: Site) {
  const texte = `${matieresPhrase(s).replace(/^ses /, "")}, ${niveauxPhrase(s.niveaux)}`;
  return texte.charAt(0).toLocaleUpperCase("fr") + texte.slice(1);
}

// Régénérée au plus toutes les heures sur Vercel (ISR) ; ignoré pour l'export statique.
export const revalidate = 3600;

export default async function ThanksPage() {
  const { resources, levelOrder } = await loadCatalog();
  const sites = groupSites(resources, levelOrder);
  const nbSites = new Set(sites.map((s) => s.hote)).size;

  return (
    <main className="page-shell thanks-shell">
      <SiteHeader />

      <article className="thanks-page">
        <h1>Remerciements</h1>
        <p>
          Ce catalogue ne contient aucun cours : il renvoie vers les ressources que des professeurs, des
          associations, des universités et des médias publics partagent librement. Merci à eux pour les{" "}
          {resources.length} ressources de {nbSites} sites référencées ici.
        </p>

        <ul className="thanks-list">
          {sites.map((s) => (
            <li key={s.nom}>
              <a href={s.lien} target="_blank" rel="noreferrer" className="thanks-name">
                {s.nom}
              </a>
              <span className="thanks-meta">
                {description(s)} · {s.hote} · {s.ressources} ressource{s.ressources > 1 ? "s" : ""}
              </span>
            </li>
          ))}
        </ul>

        <p className="thanks-note">
          Les contenus restent la propriété de leurs auteurs : pour toute réutilisation, reporte-toi aux conditions
          de chaque site.
        </p>
      </article>
      <SiteFooter />
    </main>
  );
}
