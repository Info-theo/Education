#!/usr/bin/env node
// Génère RESSOURCES.md : le tableau de toutes les ressources publiées,
// une ligne par matière, une colonne par niveau, un tableau par cycle.
//
// Le fichier est produit à partir de Resources/ : on ne le modifie pas à la main,
// on modifie les JSON puis on relance (build-catalog.mjs le fait aussi).
//
// Usage (depuis la racine du dépôt) :
//   node tools/build-table.mjs            écrit RESSOURCES.md
//   node tools/build-table.mjs --check    échoue si RESSOURCES.md n'est pas à jour
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "./catalog.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resourcesDir = process.env.RESOURCES_DIR ? path.resolve(process.env.RESOURCES_DIR) : path.join(repoRoot, "Resources");
const outFile = path.join(repoRoot, "RESSOURCES.md");

const CYCLES = [
  { label: "Primaire", levels: ["CP", "CE1", "CE2", "CM1", "CM2"] },
  { label: "Collège", levels: ["6ème", "5ème", "4ème", "3ème"] },
  { label: "Lycée", levels: ["Seconde", "Première", "Terminale"] },
  { label: "Prépa scientifique", levels: ["MPSI", "MP2I", "PCSI", "PTSI", "BCPST 1", "MP", "MPI", "PC", "PSI", "PT", "BCPST 2"] },
  { label: "Prépa éco et lettres", levels: ["ECG 1", "ECG 2", "Hypokhâgne", "Khâgne"] },
  { label: "Supérieur", levels: ["L1", "L2", "L3", "M1", "M2"] },
];

const NATURE = {
  cours: { icon: "📚", label: "cours complet" },
  exercices: { icon: "✏️", label: "exercices" },
  ressource: { icon: "🧰", label: "ressource" },
};

const isVideo = (r) => r.type === "video" || /(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(r.url).hostname);
const cellText = (s) => s.replace(/\|/g, "∣").replace(/\s+/g, " ").trim();

/** Une ressource dans une case : icône de nature (+ 🎬 si vidéo), lien, source. */
function item(r) {
  const n = NATURE[r.nature] ?? NATURE.ressource;
  const video = isVideo(r) ? " 🎬" : "";
  const parts = r.sousRessources?.length ? ` (${r.sousRessources.length} parties)` : "";
  return `${n.icon}${video} [${cellText(r.titre)}](${r.url})${parts}`;
}

export function buildTable(resources, ordreNiveaux = []) {
  const known = new Set(CYCLES.flatMap((c) => c.levels));
  const others = [...new Set(resources.map((r) => r.niveau))].filter((n) => !known.has(n));
  const cycles = [...CYCLES, ...(others.length ? [{ label: "Autres niveaux", levels: others }] : [])];
  const byNature = (k) => resources.filter((r) => (r.nature ?? "ressource") === k).length;

  const lines = [
    "# Tableau des ressources",
    "",
    "> Fichier généré à partir de `Resources/` par `node tools/build-table.mjs` (aussi lancé par",
    "> `node tools/build-catalog.mjs`). **Ne pas le modifier à la main** : modifie les fichiers",
    "> `Resources/<Niveau>/<Matière>/cours*.json`, puis relance la commande.",
    "",
    "**Version filtrable** (cours complets, exercices, ressources, vidéos ; par cycle) : page « Tableau » du site,",
    "[info-theo.github.io/Education/tableau/](https://info-theo.github.io/Education/tableau/).",
    "",
    `**${resources.length} ressources publiées** : ${byNature("cours")} cours complets, ${byNature("exercices")} exercices, ` +
      `${byNature("ressource")} ressources, dont ${resources.filter(isVideo).length} vidéos.`,
    "",
    "Légende : 📚 cours complet (propre au niveau, suit le programme) · ✏️ exercices · " +
      "🧰 ressource (outil, site général, révisions) · 🎬 vidéo · — rien pour l'instant",
    "",
  ];

  // Synthèse : nombre de cours complets / total par case.
  lines.push("## Vue d'ensemble", "", "Dans chaque case : cours complets / total des ressources.", "");
  for (const cycle of cycles) {
    const levels = cycle.levels.filter((n) => resources.some((r) => r.niveau === n));
    if (!levels.length) continue;
    const matieres = [...new Set(resources.filter((r) => levels.includes(r.niveau)).map((r) => r.matiere))].sort((a, b) =>
      a.localeCompare(b, "fr")
    );
    lines.push(`**${cycle.label}**`, "", `| Matière | ${levels.join(" | ")} |`, `|---|${levels.map(() => ":---:").join("|")}|`);
    for (const m of matieres) {
      const cells = levels.map((n) => {
        const here = resources.filter((r) => r.niveau === n && r.matiere === m);
        return here.length ? `${here.filter((r) => r.nature === "cours").length} / ${here.length}` : "—";
      });
      lines.push(`| ${m} | ${cells.join(" | ")} |`);
    }
    lines.push("");
  }

  // Détail : une case = la liste des ressources.
  for (const cycle of cycles) {
    const levels = cycle.levels.filter((n) => resources.some((r) => r.niveau === n));
    if (!levels.length) continue;
    const matieres = [...new Set(resources.filter((r) => levels.includes(r.niveau)).map((r) => r.matiere))].sort((a, b) =>
      a.localeCompare(b, "fr")
    );
    lines.push(`## ${cycle.label}`, "", `| Matière | ${levels.join(" | ")} |`, `|---|${levels.map(() => "---").join("|")}|`);
    for (const m of matieres) {
      const cells = levels.map((n) => {
        const here = resources
          .filter((r) => r.niveau === n && r.matiere === m)
          .sort((a, b) => Object.keys(NATURE).indexOf(a.nature) - Object.keys(NATURE).indexOf(b.nature));
        return here.length ? here.map(item).join("<br>") : "—";
      });
      lines.push(`| **${m}** | ${cells.join(" | ")} |`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { catalog } = loadCatalog(resourcesDir);
  const md = buildTable(catalog.resources, catalog.ordreNiveaux);
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8").replace(/\r\n/g, "\n") : "";
    if (current !== md) {
      console.error("RESSOURCES.md n'est pas à jour : lance node tools/build-table.mjs");
      process.exit(1);
    }
    console.log("RESSOURCES.md est à jour.");
  } else {
    fs.writeFileSync(outFile, md);
    console.log(`→ ${path.relative(repoRoot, outFile)}`);
  }
}
