// Catalogue des ressources : un seul fichier, catalogue.json, à la racine du dépôt.
//
// La base Supabase est la source : on ajoute et modifie les ressources depuis la page
// /admin/ du site. catalogue.json en est l'export (tools/base-vers-catalogue.mjs, lancé
// chaque nuit par GitHub Actions) : il garde l'historique des ajouts dans git, sert de
// sauvegarde et alimente l'app Flutter et la version GitHub Pages du site.
//
// Format : les tables de la base, sans identifiants, triées pour des diffs lisibles.
//   cycles, niveaux (dans l'ordre d'affichage), matieres, etablissements, sources,
//   ressources (triées par adresse), chacune avec ses « classements » (niveau, matière).
//
// Aucune dépendance : Node.js >= 18 suffit.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Version du catalogue dénormalisé lu par les applications (Flutter_app/assets/catalog.json). */
export const CATALOG_VERSION = 1;
/** Version du format de catalogue.json. */
export const FORMAT_CATALOGUE = 2;

export const CATALOGUE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "catalogue.json");

/** actif : publiée · archive : conservée mais masquée (lien cassé, contenu obsolète…). */
export const STATUTS = ["actif", "archive"];
/** cours : cours complet du niveau · exercices : entraînement · ressource : outil ou site général. */
export const NATURES = ["cours", "exercices", "ressource"];
/** link : site web · video : vidéo (YouTube…) · iframe : page intégrée dans la carte. */
export const TYPES = ["link", "video", "iframe"];
/** Types d'établissement, dans l'ordre d'affichage du filtre (contrainte de la base). */
export const TYPES_ETABLISSEMENT = ["Grandes écoles", "Universités", "Universités numériques", "Lycées et collèges", "Académies", "Autres"];
/** Langue du contenu (code ISO 639-1). Par défaut, le français. */
export const LANGUE_PAR_DEFAUT = "fr";

const LANGUE_RE = /^[a-z]{2}$/;
const PLACEHOLDER_HOSTS = new Set(["monsite.fr", "monsite2.fr", "example.com", "example.org"]);

const txt = (v) => (typeof v === "string" ? v.trim().normalize("NFC") : "");
const parNom = (a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }) || a.localeCompare(b);

function hostOf(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Lecture, forme canonique, écriture                                  */
/* ------------------------------------------------------------------ */

export function lireCatalogue(file = CATALOGUE_FILE) {
  return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
}

/** Palette de couleurs, clés dans un ordre fixe (jsonb, dans la base, ne garde pas l'ordre). */
const ORDRE_COULEURS = ["base", "selected", "border", "text", "card", "accent"];
function couleurs(c) {
  if (!c || typeof c !== "object" || !Object.keys(c).length) return undefined;
  const rang = (k) => (ORDRE_COULEURS.includes(k) ? ORDRE_COULEURS.indexOf(k) : ORDRE_COULEURS.length);
  return Object.fromEntries(Object.entries(c).sort(([a], [b]) => rang(a) - rang(b) || a.localeCompare(b)));
}

/** Retire les clés vides ou égales à leur valeur par défaut (fichier plus court, diffs plus nets). */
function compact(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0))
  );
}

/**
 * Forme canonique : mêmes données, toujours dans le même ordre. Deux exports d'une même
 * base donnent exactement le même fichier ; un ajout ne change que quelques lignes.
 */
export function normaliserCatalogue(data) {
  const niveaux = (data.niveaux ?? []).map((n) =>
    compact({ nom: txt(n.nom), slug: txt(n.slug), cycle: txt(n.cycle), icone: txt(n.icone), couleurs: couleurs(n.couleurs) })
  );
  const rangNiveau = new Map(niveaux.map((n, i) => [n.nom, i]));
  const rang = (n) => rangNiveau.get(n) ?? 9999;

  const ressources = (data.ressources ?? [])
    .map((r) => {
      const classements = (r.classements ?? [])
        .map((c) => compact({ niveau: txt(c.niveau), matiere: txt(c.matiere), titre: txt(c.titre) }))
        .sort((a, b) => rang(a.niveau) - rang(b.niveau) || parNom(a.matiere, b.matiere));
      return compact({
        url: txt(r.url),
        titre: txt(r.titre),
        type: txt(r.type) === "link" ? undefined : txt(r.type),
        nature: txt(r.nature) || "ressource",
        source: txt(r.source),
        langue: txt(r.langue) === LANGUE_PAR_DEFAUT ? undefined : txt(r.langue),
        chapitre: txt(r.chapitre),
        parties: (r.parties ?? []).map((p) => compact({ titre: txt(p.titre), url: txt(p.url), titrePage: txt(p.titrePage) })),
        titrePage: txt(r.titrePage),
        statut: txt(r.statut) === "actif" ? undefined : txt(r.statut),
        motif: txt(r.motif),
        classements,
      });
    })
    .sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));

  return {
    format: FORMAT_CATALOGUE,
    cycles: (data.cycles ?? []).map((c) => compact({ slug: txt(c.slug), nom: txt(c.nom), icone: txt(c.icone), aide: txt(c.aide) })),
    niveaux,
    matieres: (data.matieres ?? [])
      .map((m) => compact({ nom: txt(m.nom), slug: txt(m.slug), icone: txt(m.icone), couleurs: couleurs(m.couleurs) }))
      .sort((a, b) => parNom(a.nom, b.nom)),
    etablissements: (data.etablissements ?? []).map((e) => compact({ nom: txt(e.nom), type: txt(e.type), ville: txt(e.ville), url: txt(e.url) })),
    sources: (data.sources ?? [])
      .map((s) => compact({ nom: txt(s.nom), url: txt(s.url), etablissement: txt(s.etablissement) }))
      .sort((a, b) => parNom(a.nom, b.nom)),
    ressources,
  };
}

