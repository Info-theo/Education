#!/usr/bin/env node
// Repère la liste des chapitres des cours du catalogue qui n'en ont pas encore (champ « parties »),
// pour qu'on puisse la déplier sur les cartes du site.
//
// Usage (depuis la racine du dépôt) :
//   node tools/extraire-chapitres.mjs                       propose : écrit chapitres-proposes.json et .md (locaux)
//   node tools/extraire-chapitres.mjs --nature cours,exercices   natures à traiter (défaut : cours ; « tout » pour toutes)
//   node tools/extraire-chapitres.mjs --depuis <commit>     ne traite que les ressources ajoutées depuis ce commit
//                                                           (toutes natures, sauf si --nature est donné)
//   node tools/extraire-chapitres.mjs --appliquer           recopie dans catalogue.json les propositions
//                                                           « sûres » de chapitres-proposes.json
//   node tools/extraire-chapitres.mjs --appliquer --aussi-incertaines
//
// Méthode, page par page :
//   1. la page du cours est téléchargée ; on garde la zone de contenu (main, article, sinon le corps
//      sans en-tête, menu, pied de page ni barre latérale) ;
//   2. on relève ses liens vers le même site, situés « sous » l'adresse du cours (même dossier ou
//      sous-dossier), ou vers des documents (PDF…) du même site ;
//   3. on écarte les liens de service (accueil, contact, mentions légales, connexion…) et les doublons ;
//   4. la proposition est « sûre » si elle compte de 3 à 60 chapitres et que la plupart des intitulés
//      ressemblent à des chapitres (numéro, « chapitre », « séquence », « thème »…, ou titres de longueur
//      raisonnable), « incertaine » sinon. Au-delà de 60 liens, on ne garde que ceux qui ressemblent à
//      des chapitres.
// Playlists YouTube : chaque vidéo de la playlist devient un chapitre (proposition « sûre »).
// Les autres vidéos et les ressources qui ont déjà des chapitres ne sont pas traitées.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ecrireCatalogue, lireCatalogue } from "./catalog.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const argValue = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const PROPOSITIONS = path.join(repoRoot, "chapitres-proposes.json");
const DEPUIS = argValue("--depuis");
const NATURES = new Set(argValue("--nature", DEPUIS ? "tout" : "cours").split(","));
const natureOk = (n) => NATURES.has("tout") || NATURES.has(n);
const TIMEOUT_MS = 20000;
const CONCURRENCE = 8;
const MAX_CHAPITRES = 60;
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";

/* ------------------------------------------------------------------ */
/* Application des propositions                                        */
/* ------------------------------------------------------------------ */

if (args.includes("--appliquer")) {
  const { propositions } = JSON.parse(fs.readFileSync(PROPOSITIONS, "utf8"));
  const aussiIncertaines = args.includes("--aussi-incertaines");
  const cat = lireCatalogue();
  const parUrl = new Map(cat.ressources.map((r) => [r.url, r]));
  let n = 0;
  for (const p of propositions) {
    if (!p.chapitres?.length || p.exclue) continue;
    if (p.confiance !== "sure" && !aussiIncertaines) continue;
    const r = parUrl.get(p.url);
    if (!r || r.parties?.length) continue;
    r.parties = p.chapitres.map(({ titre, url }) => ({ titre, url }));
    n++;
  }
  ecrireCatalogue(cat);
  console.log(`${n} cours ont maintenant leurs chapitres dans catalogue.json.`);
  process.exit(0);
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

const ENTITES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", ucirc: "û", icirc: "î", ugrave: "ù", rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", hellip: "…", ndash: "–", mdash: "—", deg: "°" };
const decoder = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITES[n.toLowerCase()] ?? m);
const texte = (html) => decoder(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/** Liens de service, jamais des chapitres. */
const SERVICE =
  /^(revenir\b.*|accueil|home|retour|haut de page|menu|contact|mentions? l[ée]gales?|cr[ée]dits?|plan du site|connexion|se connecter|s'inscrire|inscription|recherche|rechercher|imprimer|partager|cookies?|confidentialit[ée]|politique|cgu|[àa] propos|qui sommes[- ]nous|newsletter|lire la suite|en savoir plus|suivant|pr[ée]c[ée]dent|page suivante|page pr[ée]c[ée]dente|voir plus|tout voir|\d+|«|»|‹|›|<|>|\.\.\.|…)$/i;
/** Noms de dossiers sans contenu propre (matière, année scolaire). */
const GENERIQUE =
  /^(math[ée]matiques( appliqu[ée]es| approfondies)?|physique(-chimie)?|chimie|informatique|svt|biologie|g[ée]ologie|fran[cç]ais|philosophie|histoire|g[ée]ographie|\d{4}\s*[-–/]\s*\d{4})$/i;
/** Intitulés qui ressemblent à des chapitres. */
const RESSEMBLE =
  /^(\s*(chap(itre)?\.?|le[cç]on|s[ée]quence|s[ée]ance|th[èe]me|partie|module|unit[ée]|semaine|cours|td|tp|ds|fiche|activit[ée]|notion|sujet)\b|\s*[ivxlc]+[\s.:–-]|\s*\d+[\s.:–)-])/i;
/** Documents qu'on accepte comme chapitre même hors du dossier du cours. */
const DOCUMENT = /\.(pdf|docx?|odt|pptx?|odp)(\?|$)|download\?id=|[?&]id=\d+/i;

async function telecharger(url) {
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controleur.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml", "Accept-Language": "fr,en;q=0.5" },
    });
    if (!res.ok) return { erreur: `HTTP ${res.status}` };
    if (!(res.headers.get("content-type") ?? "").includes("html")) return { erreur: "pas une page HTML" };
    const html = await res.text();
    return { url: res.url, html };
  } catch (e) {
    return { erreur: e.name === "AbortError" ? "délai dépassé" : e.cause?.code ?? e.message };
  } finally {
    clearTimeout(minuteur);
  }
}

