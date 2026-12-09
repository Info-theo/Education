#!/usr/bin/env node
// Liste des cours manquants, niveau par niveau, dans cours-manquants.txt.
//
// Une matière n'est considérée comme couverte que si elle a au moins un
// « vrai » cours : une ressource de nature « cours » sous forme de lien (une
// page ou un document de cours). Les exercices seuls, les vidéos et les
// ressources générales (Lumni, simulations…) ne suffisent pas.
//
// Usage : node tools/missing-courses.mjs [fichier de sortie]
//         (par défaut : cours-manquants.txt à la racine du dépôt)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "./catalog.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resourcesDir = process.env.RESOURCES_DIR || path.join(root, "Resources");
const outFile = path.resolve(process.argv[2] || path.join(root, "cours-manquants.txt"));

/* ---------- Matières attendues (programme simplifié) ---------- */

const PRIMAIRE = ["Français", "Mathématiques", "Anglais", "Histoire-Géographie", "Sciences", "EMC"];
const COLLEGE = ["Français", "Mathématiques", "Anglais", "Histoire-Géographie", "SVT", "Physique-Chimie", "Technologie", "EMC"];
const LV2 = ["Espagnol", "Allemand"];
const LYCEE = ["Français", "Mathématiques", "Anglais", "Espagnol", "Histoire-Géographie", "EMC"];
const SPE = ["Physique-Chimie", "SVT", "SES", "NSI (option)", "HLP"];
const PREPA_SCI = ["Mathématiques", "Physique-Chimie", "Informatique"];
const SUP = ["Mathématiques", "Physique-Chimie", "Informatique", "Économie-Gestion", "Sciences de l'ingénieur"];

const ATTENDU = {
  CP: PRIMAIRE.filter((m) => m !== "Sciences"),
  CE1: PRIMAIRE,
  CE2: PRIMAIRE,
  CM1: PRIMAIRE,
  CM2: PRIMAIRE,
  "6ème": COLLEGE,
  "5ème": [...COLLEGE, ...LV2],
  "4ème": [...COLLEGE, ...LV2],
  "3ème": [...COLLEGE, ...LV2],
  Seconde: [...LYCEE, "Physique-Chimie", "SVT", "SES", "SNT"],
  Première: [...LYCEE, "Enseignement scientifique", ...SPE],
  Terminale: [...LYCEE.filter((m) => m !== "Français"), "Philosophie", "Enseignement scientifique", ...SPE],
  MPSI: [...PREPA_SCI, "Sciences de l'ingénieur"],
  MP2I: [...PREPA_SCI, "Sciences de l'ingénieur"],
  PCSI: [...PREPA_SCI, "Sciences de l'ingénieur"],
  PTSI: [...PREPA_SCI, "Sciences de l'ingénieur"],
  "BCPST 1": [...PREPA_SCI, "SVT"],
  MP: PREPA_SCI,
  MPI: PREPA_SCI,
  PC: PREPA_SCI,
  PSI: [...PREPA_SCI, "Sciences de l'ingénieur"],
  PT: [...PREPA_SCI, "Sciences de l'ingénieur"],
  "BCPST 2": [...PREPA_SCI, "SVT"],
  "ECG 1": ["Mathématiques", "ESH", "Histoire-Géographie", "Anglais", "Philosophie"],
  "ECG 2": ["Mathématiques", "ESH", "Histoire-Géographie", "Anglais", "Philosophie"],
  Hypokhâgne: ["Français", "Philosophie", "Histoire-Géographie", "Anglais", "Langues anciennes"],
  Khâgne: ["Français", "Philosophie", "Histoire-Géographie", "Anglais", "Langues anciennes"],
  L1: [...SUP, "Lettres et sciences humaines"],
  L2: [...SUP, "Lettres et sciences humaines"],
  L3: [...SUP, "Lettres et sciences humaines"],
  M1: SUP,
  M2: SUP,
};

/* ---------- Comptage ---------- */

const { catalog } = loadCatalog(resourcesDir);
const estVraiCours = (r) => r.nature === "cours" && r.type !== "video";