/** Écrit le catalogue sous sa forme canonique (UTF-8, fins de ligne LF). */
export function ecrireCatalogue(data, file = CATALOGUE_FILE) {
  fs.writeFileSync(file, JSON.stringify(normaliserCatalogue(data), null, 2) + "\n");
}

/* ------------------------------------------------------------------ */
/* Validation et catalogue dénormalisé pour les applications          */
/* ------------------------------------------------------------------ */

/**
 * Lit et valide catalogue.json, et renvoie le catalogue publié tel que le lisent les
 * applications : une entrée par ressource × classe × matière, ressources archivées exclues.
 *
 * @param {string} [file]
 * @returns {{ catalog: object, issues: { level: "error" | "warning", file: string, message: string }[], archived: object[], donnees: object }}
 */
export function loadCatalog(file = CATALOGUE_FILE) {
  const issues = [];
  const report = (level, where, message) => issues.push({ level, file: where, message });

  let donnees;
  try {
    donnees = normaliserCatalogue(lireCatalogue(file));
  } catch (e) {
    report("error", path.basename(file), `lecture impossible : ${e.message}`);
    donnees = normaliserCatalogue({});
  }

  /* ---------- Référentiels ---------- */

  const unique = (liste, quoi) => {
    const vus = new Set();
    for (const x of liste) {
      if (!x.nom) report("error", quoi, "élément sans « nom »");
      else if (vus.has(x.nom)) report("error", quoi, `« ${x.nom} » en double`);
      vus.add(x.nom);
    }
    return vus;
  };
  const cycles = new Set(donnees.cycles.map((c) => c.slug));
  const niveaux = unique(donnees.niveaux, "niveaux");
  const matieres = unique(donnees.matieres, "matieres");
  const etablissements = unique(donnees.etablissements, "etablissements");
  const sources = new Map(donnees.sources.map((s) => [s.nom, s]));
  unique(donnees.sources, "sources");

  for (const n of donnees.niveaux) {
    if (!cycles.has(n.cycle)) report("error", `niveaux › ${n.nom}`, `cycle inconnu « ${n.cycle} »`);
    if (!n.slug) report("error", `niveaux › ${n.nom}`, "« slug » manquant");
  }
  for (const m of donnees.matieres) if (!m.slug) report("error", `matieres › ${m.nom}`, "« slug » manquant");
  for (const e of donnees.etablissements) {
    if (!TYPES_ETABLISSEMENT.includes(e.type)) report("error", `etablissements › ${e.nom}`, `type inconnu « ${e.type} »`);
  }
  for (const s of donnees.sources) {
    if (s.etablissement && !etablissements.has(s.etablissement)) {
      report("error", `sources › ${s.nom}`, `établissement inconnu « ${s.etablissement} »`);
    }
  }

  /* ---------- Ressources ---------- */

  const resources = [];
  const archived = [];
  const vues = new Set();

  for (const r of donnees.ressources) {
    const where = `ressource ${r.url || r.titre || "?"}`;
    if (!r.url || !hostOf(r.url)) {
      report("error", where, "« url » manquante ou invalide");
      continue;
    }
    if (vues.has(r.url)) report("error", where, "adresse en double");
    vues.add(r.url);
    if (!r.titre) report("error", where, "« titre » manquant");
    if (r.type && !TYPES.includes(r.type)) report("error", where, `type inconnu « ${r.type} »`);
    if (!NATURES.includes(r.nature)) report("error", where, `nature inconnue « ${r.nature} »`);
    if (r.langue && !LANGUE_RE.test(r.langue)) report("error", where, `langue invalide « ${r.langue} »`);
    if (r.statut && !STATUTS.includes(r.statut)) report("error", where, `statut inconnu « ${r.statut} »`);
    if (r.source && !sources.has(r.source)) report("error", where, `source inconnue « ${r.source} »`);
    if (PLACEHOLDER_HOSTS.has(hostOf(r.url))) report("warning", where, "lien d'exemple à remplacer");
    if (r.url.startsWith("http://")) report("warning", where, "lien non sécurisé (http)");
    for (const p of r.parties ?? []) if (!hostOf(p.url)) report("error", where, `partie « ${p.titre} » : adresse invalide`);
    if (!r.classements?.length) report("warning", where, "aucun classement : la ressource n'apparaît nulle part");
    for (const c of r.classements ?? []) {
      if (!niveaux.has(c.niveau)) report("error", where, `niveau inconnu « ${c.niveau} »`);
      if (!matieres.has(c.matiere)) report("error", where, `matière inconnue « ${c.matiere} »`);
    }

    const sousRessources = (r.parties ?? []).map((p) => ({ titre: p.titre || p.url, url: p.url, ...(p.titrePage ? { titrePage: p.titrePage } : {}) }));
    const premier = r.classements?.[0];
    if (r.statut === "archive") {
      archived.push({
        sourceFile: premier ? `${premier.niveau}/${premier.matiere}` : "",
        titre: r.titre || r.url,
        url: r.url,
        ...(r.titrePage ? { titrePage: r.titrePage } : {}),
        sousRessources,
        motif: r.motif ?? "",
      });
      continue;
    }

    const etablissement = r.source ? sources.get(r.source)?.etablissement : undefined;
    for (const c of r.classements ?? []) {
      resources.push({
        niveau: c.niveau,
        matiere: c.matiere,
        chapitre: r.chapitre ?? "",
        titre: c.titre || r.titre || r.url,
        type: r.type ?? "link",
        nature: r.nature,
        source: r.source ?? "",
        url: r.url,
        langue: r.langue ?? LANGUE_PAR_DEFAUT,
        ...(r.titrePage ? { titrePage: r.titrePage } : {}),
        ...(sousRessources.length ? { sousRessources } : {}),
        ...(etablissement ? { etablissements: [etablissement] } : {}),
        // Une classe et une matière = un « cours » (onglets de l'app Flutter).
        sourceFile: `${c.niveau}/${c.matiere}`,
        courseLabel: "cours",
      });
    }
  }

  /* ---------- Catalogue publié ---------- */

  const ordreNiveaux = donnees.niveaux.map((n) => n.nom);
  const rang = new Map(ordreNiveaux.map((n, i) => [n, i]));
  const rangNature = (n) => NATURES.indexOf(n);
  resources.sort(
    (a, b) =>
      (rang.get(a.niveau) ?? 9999) - (rang.get(b.niveau) ?? 9999) ||
      parNom(a.matiere, b.matiere) ||
      rangNature(a.nature) - rangNature(b.nature) ||
      parNom(a.titre, b.titre)
  );

  const avecRessources = new Set(resources.flatMap((r) => r.etablissements ?? []));
  const rangType = (t) => TYPES_ETABLISSEMENT.indexOf(t);
  const parCle = (liste, cle) => Object.fromEntries(liste.filter((x) => x[cle]).map((x) => [x.nom, x[cle]]));

  return {
    catalog: {
      version: CATALOG_VERSION,
      generatedAt: new Date().toISOString(),
      ordreNiveaux,
      styles: {
        niveaux: parCle(donnees.niveaux, "couleurs"),
        matieres: parCle(donnees.matieres, "couleurs"),
        icons: { niveaux: parCle(donnees.niveaux, "icone"), matieres: parCle(donnees.matieres, "icone") },
      },
      etablissements: donnees.etablissements
        .map((e, i) => ({ ...e, i }))
        .filter((e) => avecRessources.has(e.nom))
        .sort((a, b) => rangType(a.type) - rangType(b.type) || a.i - b.i)
        .map(({ nom, type }) => ({ nom, type })),
      resources,
    },
    issues,
    archived,
    donnees,
  };
}

/** Affiche les problèmes regroupés par gravité. Renvoie le nombre d'erreurs. */
export function printIssues(issues, { warnings = true, out = console } = {}) {
  const errors = issues.filter((i) => i.level === "error");
  const warns = issues.filter((i) => i.level === "warning");
  if (errors.length) {
    out.error(`\n✖ ${errors.length} erreur(s) :`);
    errors.forEach((i) => out.error(`  - ${i.file} : ${i.message}`));
  }
  if (warnings && warns.length) {
    out.warn(`\n⚠ ${warns.length} avertissement(s) :`);
    warns.forEach((i) => out.warn(`  - ${i.file} : ${i.message}`));
  }
  return errors.length;
}
