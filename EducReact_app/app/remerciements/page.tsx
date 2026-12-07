// Page « Remerciements » : tous les sites et auteurs dont les ressources sont
// référencées, par matière. Générée à partir du catalogue : un nouveau site
// ajouté dans Resources/ y apparaît automatiquement.
import Link from "next/link";
import { loadCatalog } from "../../lib/data";
import type { Resource } from "../../types/resources";

export const metadata = {
  title: "Remerciements · Ressources pédagogiques",
};

interface Site {
  nom: string;
  lien: string;
  hote: string;
  niveaux: string[];
  ressources: number;
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Adresse à afficher pour un site : l'accueil, sauf pour les plateformes (YouTube…) où l'on garde la ressource. */
function siteLink(r: Resource) {
  const u = new URL(r.url);
  const platform = /(^|\.)(youtube\.com|youtu\.be|forge\.apps\.education\.fr|jimdofree\.com)$/.test(u.hostname);
  return platform ? r.url : `${u.protocol}//${u.hostname}/`;
}

function groupSites(resources: Resource[], levelOrder: string[]): Site[] {
  const map = new Map<string, Site & { levelSet: Set<string> }>();
  for (const r of resources) {
    const hote = hostOf(r.url);
    const nom = r.source || hote;
    const key = `${nom}|${hote}`;
    const site = map.get(key) ?? { nom, hote, lien: siteLink(r), niveaux: [], ressources: 0, levelSet: new Set<string>() };
    site.ressources++;
    site.levelSet.add(r.niveau);
    map.set(key, site);
  }
  const rank = (n: string) => (levelOrder.includes(n) ? levelOrder.indexOf(n) : 999);
  return [...map.values()]
    .map(({ levelSet, ...s }) => ({ ...s, niveaux: [...levelSet].sort((a, b) => rank(a) - rank(b)) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}

/** « CP → CM2 » quand les niveaux se suivent, sinon la liste. */
function levelsLabel(niveaux: string[], levelOrder: string[]) {
  const idx = niveaux.map((n) => levelOrder.indexOf(n));
  const contiguous = idx.every((i) => i >= 0) && idx.every((i, k) => k === 0 || i === idx[k - 1] + 1);
  return niveaux.length > 2 && contiguous ? `${niveaux[0]} → ${niveaux[niveaux.length - 1]}` : niveaux.join(", ");
}

export default function ThanksPage() {
  const { resources, levelOrder, styleData } = loadCatalog();
  const matieres = [...new Set(resources.map((r) => r.matiere))].sort((a, b) => a.localeCompare(b, "fr"));
  const tous = groupSites(resources, levelOrder);
  const nbSites = new Set(tous.map((s) => s.hote)).size;

  return (
    <main className="page-shell thanks-shell">
      <header className="hero card-surface">
        <div className="hero-top">
          <p className="eyebrow">Ressources pédagogiques</p>
          <span className="hero-links">
            <Link href="/" className="switch-link">
              ← Version guidée
            </Link>
            <Link href="/tableau" className="switch-link">
              📋 Tableau
            </Link>
          </span>
        </div>
        <h1>Merci ! 💐</h1>
        <p className="table-lede">
          Ce catalogue ne contient aucun cours : il renvoie vers le travail de professeurs, d&apos;associations,
          d&apos;universités et de médias publics qui partagent librement leurs ressources. Merci à chacun
          d&apos;entre eux : {resources.length} ressources de {nbSites} sites sont référencées ici.
        </p>
        <p className="table-lede">
          Les contenus restent la propriété de leurs auteurs : pour toute réutilisation, référez-vous aux
          conditions de chaque site.
        </p>
      </header>

      <nav className="thanks-index card-surface" aria-label="Matières">
        {matieres.map((m) => (
          <a key={m} href={`#${encodeURIComponent(m)}`} className="kind-chip">
            {styleData.icons?.matieres?.[m] ?? "📘"} {m}
          </a>
        ))}
      </nav>

      {matieres.map((m) => {
        const sites = groupSites(
          resources.filter((r) => r.matiere === m),
          levelOrder
        );
        return (
          <section key={m} id={encodeURIComponent(m)} className="thanks-section card-surface">
            <h2>
              {styleData.icons?.matieres?.[m] ?? "📘"} {m}
              <span className="group-count">{sites.length}</span>
            </h2>
            <ul className="thanks-list">
              {sites.map((s) => (
                <li key={`${s.nom}|${s.hote}`}>
                  <a href={s.lien} target="_blank" rel="noreferrer" className="thanks-name">
                    {s.nom}
                  </a>
                  <span className="thanks-meta">
                    {s.hote} · {levelsLabel(s.niveaux, levelOrder)} · {s.ressources} ressource{s.ressources > 1 ? "s" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