/** compte[niveau][matière] = { cours, exercices, videos, autres } */
const compte = {};
for (const r of catalog.resources) {
  const c = ((compte[r.niveau] ??= {})[r.matiere] ??= { cours: 0, exercices: 0, videos: 0, autres: 0 });
  if (estVraiCours(r)) c.cours++;
  else if (r.nature === "exercices") c.exercices++;
  else if (r.type === "video" || r.type === "iframe") c.videos++;
  else c.autres++;
}

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
function detail(c) {
  const parts = [];
  if (c.exercices) parts.push(pluriel(c.exercices, "exercice"));
  if (c.videos) parts.push(pluriel(c.videos, "vidéo"));
  if (c.autres) parts.push(pluriel(c.autres, "ressource"));
  return parts.join(", ");
}

const niveaux = [...catalog.ordreNiveaux, ...Object.keys(compte).filter((n) => !catalog.ordreNiveaux.includes(n))];
const date = new Date().toLocaleDateString("fr-FR");
const lignes = [
  "COURS MANQUANTS",
  `Généré le ${date} par tools/missing-courses.mjs à partir de Resources/.`,
  "",
  "Une matière n'est couverte que si elle a au moins un vrai cours (nature « cours », page ou",
  "document, hors vidéo). Les exercices seuls, les vidéos et les ressources générales (Lumni…)",
  "ne comptent pas comme un cours. « ressource » = vidéos ou site général (Lumni, BBC, simulations…).",
  "Matières attendues : programme simplifié (tronc commun + spécialités les plus courantes).",
  "Pour ajouter un cours : Resources/<Niveau>/<Matière>/cours.json",
  "",
];

let totalSansCours = 0;
let totalVide = 0;
const parMatiere = {};

for (const niveau of niveaux) {
  const attendu = ATTENDU[niveau] ?? [];
  const present = compte[niveau] ?? {};
  const matieres = [...new Set([...attendu, ...Object.keys(present)])];

  const avecCours = [];
  const sansCours = [];
  const vides = [];
  for (const m of matieres) {
    const c = present[m];
    if (c?.cours) avecCours.push(`${m} (${c.cours})`);
    else if (c) sansCours.push(`${m} : ${detail(c)}`);
    else vides.push(m);
  }
  // Les matières hors programme attendu sans cours (EPS, Arts…) restent signalées, mais à part.
  const horsProgramme = sansCours.filter((l) => !attendu.includes(l.split(" : ")[0]));
  const aCompleter = sansCours.filter((l) => attendu.includes(l.split(" : ")[0]));

  lignes.push(niveau);
  lignes.push(`  ✓ Avec cours : ${avecCours.length ? avecCours.join(", ") : "aucun"}`);
  if (aCompleter.length) {
    lignes.push("  ✗ Pas de vrai cours (seulement exercices ou vidéos) :");
    for (const l of aCompleter) lignes.push(`      - ${l}`);
  }
  if (vides.length) lignes.push(`  ✗ Aucune ressource : ${vides.join(", ")}`);
  if (horsProgramme.length) lignes.push(`  · Hors programme attendu, sans cours : ${horsProgramme.join(" ; ")}`);
  if (!aCompleter.length && !vides.length) lignes.push("  Rien ne manque.");
  lignes.push("");

  totalSansCours += aCompleter.length;
  totalVide += vides.length;
  for (const l of aCompleter) (parMatiere[l.split(" : ")[0]] ??= []).push(niveau);
  for (const m of vides) (parMatiere[m] ??= []).push(niveau);
}

lignes.push("RÉCAPITULATIF PAR MATIÈRE (niveaux sans vrai cours)");
for (const [m, ns] of Object.entries(parMatiere).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "fr"))) {
  lignes.push(`  ${m} (${ns.length}) : ${ns.join(", ")}`);
}
lignes.push("");
lignes.push(
  `Total : ${totalSansCours + totalVide} cours manquants (${totalSansCours} avec seulement exercices ou vidéos, ${totalVide} sans aucune ressource).`
);

fs.writeFileSync(outFile, lignes.join("\n") + "\n");
console.log(`${path.relative(root, outFile)} : ${totalSansCours + totalVide} cours manquants.`);
