#!/usr/bin/env node
// Découvre de nouveaux sites de cours « par citation » : les sites déjà au catalogue renvoient
// vers d'autres sites éducatifs (les profs se citent entre eux, les CDI tiennent des listes de liens).
// Plus un site est cité par des sites différents du catalogue, plus il a de chances d'être bon.
//
// Usage (depuis la racine du dépôt) :
//   node tools/decouvrir-sources.mjs                    rapport dans decouverte-sources.md (+ .json)
//   node tools/decouvrir-sources.mjs --sans-listes      ne suit pas les pages « liens / sitographie »
//   node tools/decouvrir-sources.mjs --sans-titres      ne visite pas les sites trouvés (plus rapide)
//   node tools/decouvrir-sources.mjs --min 2            ne garde que les sites cités par au moins 2 sites
//   node tools/decouvrir-sources.mjs --top 200          nombre de sites trouvés à visiter pour leur titre
//   node tools/decouvrir-sources.mjs --sortie fichier.md
//   node tools/decouvrir-sources.mjs --depuis e944991   ne lit que les ressources ajoutées depuis ce commit
//                                                    (les sites de tout le catalogue restent écartés)
//
// Étapes :
//   1. chaque page du catalogue est téléchargée et ses liens vers d'autres sites sont relevés ;
//   2. sur chaque site du catalogue, les pages de liens (« liens utiles », « sitographie »,
//      « ressources », « partenaires »…) trouvées dans ces pages sont visitées aussi (3 au plus par site) ;
//   3. les sites cités sont regroupés et classés : nombre de sites du catalogue qui les citent,
//      puis mots pédagogiques dans les textes des liens et les adresses ;
//   4. les mieux classés sont visités pour récupérer leur titre et leur description.
// Les sites déjà au catalogue, les réseaux sociaux, outils, services techniques… sont écartés.
//
// Le rapport ne modifie rien : c'est une liste de pistes à vérifier à la main avant ajout (/admin/).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { lireCatalogue } from "./catalog.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const argValue = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};

const SUIVRE_LISTES = !args.includes("--sans-listes");
const AVEC_TITRES = !args.includes("--sans-titres");
const MIN_CITATIONS = Number(argValue("--min", 1));
const TOP_TITRES = Number(argValue("--top", 250));
const SORTIE = path.resolve(repoRoot, argValue("--sortie", "decouverte-sources.md"));
const TIMEOUT_MS = Number(argValue("--timeout", 15000));
const CONCURRENCE = Number(argValue("--concurrence", 8));
const MAX_HTML = 2_000_000;
const MAX_LISTES_PAR_SITE = 3;
const USER_AGENT = "Mozilla/5.0 (compatible; EducSourceDiscovery/1.0; +recherche de ressources pedagogiques)";

/* ------------------------------------------------------------------ */
/* Sites écartés : réseaux sociaux, services, outils, éditeurs de sites */
/* ------------------------------------------------------------------ */

