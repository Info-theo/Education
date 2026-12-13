#!/usr/bin/env node
// Génère le SQL d'import du dossier Resources/ vers la base Supabase
// (schéma : supabase/migrations/20261211000000_schema_initial.sql).
//
// Usage : node tools/export-supabase.mjs [fichier de sortie]
//         (par défaut : supabase/seed.sql)
//
// Puis, au choix :
//  * coller le fichier dans l'éditeur SQL du tableau de bord Supabase ;
//  * ou, avec la CLI Supabase : il est rejoué automatiquement par « supabase db reset »
//    (base locale), ou : psql "$SUPABASE_DB_URL" -f supabase/seed.sql
//
// Le script est rejouable : il met à jour par clé naturelle (slug, nom, url) sans
// toucher aux notes, favoris, suggestions ni à l'état des liens déjà en base.
// Il n'a besoin d'aucune clé ni d'aucun accès réseau.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, printIssues } from "./catalog.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resourcesDir = process.env.RESOURCES_DIR || path.join(root, "Resources");
const outFile = path.resolve(process.argv[2] || path.join(root, "supabase", "seed.sql"));

/* ---------- Données sources ---------- */

const { catalog, issues, archived } = loadCatalog(resourcesDir);
if (printIssues(issues, { warnings: false }) > 0) {
  console.error("Erreurs dans Resources/ : corrigez-les avant l'export.");
  process.exit(1);
}
const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8").replace(/^﻿/, ""));
const generic = readJson(path.join(resourcesDir, "generic_data.json"));
const etabFile = path.join(resourcesDir, "etablissements.json");
const etabData = fs.existsSync(etabFile) ? readJson(etabFile) : { etablissements: [] };

// Cycles : aujourd'hui codés en dur dans les pages ; ils deviennent des données.
const CYCLES = [
  { slug: "primaire", nom: "Primaire", icone: "🎒", aide: "Du CP au CM2", niveaux: ["CP", "CE1", "CE2", "CM1", "CM2"] },
  { slug: "college", nom: "Collège", icone: "🏫", aide: "De la 6ème à la 3ème", niveaux: ["6ème", "5ème", "4ème", "3ème"] },
  { slug: "lycee", nom: "Lycée", icone: "🎓", aide: "De la Seconde à la Terminale", niveaux: ["Seconde", "Première", "Terminale"] },
  { slug: "prepa-sci", nom: "Prépa scientifique", icone: "📐", aide: "MPSI, PCSI, PTSI, BCPST… (CPGE)", niveaux: ["MPSI", "MP2I", "PCSI", "PTSI", "BCPST 1", "MP", "MPI", "PC", "PSI", "PT", "BCPST 2"] },
  { slug: "prepa-eco-lettres", nom: "Prépa éco et lettres", icone: "🏛️", aide: "ECG, hypokhâgne, khâgne (CPGE)", niveaux: ["ECG 1", "ECG 2", "Hypokhâgne", "Khâgne"] },
  { slug: "superieur", nom: "Supérieur", icone: "🔬", aide: "Licence et master", niveaux: ["L1", "L2", "L3", "M1", "M2"] },
  { slug: "autres", nom: "Autres", icone: "📦", aide: "Autres niveaux", niveaux: [] },
];

/* ---------- Utilitaires SQL ---------- */

const q = (v) => (v === null || v === undefined || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const qj = (v) => `${q(JSON.stringify(v ?? {}))}::jsonb`;
const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const values = (rows) => rows.map((r) => `  (${r.join(", ")})`).join(",\n");
const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};

/** Page d'accueil d'une source (comme la page Remerciements) ; la ressource elle-même pour les plateformes. */
function siteUrl(url) {
  const u = new URL(url);
  const platform = /(^|\.)(youtube\.com|youtu\.be|forge\.apps\.education\.fr|jimdofree\.com)$/.test(u.hostname);
  return platform ? url : `${u.protocol}//${u.hostname}/`;
}

/** Valeur la plus fréquente ; à égalité, la première rencontrée. */
function plusFrequent(list) {
  const counts = new Map();
  for (const v of list) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].reduce((best, cur) => (cur[1] > best[1] ? cur : best))[0];
}

/* ---------- Référentiels ---------- */