/** Zone de contenu : main / article / corps sans en-tête, menus, pied de page ni barres latérales. */
function contenu(html) {
  let h = html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, " ");
  const main = h.match(/<main\b[\s\S]*?<\/main>/i)?.[0];
  const articles = h.match(/<article\b[\s\S]*?<\/article>/gi);
  if (main) h = main;
  else if (articles && articles.length === 1) h = articles[0];
  h = h.replace(/<(header|nav|footer|aside)\b[\s\S]*?<\/\1>/gi, " ");
  h = h.replace(/<(div|ul|section)\b[^>]*(class|id)=["'][^"']*\b(menu|navbar|nav|sidebar|breadcrumb|footer|header|widget|share|social|cookie)\w*\b[^"']*["'][^>]*>[\s\S]*?<\/\1>/gi, " ");
  return h;
}

/** Dossier de l'adresse du cours : https://site/a/b/page.html → https://site/a/b/ */
const dossier = (u) => {
  const x = new URL(u);
  x.search = "";
  x.hash = "";
  if (!x.pathname.endsWith("/")) x.pathname = x.pathname.replace(/[^/]*$/, "");
  return x.href;
};

function chapitresDe(page, urlCours) {
  const base = new URL(page.url);
  const prefixe = dossier(page.url);
  const prefixeCours = dossier(urlCours);
  const vus = new Set([page.url.replace(/#.*$/, ""), urlCours.replace(/#.*$/, "")]);
  const out = [];
  const re = /<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of contenu(page.html).matchAll(re)) {
    const brut = decoder(m[1] ?? m[2] ?? "").trim();
    if (!brut || /^(#|mailto:|tel:|javascript:)/i.test(brut)) continue;
    let u;
    try {
      u = new URL(brut, page.url);
    } catch {
      continue;
    }
    u.hash = "";
    const href = u.href;
    if (u.hostname !== base.hostname || vus.has(href)) continue;
    const doc = DOCUMENT.test(href);
    if (!doc && !href.startsWith(prefixe) && !href.startsWith(prefixeCours)) continue;
    if (/\/(tag|category|categorie|author|auteur|feed|wp-login|wp-admin|login|search)\b|[?&](replytocom|share|print)=/i.test(href)) continue;
    let titre = texte(m[3]);
    if (!titre) titre = decoder(m[0].match(/\btitle=["']([^"']+)["']/i)?.[1] ?? "").trim();
    if (!titre) titre = decoder(m[0].match(/\balt=["']([^"']+)["']/i)?.[1] ?? "").trim();
    titre = titre.replace(/\s*[|›»→]\s*$/, "").trim();
    if (titre.length < 3 || titre.length > 140 || SERVICE.test(titre)) continue;
    // Chemin de dossier sur cahier-de-prepa (« Maths/Cours/Chap 9 ») : on garde la dernière partie.
    if (/cahier-de-prepa\.fr$/.test(base.hostname) && (titre.match(/\//g) ?? []).length >= 2) {
      const fin = titre.split("/").map((x) => x.trim()).filter(Boolean).pop();
      if (fin && fin.length >= 3) titre = fin;
    }
    if (GENERIQUE.test(titre) || /↗\s*$/.test(titre) || /^(https?:\/\/|www\.)/i.test(titre)) continue;
    vus.add(href);
    out.push({ titre, url: href });
  }
  // Doublons de titre (même chapitre en lien texte et en lien image) : on garde le premier.
  const parTitre = new Set();
  return out.filter((c) => {
    const k = c.titre.toLowerCase();
    if (parTitre.has(k)) return false;
    parTitre.add(k);
    return true;
  });
}

function evaluer(chapitres) {
  let liste = chapitres;
  if (liste.length > MAX_CHAPITRES) liste = liste.filter((c) => RESSEMBLE.test(c.titre));
  if (liste.length > MAX_CHAPITRES || liste.length < 3) return { chapitres: liste.length < 3 ? liste : [], confiance: "aucune" };
  const ressemblent = liste.filter((c) => RESSEMBLE.test(c.titre)).length / liste.length;
  const longueurOk = liste.filter((c) => c.titre.length >= 6 && c.titre.length <= 110).length / liste.length;
  return { chapitres: liste, confiance: ressemblent >= 0.5 || longueurOk >= 0.9 ? "sure" : "incertaine", ressemblent: Math.round(ressemblent * 100) };
}

/* ------------------------------------------------------------------ */
/* Playlists YouTube                                                   */
/* ------------------------------------------------------------------ */

// La page publique de la playlist contient ses premières vidéos (jusqu'à 100) dans ytInitialData.
async function videosDePlaylist(url) {
  const id = new URL(url).searchParams.get("list");
  try {
    const rep = await fetch(`https://www.youtube.com/playlist?list=${id}&hl=fr`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "fr", Cookie: "CONSENT=YES+1; SOCS=CAI" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const json = (await rep.text()).match(/var ytInitialData = (\{.*?\});<\/script>/s)?.[1];
    const chapitres = [];
    const vues = new Set();
    const visiter = (o) => {
      if (!o || typeof o !== "object") return;
      const v = o.playlistVideoRenderer;
      const l = o.lockupViewModel;
      const vid = v?.videoId ?? (/VIDEO/.test(l?.contentType ?? "") ? l.contentId : null);
      const titre = v ? (v.title?.runs?.[0]?.text ?? v.title?.simpleText) : l?.metadata?.lockupMetadataViewModel?.title?.content;
      if (vid && titre && !vues.has(vid)) {
        vues.add(vid);
        chapitres.push({ titre, url: `https://www.youtube.com/watch?v=${vid}&list=${id}` });
      }
      for (const k in o) visiter(o[k]);
    };
    if (json) visiter(JSON.parse(json));
    return { chapitres, confiance: chapitres.length ? "sure" : "aucune" };
  } catch (e) {
    return { erreur: String(e.message ?? e), chapitres: [], confiance: "aucune" };
  }
}

/* ------------------------------------------------------------------ */
/* Proposition                                                         */
/* ------------------------------------------------------------------ */

const cat = lireCatalogue();
const anciennes = DEPUIS
  ? new Set(JSON.parse(execFileSync("git", ["show", `${DEPUIS}:catalogue.json`], { cwd: repoRoot, maxBuffer: 1e8 }).toString()).ressources.map((r) => r.url))
  : null;
const estPlaylist = (u) => /youtube\.com\/.*[?&]list=/.test(u);
const aTraiter = cat.ressources.filter(
  (r) =>
    natureOk(r.nature) &&
    !r.parties?.length &&
    r.statut !== "archive" &&
    (!anciennes || !anciennes.has(r.url)) &&
    (estPlaylist(r.url) || (r.type !== "video" && !/youtube\.com|youtu\.be|dailymotion|vimeo/.test(r.url)))
);
console.error(`${aTraiter.length} ressources à examiner.`);

let suivant = 0;
let faits = 0;
const propositions = new Array(aTraiter.length);
await Promise.all(
  Array.from({ length: CONCURRENCE }, async () => {
    while (suivant < aTraiter.length) {
      const i = suivant++;
      const r = aTraiter[i];
      if (estPlaylist(r.url)) {
        propositions[i] = { url: r.url, titre: r.titre, ...(await videosDePlaylist(r.url)) };
        faits++;
        continue;
      }
      const page = await telecharger(r.url);
      propositions[i] = page.erreur
        ? { url: r.url, titre: r.titre, erreur: page.erreur, chapitres: [], confiance: "aucune" }
        : { url: r.url, titre: r.titre, ...evaluer(chapitresDe(page, r.url)) };
      faits++;
      if (process.stderr.isTTY) process.stderr.write(`\rPages : ${faits}/${aTraiter.length}   `);
    }
  })
);
if (process.stderr.isTTY) process.stderr.write("\n");

const compte = (c) => propositions.filter((p) => p.confiance === c).length;
fs.writeFileSync(PROPOSITIONS, JSON.stringify({ date: new Date().toISOString(), propositions }, null, 2));
const md = [
  "# Chapitres proposés",
  "",
  `${propositions.length} cours examinés : ${compte("sure")} sûrs, ${compte("incertaine")} incertains, ${compte("aucune")} sans liste trouvée.`,
  "Pour écarter une proposition avant `--appliquer`, ajoute `\"exclue\": true` dans chapitres-proposes.json.",
  "Fichier local, non commité.",
  "",
  ...propositions
    .filter((p) => p.chapitres.length)
    .sort((a, b) => a.confiance.localeCompare(b.confiance))
    .flatMap((p) => [
      `## ${p.titre} — ${p.confiance} (${p.chapitres.length})`,
      p.url,
      "",
      ...p.chapitres.slice(0, 12).map((c) => `- ${c.titre}`),
      ...(p.chapitres.length > 12 ? [`- … et ${p.chapitres.length - 12} autres`] : []),
      "",
    ]),
];
fs.writeFileSync(PROPOSITIONS.replace(/\.json$/, ".md"), md.join("\n"));
console.error(`${compte("sure")} sûrs, ${compte("incertaine")} incertains, ${compte("aucune")} sans liste. → chapitres-proposes.md`);