const EXCLUS = [
  // Réseaux sociaux et messageries
  "facebook.com", "fb.com", "fb.me", "twitter.com", "x.com", "t.co", "instagram.com", "linkedin.com", "tiktok.com",
  "pinterest.com", "pinterest.fr", "snapchat.com", "whatsapp.com", "wa.me", "t.me", "telegram.me", "discord.gg",
  "discord.com", "reddit.com", "mastodon.social", "threads.net", "bsky.app", "tumblr.com", "flickr.com", "vimeo.com",
  "dailymotion.com", "twitch.tv", "youtube.com", "youtu.be", "youtube-nocookie.com", "spotify.com", "deezer.com",
  "soundcloud.com", "podcasts.apple.com",
  // Grandes plateformes et outils
  "google.com", "google.fr", "goo.gl", "forms.gle", "gstatic.com", "googleapis.com", "googletagmanager.com",
  "google-analytics.com", "doubleclick.net", "googlesyndication.com", "googleusercontent.com", "blogger.com",
  "blogspot.com", "apple.com", "microsoft.com", "office.com", "live.com", "sharepoint.com", "onedrive.live.com",
  "amazon.com", "amazon.fr", "amzn.to", "ebay.fr", "github.com", "gitlab.com", "bitbucket.org", "dropbox.com",
  "wetransfer.com", "drive.google.com", "docs.google.com", "sites.google.com", "canva.com", "genial.ly",
  "padlet.com", "mozilla.org", "firefox.com", "adobe.com", "get.adobe.com", "java.com", "oracle.com",
  "w3.org", "validator.w3.org", "schema.org", "wordpress.org", "wordpress.com", "wp.com", "gravatar.com",
  "jimdo.com", "jimdofree.com", "wix.com", "wixsite.com", "e-monsite.com", "over-blog.com", "weebly.com",
  "squarespace.com", "webnode.fr", "hautetfort.com", "free.fr", "orange.fr", "sfr.fr",
  "cloudflare.com", "cloudflareinsights.com", "jsdelivr.net", "unpkg.com", "cdnjs.cloudflare.com", "jquery.com",
  "bootstrapcdn.com", "fontawesome.com", "fonts.googleapis.com", "typekit.net", "matomo.org", "hotjar.com",
  "addthis.com", "sharethis.com", "disqus.com", "recaptcha.net", "hcaptcha.com", "statcounter.com", "xiti.com",
  "paypal.com", "paypal.me", "tipeee.com", "utip.io", "ko-fi.com", "patreon.com", "helloasso.com", "leetchi.com",
  "buymeacoffee.com", "stripe.com", "mailchimp.com", "eepurl.com", "sendinblue.com", "brevo.com",
  "bit.ly", "tinyurl.com", "ow.ly", "linktr.ee", "qrco.de",
  // Licences, droit, administration générale
  "creativecommons.org", "gnu.org", "opensource.org", "legifrance.gouv.fr", "cnil.fr", "service-public.fr",
  "eur-lex.europa.eu", "europa.eu", "ovh.com", "ovhcloud.com", "gandi.net", "ionos.fr", "o2switch.fr", "hostinger.fr",
  "netlify.com", "vercel.com", "heroku.com", "framasoft.org", "framadate.org", "framaforms.org", "zoom.us",
  // Encyclopédies et presse généralistes (utiles, mais pas des cours)
  "wikipedia.org", "wikimedia.org", "wiktionary.org", "wikidata.org", "wikisource.org", "lemonde.fr", "lefigaro.fr",
  "liberation.fr", "francetvinfo.fr", "20minutes.fr", "ouest-france.fr", "huffingtonpost.fr", "bfmtv.com",
  // Outils de fabrication des sites (cités dans les pieds de page)
  "squidfunk.github.io", "mkdocs.org", "readthedocs.io", "readthedocs.org", "sphinx-doc.org", "docusaurus.io",
  "quarto.org", "jekyllrb.com", "gohugo.io", "pages.github.com", "mathjax.org", "katex.org", "codemirror.net",
  "pyodide.org", "basthon.fr", "capytale2.ac-paris.fr", "python.org", "pypi.org", "latex-project.org", "ctan.org",
  "overleaf.com", "geogebra.org", "desmos.com", "jupyter.org", "anaconda.com", "vscodium.com", "code.visualstudio.com",
  // Éditeurs et librairies (payant)
  "dunod.com", "editions-ellipses.fr", "vuibert.fr", "nathan.fr", "hachette-education.com", "belin-education.com",
  "hatier.fr", "bordas.com", "magnard.fr", "lelivrescolaire.fr", "fnac.com", "decitre.fr", "cultura.com",
  "mitpress.mit.edu", "cambridge.org", "springer.com", "wiley.com", "oreilly.com",
  // Pages internes d'universités (connexion, services) et concours
  "canvas.stanford.edu", "oae.stanford.edu", "piazza.com", "gradescope.com", "edstem.org", "moodle.org",
  // Dictionnaires et correcteurs (outils, pas des cours)
  "lerobert.com", "larousse.fr", "littre.org", "cnrtl.fr", "atilf.fr", "lalanguefrancaise.com", "reverso.net",
  "bescherelle.com", "scribens.fr", "languagetool.org", "bonpatron.com", "scribbr.fr", "projet-voltaire.fr", "lingolia.com",
  // Soutien scolaire payant ou à moitié payant
  "kartable.fr", "maxicours.com", "digischool.fr", "schoolmouv.fr", "groupe-reussite.fr", "pass-education.fr",
  "superprof.fr", "acadomia.fr", "completude.com", "studocu.com", "ladissertation.com",
  // Services techniques (bandeaux cookies, anti-robots)
  "cookieyes.com", "techaro.lol", "axeptio.eu", "didomi.io", "onetrust.com", "tarteaucitron.io",
];

/** Titres qui signalent une page sans contenu : connexion, erreur, site en panne. */
const TITRE_VIDE = /(log ?in|sign ?in|connexion|authentification|service indisponible|maintenance|403|404|not found|forbidden|index of \/|page introuvable|domain (is )?for sale|parking)/i;