const ordreNiveaux = [
  ...catalog.ordreNiveaux,
  ...[...new Set(catalog.resources.map((r) => r.niveau))].filter((n) => !catalog.ordreNiveaux.includes(n)),
];
const cycleOf = (n) => CYCLES.find((c) => c.niveaux.includes(n))?.slug ?? "autres";
const matieres = [...new Set([...Object.keys(generic.styles?.matieres ?? {}), ...catalog.resources.map((r) => r.matiere)])].sort(
  (a, b) => a.localeCompare(b, "fr")
);

const etablissements = (etabData.etablissements ?? []).map((e) => ({
  nom: e.nom.normalize("NFC"),
  type: e.type || "Autres",
  motifs: (e.motifs ?? []).map((m) => m.normalize("NFC").toLocaleLowerCase("fr")),
}));
/** Premier établissement dont un motif figure dans le nom de la source. */
const etablissementDe = (source) =>
  etablissements.find((e) => e.motifs.some((m) => source.toLocaleLowerCase("fr").includes(m)))?.nom ?? null;

/* ---------- Ressources : une par URL ---------- */

const parUrl = new Map();
for (const r of catalog.resources) parUrl.set(r.url, [...(parUrl.get(r.url) ?? []), r]);

const ressources = [];
const classements = [];
for (const [url, entrees] of parUrl) {
  const titre = plusFrequent(entrees.map((r) => r.titre));
  // Source la plus précise (« Planet-Terre (ENS de Lyon) » plutôt que « ENS de Lyon »).
  const source = entrees.map((r) => r.source).filter(Boolean).sort((a, b) => b.length - a.length)[0] ?? null;
  const parties = entrees.find((r) => r.sousRessources?.length)?.sousRessources ?? [];
  ressources.push({
    url,
    titre,
    type: plusFrequent(entrees.map((r) => r.type)),
    nature: entrees.some((r) => r.nature === "cours") ? "cours" : plusFrequent(entrees.map((r) => r.nature)),
    source,
    chapitre: plusFrequent(entrees.map((r) => r.chapitre || "")) || null,
    parties: parties.map(({ titre: t, url: u }) => ({ titre: t, url: u })),
    titrePage: entrees.find((r) => r.titrePage)?.titrePage ?? null,
    langue: entrees.find((r) => r.langue && r.langue !== "fr")?.langue ?? "fr",
    statut: "actif",
    motif: null,
  });
  const vus = new Set();
  for (const r of entrees) {
    const cle = `${r.niveau}|${r.matiere}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    classements.push({ url, niveau: r.niveau, matiere: r.matiere, titre: r.titre === titre ? null : r.titre });
  }
}

// Archivées : gardées (statut « archive ») sauf si le lien est actif ailleurs ou n'est pas une URL web.
let archivesIgnorees = 0;
for (const a of archived) {
  if (parUrl.has(a.url) || !/^https?:$/.test((() => { try { return new URL(a.url).protocol; } catch { return ""; } })())) {
    archivesIgnorees++;
    continue;
  }
  const [niveau, matiere] = a.sourceFile.split("/");
  ressources.push({ url: a.url, titre: a.titre, type: "link", nature: "ressource", source: null, chapitre: null, parties: [], titrePage: a.titrePage ?? null, langue: "fr", statut: "archive", motif: a.motif || null });
  classements.push({ url: a.url, niveau, matiere, titre: null });
  parUrl.set(a.url, []);
}

const sources = [...new Set(ressources.map((r) => r.source).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
/** URL d'accueil d'une source : celle de sa première ressource. */
const sourceUrl = (nom) => {
  const r = ressources.find((x) => x.source === nom && hostOf(x.url));
  return r ? siteUrl(r.url) : null;
};

/* ---------- SQL ---------- */

const sql = [];
sql.push(`-- Généré par tools/export-supabase.mjs le ${new Date().toISOString()} : ne pas modifier à la main.`);
sql.push(`-- ${ressources.length} ressources (${ressources.filter((r) => r.statut === "archive").length} archivées), ${classements.length} classements, ${sources.length} sources.`);
sql.push("begin;", "");

sql.push("-- Cycles");
sql.push(`insert into cycles (slug, nom, icone, aide, ordre) values
${values(CYCLES.map((c, i) => [q(c.slug), q(c.nom), q(c.icone), q(c.aide), i + 1]))}
on conflict (slug) do update set nom = excluded.nom, icone = excluded.icone, aide = excluded.aide, ordre = excluded.ordre;`, "");

sql.push("-- Niveaux");
sql.push(`insert into niveaux (slug, nom, cycle_id, ordre, icone, couleurs)
select v.slug, v.nom, c.id, v.ordre, v.icone, v.couleurs
from (values
${values(ordreNiveaux.map((n, i) => [q(slugify(n)), q(n), q(cycleOf(n)), i + 1, q(generic.styles?.icons?.niveaux?.[n]), qj(generic.styles?.niveaux?.[n])]))}
) as v (slug, nom, cycle, ordre, icone, couleurs)
join cycles c on c.slug = v.cycle
on conflict (slug) do update set nom = excluded.nom, cycle_id = excluded.cycle_id, ordre = excluded.ordre,
  icone = excluded.icone, couleurs = excluded.couleurs;`, "");

sql.push("-- Matières");
sql.push(`insert into matieres (slug, nom, icone, couleurs) values
${values(matieres.map((m) => [q(slugify(m)), q(m), q(generic.styles?.icons?.matieres?.[m]), qj(generic.styles?.matieres?.[m])]))}
on conflict (slug) do update set nom = excluded.nom, icone = excluded.icone, couleurs = excluded.couleurs;`, "");

if (etablissements.length) {
  sql.push("-- Établissements");
  sql.push(`insert into etablissements (nom, type) values
${values(etablissements.map((e) => [q(e.nom), q(e.type)]))}
on conflict (nom) do update set type = excluded.type;`, "");
}

sql.push("-- Sources (avec leur établissement)");
sql.push(`insert into sources (nom, url, etablissement_id)
select v.nom, v.url, e.id
from (values
${values(sources.map((s) => [q(s), q(sourceUrl(s)), `${q(etablissementDe(s))}::text`]))}
) as v (nom, url, etablissement)
left join etablissements e on e.nom = v.etablissement
on conflict (nom) do update set url = excluded.url, etablissement_id = excluded.etablissement_id;`, "");

sql.push("-- Ressources (l'état des liens et les notes déjà en base sont conservés)");
sql.push(`insert into ressources (url, titre, type, nature, source_id, chapitre, parties, titre_page, langue, statut, motif_archive)
select v.url, v.titre, v.type, v.nature, s.id, v.chapitre, v.parties, v.titre_page, v.langue, v.statut, v.motif
from (values
${values(ressources.map((r) => [q(r.url), q(r.titre), q(r.type), q(r.nature), `${q(r.source)}::text`, `${q(r.chapitre)}::text`, `${q(JSON.stringify(r.parties))}::jsonb`, `${q(r.titrePage)}::text`, q(r.langue), q(r.statut), `${q(r.motif)}::text`]))}
) as v (url, titre, type, nature, source, chapitre, parties, titre_page, langue, statut, motif)
left join sources s on s.nom = v.source
on conflict (url) do update set titre = excluded.titre, type = excluded.type, nature = excluded.nature,
  source_id = excluded.source_id, chapitre = excluded.chapitre, parties = excluded.parties,
  titre_page = excluded.titre_page, langue = excluded.langue, statut = excluded.statut, motif_archive = excluded.motif_archive;`, "");

sql.push("-- Classements : remplacés pour les ressources importées");
sql.push(`create temporary table import_classements (url text, niveau text, matiere text, titre text) on commit drop;
insert into import_classements values
${values(classements.map((c) => [q(c.url), q(c.niveau), q(c.matiere), `${q(c.titre)}::text`]))};

delete from classements
where ressource_id in (select r.id from ressources r join import_classements i on i.url = r.url);

insert into classements (ressource_id, niveau_id, matiere_id, titre)
select r.id, n.id, m.id, i.titre
from import_classements i
join ressources r on r.url = i.url
join niveaux n on n.nom = i.niveau
join matieres m on m.nom = i.matiere
on conflict do nothing;`, "");

sql.push("commit;");

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, sql.join("\n") + "\n");
console.log(
  `${path.relative(root, outFile)} : ${ressources.length} ressources (${catalog.resources.length} entrées JSON), ` +
    `${classements.length} classements, ${sources.length} sources, ${ordreNiveaux.length} niveaux, ${matieres.length} matières` +
    (archivesIgnorees ? ` ; ${archivesIgnorees} archive(s) ignorée(s) (lien actif ailleurs ou URL invalide).` : ".")
);
