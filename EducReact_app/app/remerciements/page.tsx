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

// Classes prépa : rangées entre la Terminale et la L1, elles ne doivent pas
// couper la suite « Seconde → L1 » d'un site qui n'en a pas.
const PREPA = new Set(["MPSI", "MP2I", "PCSI", "PTSI", "BCPST 1", "MP", "MPI", "PC", "PSI", "PT", "BCPST 2", "ECG 1", "ECG 2", "Hypokhâgne", "Khâgne"]);

/** « CP → CM2 » quand les niveaux se suivent, sinon la liste. */
function levelsLabel(niveaux: string[], levelOrder: string[]) {
  const order = niveaux.some((n) => PREPA.has(n)) ? levelOrder : levelOrder.filter((n) => !PREPA.has(n));
  const idx = niveaux.map((n) => order.indexOf(n));
  const contiguous = idx.every((i) => i >= 0) && idx.every((i, k) => k === 0 || i === idx[k - 1] + 1);
  return niveaux.length > 2 && contiguous ? `${niveaux[0]} → ${niveaux[niveaux.length - 1]}` : niveaux.join(", ");
}

export default function ThanksPage() {
  const { resources, levelOrder } = loadCatalog();
  const matieres = [...new Set(resources.map((r) => r.matiere))].sort((a, b) => a.localeCompare(b, "fr"));
  const tous = groupSites(resources, levelOrder);
  const nbSites = new Set(tous.map((s) => s.hote)).size;

  return (
    <main className="page-shell thanks-shell">
      <nav className="thanks-nav" aria-label="Navigation">
        <Link href="/" className="switch-link">
          ← Version guidée
        </Link>
        <Link href="/tableau" className="switch-link">
          📋 Tableau
        </Link>
      </nav>

      <article className="thanks-letter">
        <div className="thanks-stamp" aria-hidden="true">
          <strong>{nbSites}</strong>
          <span>sites</span>
          <br />
          <span>merci</span>
        </div>

        <p className="thanks-place">Ressources pédagogiques, du CP à la fac</p>
        <h1 className="thanks-title">Lettre de remerciements</h1>

        <p className="thanks-salutation">À toutes celles et ceux qui partagent leurs cours,</p>
        <p className="thanks-dropcap">
          Ce catalogue ne contient aucun cours. Il n&apos;existe que grâce à vous : professeurs qui publiez vos
          fiches le soir, associations, universités, écoles et médias publics qui ouvrez vos ressources à tous. Les{" "}
          {resources.length} ressources réunies ici, de {nbSites} sites, sont le fruit de votre travail.
        </p>
        <p>
          Grâce à vous, un élève qui bloque sur un chapitre trouve une autre explication, une vidéo, un exercice
          corrigé, sans payer ni créer de compte. Ce que vous partagez librement aide chaque jour des élèves que vous
          ne rencontrerez jamais.
        </p>
        <p>Pour tout cela, merci.</p>
        <p className="thanks-signature">
          Avec toute notre reconnaissance,
          <span>L&apos;équipe Ressources pédagogiques</span>
        </p>

        <div className="thanks-ornament" aria-hidden="true">
          ❦
        </div>

        <nav className="thanks-toc" aria-label="Matières">
          {matieres.map((m) => (
            <a key={m} href={`#${encodeURIComponent(m)}`}>
              {m}
            </a>
          ))}
        </nav>

        {matieres.map((m) => {
          const sites = groupSites(
            resources.filter((r) => r.matiere === m),
            levelOrder
          );
          return (
            <section key={m} id={encodeURIComponent(m)} className="thanks-section">
              <h2>
                {m}
                <small>
                  {sites.length} site{sites.length > 1 ? "s" : ""}
                </small>
              </h2>
              <ul className="thanks-list">
                {sites.map((s) => (
                  <li key={`${s.nom}|${s.hote}`}>
                    <span className="thanks-line">
                      <a href={s.lien} target="_blank" rel="noreferrer" className="thanks-name">
                        {s.nom}
                      </a>
                      <span className="thanks-levels">{levelsLabel(s.niveaux, levelOrder)}</span>
                    </span>
                    <span className="thanks-meta">
                      {s.hote} · {s.ressources} ressource{s.ressources > 1 ? "s" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <p className="thanks-postscript">
          P.-S. Les contenus restent la propriété de leurs auteurs : pour toute réutilisation, référez-vous aux
          conditions de chaque site.
        </p>
      </article>
    </main>
  );
}