/** Vrai si l'hôte est un des domaines écartés ou un de leurs sous-domaines. */
const estExclu = (hote) => EXCLUS.some((d) => hote === d || hote.endsWith(`.${d}`));

/** Mots qui signalent une ressource pédagogique (dans le texte du lien, l'adresse, le titre). */
const MOTS_PEDAGO =
  /\b(cours|le[cç]ons?|exercices?|corrig[ée]s?|fiches?|r[ée]visions?|tutoriels?|tutos?|programme|annales|sujets?|bac|brevet|cpge|pr[ée]pa|lyc[ée]e|coll[èe]ge|[ée]cole|primaire|maternelle|cycle|math[ée]?matiques?|maths?|physique|chimie|svt|biologie|g[ée]ologie|histoire|g[ée]ographie|fran[cç]ais|grammaire|orthographe|conjugaison|litt[ée]rature|philo(sophie)?|anglais|english|espagnol|allemand|latin|grec|nsi|snt|informatique|algorithmique|python|[ée]conomie|ses|technologie|sciences?|p[ée]dagogi\w*|[ée]ducati\w*|enseignant|professeur|prof|[ée]l[èe]ves?|classe|quiz|qcm|mooc|universit[ée]|licence|master|polycopi[ée]s?|td|tp)\b/i;

/** Adresse ou texte d'une page qui liste des liens vers d'autres sites. */
const PAGE_DE_LIENS =
  /(liens?[-_ ]?(utiles|int[ée]ressants|externes|recommand[ée]s)?|sitographie|webographie|ressources[-_ ]?(en[-_ ]?ligne|utiles|externes)?|partenaires|blogroll|favoris|sites?[-_ ]?(utiles|amis|conseill[ée]s|int[ée]ressants)|annuaire|links|useful[-_ ]?links|bookmarks)/i;

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

const hoteDe = (url) => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\d?\./, "");
  } catch {
    return "";
  }
};

const ENTITES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", ecirc: "ê", ocirc: "ô", ucirc: "û", icirc: "î", rsquo: "’", laquo: "«", raquo: "»" };
const decoder = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITES[n.toLowerCase()] ?? m);
const texte = (html) => decoder(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/** Télécharge une page HTML (null si erreur, pas HTML ou trop lourde). */
async function telecharger(url) {
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controleur.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml", "Accept-Language": "fr,en;q=0.5" },
    });
    if (!res.ok) return null;
    if (!(res.headers.get("content-type") ?? "").includes("html")) return null;
    const lecteur = res.body.getReader();
    const morceaux = [];
    let taille = 0;
    for (;;) {
      const { done, value } = await lecteur.read();
      if (done) break;
      taille += value.length;
      morceaux.push(value);
      if (taille > MAX_HTML) {
        controleur.abort();
        break;
      }
    }
    return { url: res.url, html: Buffer.concat(morceaux).toString("utf8") };
  } catch {
    return null;
  } finally {
    clearTimeout(minuteur);
  }
}

/** Liens d'une page : adresse absolue et texte du lien. */
function liens(page) {
  const out = [];
  const re = /<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of page.html.matchAll(re)) {
    const brut = decoder(m[1] ?? m[2] ?? m[3] ?? "").trim();
    if (!brut || /^(#|mailto:|tel:|javascript:|data:)/i.test(brut)) continue;
    let abs;
    try {
      abs = new URL(brut, page.url);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(abs.protocol)) continue;
    abs.hash = "";
    out.push({ url: abs.href, texte: texte(m[4]).slice(0, 120) });
  }
  return out;
}

/** Titre et description d'une page. */
function resume(page) {
  const titre = page.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const desc =
    page.html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ??
    page.html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1];
  const lang = page.html.match(/<html[^>]*\blang=["']?([a-z]{2})/i)?.[1]?.toLowerCase();
  return { titre: titre ? texte(titre).slice(0, 150) : "", description: desc ? texte(desc).slice(0, 220) : "", langue: lang ?? "" };
}

/** Exécute `travail` sur chaque élément, `n` à la fois, avec une barre de progression. */
async function enParallele(elements, n, etiquette, travail) {
  let suivant = 0;
  let faits = 0;
  const resultats = new Array(elements.length);
  const ouvrier = async () => {
    while (suivant < elements.length) {
      const i = suivant++;
      resultats[i] = await travail(elements[i]);
      faits++;
      if (process.stderr.isTTY) process.stderr.write(`\r${etiquette} : ${faits}/${elements.length}   `);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, elements.length) }, ouvrier));
  if (process.stderr.isTTY) process.stderr.write("\n");
  else console.error(`${etiquette} : ${faits}/${elements.length}`);
  return resultats;
}

