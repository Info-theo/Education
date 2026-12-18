#!/usr/bin/env node
// Génère le SQL qui importe catalogue.json dans la base Supabase.
//
// Usage : node tools/catalogue-vers-sql.mjs [fichier de sortie] [--supprimer]
//         (par défaut : supabase/seed.sql)
//
//   --supprimer   supprime aussi de la base les ressources absentes du fichier
//                 (avec leurs notes et favoris). Utilisé par le workflow de synchronisation,
//                 qui vérifie d'abord que la base n'a pas changé depuis le dernier export.
//
// Puis : psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/seed.sql
// (ou coller le fichier dans l'éditeur SQL de Supabase). Tout se fait dans une transaction.
//
// Le script est rejouable : il met à jour par clé naturelle (slug, nom, url) sans toucher
// aux notes, favoris, suggestions ni à l'état des liens. Aucun accès réseau.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, printIssues } from "./catalog.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const supprimer = args.includes("--supprimer");
const outFile = path.resolve(args.find((a) => !a.startsWith("--")) || path.join(root, "supabase", "seed.sql"));

const { issues, donnees } = loadCatalog();
if (printIssues(issues, { warnings: false }) > 0) {
  console.error("Erreurs dans catalogue.json : corrige-les avant l'import.");
  process.exit(1);
}

const q = (v) => (v === null || v === undefined || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const qt = (v) => `${q(v)}::text`;
const qj = (v, vide = {}) => `${q(JSON.stringify(v ?? vide))}::jsonb`;
const values = (rows) => rows.map((r) => `  (${r.join(", ")})`).join(",\n");

const { cycles, niveaux, matieres, etablissements, sources, ressources } = donnees;
const classements = ressources.flatMap((r) => (r.classements ?? []).map((c) => ({ url: r.url, ...c })));

const sql = [
  `-- Généré par tools/catalogue-vers-sql.mjs à partir de catalogue.json : ne pas modifier à la main.`,
  `-- ${ressources.length} ressources, ${classements.length} classements, ${sources.length} sources.`,
  "begin;",
  "",
  "-- Cycles",
  `insert into cycles (slug, nom, icone, aide, ordre) values
${values(cycles.map((c, i) => [q(c.slug), q(c.nom), q(c.icone), q(c.aide), i + 1]))}
on conflict (slug) do update set nom = excluded.nom, icone = excluded.icone, aide = excluded.aide, ordre = excluded.ordre;`,
  "",
  "-- Niveaux (dans l'ordre d'affichage)",
  `insert into niveaux (slug, nom, cycle_id, ordre, icone, couleurs)
select v.slug, v.nom, c.id, v.ordre, v.icone, v.couleurs
from (values
${values(niveaux.map((n, i) => [q(n.slug), q(n.nom), q(n.cycle), i + 1, qt(n.icone), qj(n.couleurs)]))}
) as v (slug, nom, cycle, ordre, icone, couleurs)
join cycles c on c.slug = v.cycle
on conflict (slug) do update set nom = excluded.nom, cycle_id = excluded.cycle_id, ordre = excluded.ordre,
  icone = excluded.icone, couleurs = excluded.couleurs;`,
  "",
  "-- Matières",
  `insert into matieres (slug, nom, icone, couleurs) values
${values(matieres.map((m) => [q(m.slug), q(m.nom), qt(m.icone), qj(m.couleurs)]))}
on conflict (slug) do update set nom = excluded.nom, icone = excluded.icone, couleurs = excluded.couleurs;`,
  "",
];

if (etablissements.length) {
  sql.push(
    "-- Établissements",
    `insert into etablissements (nom, type, ville, url) values
${values(etablissements.map((e) => [q(e.nom), q(e.type), qt(e.ville), qt(e.url)]))}
on conflict (nom) do update set type = excluded.type, ville = excluded.ville, url = excluded.url;`,
    ""
  );
}

sql.push(
  "-- Sources (avec leur établissement)",
  `insert into sources (nom, url, etablissement_id)
select v.nom, v.url, e.id
from (values
${values(sources.map((s) => [q(s.nom), qt(s.url), qt(s.etablissement)]))}
) as v (nom, url, etablissement)
left join etablissements e on e.nom = v.etablissement
on conflict (nom) do update set url = excluded.url, etablissement_id = excluded.etablissement_id;`,
  "",
  "-- Ressources (l'état des liens, les notes et les favoris déjà en base sont conservés)",
  `insert into ressources (url, titre, type, nature, source_id, chapitre, parties, titre_page, langue, statut, motif_archive)
select v.url, v.titre, v.type, v.nature, s.id, v.chapitre, v.parties, v.titre_page, v.langue, v.statut, v.motif
from (values
${values(
  ressources.map((r) => [
    q(r.url), q(r.titre), q(r.type ?? "link"), q(r.nature), qt(r.source), qt(r.chapitre),
    qj(r.parties, []), qt(r.titrePage), q(r.langue ?? "fr"), q(r.statut ?? "actif"), qt(r.motif),
  ])
)}
) as v (url, titre, type, nature, source, chapitre, parties, titre_page, langue, statut, motif)
left join sources s on s.nom = v.source
on conflict (url) do update set titre = excluded.titre, type = excluded.type, nature = excluded.nature,
  source_id = excluded.source_id, chapitre = excluded.chapitre, parties = excluded.parties,
  titre_page = excluded.titre_page, langue = excluded.langue, statut = excluded.statut, motif_archive = excluded.motif_archive;`,
  "",
  "-- Classements : remplacés pour les ressources du fichier",
  `create temporary table import_classements (url text, niveau text, matiere text, titre text) on commit drop;
insert into import_classements values
${values(classements.map((c) => [q(c.url), q(c.niveau), q(c.matiere), qt(c.titre)]))};

delete from classements
where ressource_id in (select r.id from ressources r where r.url in (select url from import_classements));

insert into classements (ressource_id, niveau_id, matiere_id, titre)
select r.id, n.id, m.id, i.titre
from import_classements i
join ressources r on r.url = i.url
join niveaux n on n.nom = i.niveau
join matieres m on m.nom = i.matiere
on conflict do nothing;`,
  ""
);

if (supprimer) {
  sql.push(
    "-- Ressources retirées du fichier",
    `delete from ressources where url not in (
${ressources.map((r) => `  ${q(r.url)}`).join(",\n")}
);`,
    ""
  );
}

sql.push("commit;");
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, sql.join("\n") + "\n");
console.log(
  `${path.relative(root, outFile)} : ${ressources.length} ressources, ${classements.length} classements, ` +
    `${sources.length} sources, ${niveaux.length} niveaux, ${matieres.length} matières` +
    (supprimer ? " (avec suppression des ressources absentes)." : ".")
);
