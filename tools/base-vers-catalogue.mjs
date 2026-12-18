#!/usr/bin/env node
// Exporte la base Supabase dans catalogue.json (forme canonique, triée : diffs lisibles).
//
// Usage :
//   node tools/base-vers-catalogue.mjs                  lit la base et réécrit catalogue.json
//   node tools/base-vers-catalogue.mjs --resume f.txt   écrit aussi un résumé des changements
//                                                       (message de commit du workflow)
//   node tools/base-vers-catalogue.mjs --comparer f.json
//                                   n'écrit rien : code de sortie 1 si la base diffère de f.json
//   node tools/base-vers-catalogue.mjs --depuis dump.json   lit un export brut au lieu de la base
//   node tools/base-vers-catalogue.mjs --sql            affiche la requête d'export
//
// La connexion se fait avec psql et la variable SUPABASE_DB_URL (chaîne « Session pooler »
// de Supabase, mot de passe compris). Lecture seule.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { CATALOGUE_FILE, ecrireCatalogue, lireCatalogue, normaliserCatalogue } from "./catalog.mjs";

const args = process.argv.slice(2);
const valeur = (nom) => {
  const i = args.indexOf(nom);
  return i >= 0 ? args[i + 1] : undefined;
};

// Une seule requête, qui renvoie tout le catalogue en JSON (archives comprises).
export const REQUETE = `
select json_build_object(
  'cycles', (select coalesce(json_agg(json_build_object('slug', slug, 'nom', nom, 'icone', icone, 'aide', aide) order by ordre), '[]') from cycles),
  'niveaux', (select coalesce(json_agg(json_build_object('nom', n.nom, 'slug', n.slug, 'cycle', c.slug, 'icone', n.icone, 'couleurs', n.couleurs) order by n.ordre), '[]')
              from niveaux n join cycles c on c.id = n.cycle_id),
  'matieres', (select coalesce(json_agg(json_build_object('nom', nom, 'slug', slug, 'icone', icone, 'couleurs', couleurs)), '[]') from matieres),
  'etablissements', (select coalesce(json_agg(json_build_object('nom', nom, 'type', type, 'ville', ville, 'url', url) order by id), '[]') from etablissements),
  'sources', (select coalesce(json_agg(json_build_object('nom', s.nom, 'url', s.url, 'etablissement', e.nom)), '[]')
              from sources s left join etablissements e on e.id = s.etablissement_id),
  'ressources', (select coalesce(json_agg(json_build_object(
                   'url', r.url, 'titre', r.titre, 'type', r.type, 'nature', r.nature, 'source', s.nom,
                   'langue', r.langue, 'chapitre', r.chapitre, 'parties', r.parties, 'titrePage', r.titre_page,
                   'statut', r.statut, 'motif', r.motif_archive,
                   'classements', (select coalesce(json_agg(json_build_object('niveau', n.nom, 'matiere', m.nom, 'titre', c.titre)), '[]')
                                   from classements c
                                   join niveaux n on n.id = c.niveau_id
                                   join matieres m on m.id = c.matiere_id
                                   where c.ressource_id = r.id))), '[]')
                 from ressources r left join sources s on s.id = r.source_id)
)`;

if (args.includes("--sql")) {
  console.log(REQUETE.trim() + ";");
  process.exit(0);
}

function lireBase() {
  const depuis = valeur("--depuis");
  if (depuis) return JSON.parse(fs.readFileSync(depuis, "utf8"));
  const url = process.env.SUPABASE_DB_URL;
  if (!url) {
    console.error("SUPABASE_DB_URL n'est pas défini.");
    process.exit(2);
  }
  const sortie = execFileSync("psql", [url, "--no-psqlrc", "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", REQUETE], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  return JSON.parse(sortie);
}

/** Ajouts, suppressions et modifications de ressources entre deux catalogues. */
function differences(avant, apres) {
  const index = (c) => new Map(c.ressources.map((r) => [r.url, JSON.stringify(r)]));
  const a = index(avant);
  const b = index(apres);
  const ajouts = [...b.keys()].filter((u) => !a.has(u));
  const retraits = [...a.keys()].filter((u) => !b.has(u));
  const modifs = [...b.keys()].filter((u) => a.has(u) && a.get(u) !== b.get(u));
  const archivages = modifs.filter((u) => JSON.parse(b.get(u)).statut === "archive" && JSON.parse(a.get(u)).statut !== "archive");
  const autres = JSON.stringify({ ...avant, ressources: [] }) !== JSON.stringify({ ...apres, ressources: [] });
  return { ajouts, retraits, modifs, archivages, autres };
}

function resume(d, apres) {
  const parties = [];
  if (d.ajouts.length) parties.push(`${d.ajouts.length} ajout${d.ajouts.length > 1 ? "s" : ""}`);
  const modifs = d.modifs.length - d.archivages.length;
  if (modifs) parties.push(`${modifs} modification${modifs > 1 ? "s" : ""}`);
  if (d.archivages.length) parties.push(`${d.archivages.length} archivage${d.archivages.length > 1 ? "s" : ""}`);
  if (d.retraits.length) parties.push(`${d.retraits.length} suppression${d.retraits.length > 1 ? "s" : ""}`);
  if (d.autres) parties.push("référentiels modifiés");
  const titre = `Catalogue : ${parties.join(", ") || "aucun changement"}`;
  const titreDe = (u) => apres.ressources.find((r) => r.url === u)?.titre ?? u;
  const lignes = [
    ...d.ajouts.slice(0, 30).map((u) => `+ ${titreDe(u)} (${u})`),
    ...d.retraits.slice(0, 30).map((u) => `- ${u}`),
  ];
  return [titre, "", ...lignes].join("\n").trim() + "\n";
}

const base = normaliserCatalogue(lireBase());

const comparer = valeur("--comparer");
if (comparer) {
  const fichier = normaliserCatalogue(lireCatalogue(comparer));
  if (JSON.stringify(fichier) === JSON.stringify(base)) {
    console.log("La base correspond au fichier.");
    process.exit(0);
  }
  console.error("La base a changé depuis ce fichier :\n" + resume(differences(fichier, base), base));
  process.exit(1);
}

const avant = fs.existsSync(CATALOGUE_FILE) ? normaliserCatalogue(lireCatalogue()) : normaliserCatalogue({});
const d = differences(avant, base);
ecrireCatalogue(base);
const texte = resume(d, base);
console.log(texte.trim());
const fichierResume = valeur("--resume");
if (fichierResume) fs.writeFileSync(fichierResume, texte);