/* ------------------------------------------------------------------ */
/* 1. Pages du catalogue                                               */
/* ------------------------------------------------------------------ */

const catalogue = lireCatalogue();
const ressources = catalogue.ressources ?? [];
const adresses = (liste) => [...new Set(liste.flatMap((r) => [r.url, ...(r.parties ?? []).map((p) => p.url)]).filter((u) => /^https?:\/\//.test(u ?? "")))];
const DEPUIS = argValue("--depuis");
const anciennes = DEPUIS
  ? new Set(JSON.parse(execFileSync("git", ["show", `${DEPUIS}:catalogue.json`], { cwd: repoRoot, maxBuffer: 1e8 }).toString()).ressources.map((r) => r.url))
  : null;
const urlsCatalogue = adresses(anciennes ? ressources.filter((r) => !anciennes.has(r.url)) : ressources);
const hotesCatalogue = new Set(adresses(ressources).map(hoteDe));
if (anciennes) console.error(`Ressources ajoutées depuis ${DEPUIS} : ${ressources.length - anciennes.size}.`);
// Les sites hébergés sur une plateforme partagée (forge, github.io…) sont distincts par sous-domaine ;
// on garde donc l'hôte complet comme identité d'un site.
console.error(`${urlsCatalogue.length} pages du catalogue, ${hotesCatalogue.size} sites.`);

/** hôte cité → { citants: Map<hôte citant, Set<page citante>>, liens: Map<url, nb>, textes: Map<texte, nb> } */
const cites = new Map();
const pagesVisitees = new Set();

function relever(page, hoteSource) {
  for (const l of liens(page)) {
    const h = hoteDe(l.url);
    if (!h || h === hoteSource || hotesCatalogue.has(h) || estExclu(h)) continue;
    if (/\.(jpg|jpeg|png|gif|svg|webp|mp3|mp4|zip|exe|dmg|css|js)(\?|$)/i.test(l.url)) continue;
    if (!cites.has(h)) cites.set(h, { citants: new Map(), liens: new Map(), textes: new Map() });
    const c = cites.get(h);
    if (!c.citants.has(hoteSource)) c.citants.set(hoteSource, new Set());
    c.citants.get(hoteSource).add(page.url);
    c.liens.set(l.url, (c.liens.get(l.url) ?? 0) + 1);
    if (l.texte && l.texte.length > 2) c.textes.set(l.texte, (c.textes.get(l.texte) ?? 0) + 1);
  }
}

const pages = await enParallele(urlsCatalogue, CONCURRENCE, "Pages du catalogue", async (url) => {
  const page = await telecharger(url);
  if (page) {
    pagesVisitees.add(page.url);
    relever(page, hoteDe(url));
  }
  return page ? { page, hote: hoteDe(url) } : null;
});
const nbOk = pages.filter(Boolean).length;
console.error(`${nbOk} pages lues, ${urlsCatalogue.length - nbOk} inaccessibles (bloquées, cassées ou pas en HTML).`);

/* ------------------------------------------------------------------ */
/* 2. Pages « liens utiles / sitographie » des sites du catalogue      */
/* ------------------------------------------------------------------ */

let pagesDeLiens = [];
if (SUIVRE_LISTES) {
  const parSite = new Map();
  for (const p of pages.filter(Boolean)) {
    for (const l of liens(p.page)) {
      if (hoteDe(l.url) !== p.hote || pagesVisitees.has(l.url)) continue;
      if (!PAGE_DE_LIENS.test(`${new URL(l.url).pathname} ${l.texte}`)) continue;
      const set = parSite.get(p.hote) ?? new Set();
      if (set.size < MAX_LISTES_PAR_SITE) set.add(l.url);
      parSite.set(p.hote, set);
    }
  }
  const aVisiter = [...parSite.entries()].flatMap(([hote, set]) => [...set].map((url) => ({ url, hote })));
  console.error(`${aVisiter.length} pages de liens trouvées sur ${parSite.size} sites du catalogue.`);
  const lues = await enParallele(aVisiter, CONCURRENCE, "Pages de liens", async ({ url, hote }) => {
    if (pagesVisitees.has(url)) return null;
    pagesVisitees.add(url);
    const page = await telecharger(url);
    if (page) relever(page, hote);
    return page ? url : null;
  });
  pagesDeLiens = lues.filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* 3. Classement                                                       */
/* ------------------------------------------------------------------ */

const classement = [...cites.entries()]
  .map(([hote, c]) => {
    const textes = [...c.textes.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
    const liensTries = [...c.liens.entries()].sort((a, b) => b[1] - a[1]).map(([u]) => u);
    const indices = `${hote} ${textes.slice(0, 10).join(" ")} ${liensTries.slice(0, 10).join(" ")}`;
    const pedago = (indices.match(new RegExp(MOTS_PEDAGO.source, "gi")) ?? []).length;
    const edu = /(\.ac-[a-z-]+\.fr|education\.(gouv\.)?fr|eduscol|forge\.apps\.education\.fr|\.edu$|\.edu\.|univ-|universite|\.ens\.|cned|reseau-canope|lumni|fun-mooc|sesamath|apmep|udppc|aphg)/i.test(hote);
    return {
      hote,
      citations: c.citants.size,
      liens: [...c.liens.values()].reduce((a, b) => a + b, 0),
      citants: [...c.citants.keys()].sort(),
      exemple: liensTries[0],
      textes: textes.slice(0, 4),
      pedago,
      edu,
      score: c.citants.size * 10 + Math.min(pedago, 10) * 2 + (edu ? 15 : 0),
    };
  })
  .filter((s) => s.citations >= MIN_CITATIONS)
  .sort((a, b) => b.score - a.score || b.citations - a.citations || a.hote.localeCompare(b.hote));

/* ------------------------------------------------------------------ */
/* 4. Titre et description des mieux classés                           */
/* ------------------------------------------------------------------ */

if (AVEC_TITRES) {
  const top = classement.slice(0, TOP_TITRES);
  await enParallele(top, CONCURRENCE, "Sites trouvés", async (s) => {
    const page = (await telecharger(s.exemple)) ?? (await telecharger(`https://${s.hote}/`));
    if (!page) {
      s.injoignable = true;
      return;
    }
    Object.assign(s, resume(page));
    if (TITRE_VIDE.test(s.titre)) {
      s.vide = true;
      s.score -= 30;
    }
    const bonus = (`${s.titre} ${s.description}`.match(new RegExp(MOTS_PEDAGO.source, "gi")) ?? []).length;
    s.score += Math.min(bonus, 5) * 2;
  });
  classement.sort((a, b) => b.score - a.score || b.citations - a.citations);
}

/* ------------------------------------------------------------------ */
/* Rapport                                                             */
/* ------------------------------------------------------------------ */

const cellule = (s) => String(s ?? "").replace(/\|/g, "∣").replace(/\s+/g, " ").trim();
const date = new Date().toLocaleDateString("fr-FR");
const lignes = [
  "# Sites découverts par citation",
  "",
  `Généré le ${date} par \`tools/decouvrir-sources.mjs\` : ${nbOk} pages du catalogue lues` +
    (SUIVRE_LISTES ? `, plus ${pagesDeLiens.length} pages « liens / sitographie » de ces sites` : "") +
    `. ${classement.length} sites cités qui ne sont pas encore au catalogue.`,
  "",
  "Classement : nombre de sites du catalogue qui les citent (×10), mots pédagogiques dans les liens, le titre et la",
  "description, bonus pour les sites académiques, universitaires et institutionnels. **Ce sont des pistes à vérifier**",
  "(gratuit, sans inscription, niveau, contenu réel) avant tout ajout depuis /admin/.",
  "",
  "Fichier local, non commité.",
  "",
  "| # | Site | Cité par | Score | Titre / description | Textes des liens | Cité depuis |",
  "|---|---|---|---|---|---|---|",
  ...classement.map((s, i) =>
    [
      "",
      i + 1,
      `[${cellule(s.hote)}](${s.exemple})${s.injoignable ? " ⚠ injoignable" : ""}${s.vide ? " ⚠ connexion ou erreur" : ""}${s.langue && s.langue !== "fr" ? ` (${s.langue})` : ""}`,
      `${s.citations} site${s.citations > 1 ? "s" : ""}`,
      s.score,
      cellule([s.titre, s.description].filter(Boolean).join(" — ")),
      cellule(s.textes.map((t) => `« ${t} »`).join(", ")),
      cellule(s.citants.slice(0, 4).join(", ") + (s.citants.length > 4 ? `, +${s.citants.length - 4}` : "")),
      "",
    ].join(" | ").trim()
  ),
  "",
];
fs.writeFileSync(SORTIE, lignes.join("\n"));
fs.writeFileSync(SORTIE.replace(/\.md$/, ".json"), JSON.stringify({ date, sites: classement }, null, 2));
console.error(`Rapport : ${path.relative(repoRoot, SORTIE)} (${classement.length} sites).`);
