"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";
import { matiereHref, niveauHref } from "../lib/slug";
import type { ColorPalette, Etablissement, Resource, StyleCatalog } from "../types/resources";
import { suggestHref } from "../lib/feedback";
import { rechercher } from "../lib/recherche";
import StarRating from "../components/StarRating";
import FavoriButton from "../components/FavoriButton";
import { CycleIcon, IntegreIcon, KindIcon, MatiereIcon, NiveauIcon, SiteIcon, ToutIcon } from "../components/Icon";
import { ArrowLeft, Building2, ExternalLink, Globe, House, Lightbulb, ListOrdered, Pin, Search, SearchX } from "lucide-react";
import { KINDS, byNature, kindInfo, matchesKind, natureOf, type Kind } from "../lib/kinds";
import { codeLangue, langueOf, languesPresentes, nomLangue } from "../lib/langues";

/* ------------------------------------------------------------------ */
/* Constantes                                                          */
/* ------------------------------------------------------------------ */

const neutralPalette: Required<ColorPalette> = {
  base: "#f1f5f9",
  selected: "#4b6bff",
  border: "#cbd5e1",
  text: "#334155",
  card: "#ffffff",
  accent: "#4b6bff",
};

interface Cycle {
  id: string;
  label: string;
  hint: string;
  levels: string[];
}

const CYCLES: Cycle[] = [
  { id: "primaire", label: "Primaire", hint: "Du CP au CM2", levels: ["CP", "CE1", "CE2", "CM1", "CM2"] },
  { id: "college", label: "Collège", hint: "De la 6ème à la 3ème", levels: ["6ème", "5ème", "4ème", "3ème"] },
  { id: "lycee", label: "Lycée", hint: "De la Seconde à la Terminale", levels: ["Seconde", "Première", "Terminale"] },
  { id: "prepa-sci", label: "Prépa scientifique", hint: "MPSI, PCSI, PTSI, BCPST… (CPGE)", levels: ["MPSI", "MP2I", "PCSI", "PTSI", "BCPST 1", "MP", "MPI", "PC", "PSI", "PT", "BCPST 2"] },
  { id: "prepa-eco-lettres", label: "Prépa éco et lettres", hint: "ECG, hypokhâgne, khâgne (CPGE)", levels: ["ECG 1", "ECG 2", "Hypokhâgne", "Khâgne"] },
  { id: "superieur", label: "Supérieur", hint: "Licence et master", levels: ["L1", "L2", "L3", "M1", "M2"] },
];

const ALL_SUBJECTS = "__toutes__";
const STORAGE_KEY = "education:dernier-niveau";

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
    if (u.hostname.endsWith("youtube.com")) return u.searchParams.get("v");
  } catch {
    /* URL invalide */
  }
  return null;
}

function isYoutube(url: string): boolean {
  const host = hostOf(url);
  return host.endsWith("youtube.com") || host === "youtu.be";
}

function typeInfo(r: Resource) {
  if (r.type === "video" || isYoutube(r.url)) return { icon: <KindIcon kind="video" />, label: "Vidéo", action: "Regarder" };
  if (r.type === "iframe") return { icon: <IntegreIcon />, label: "Intégré", action: "Ouvrir en grand" };
  return { icon: <SiteIcon />, label: "Site web", action: "Ouvrir le site" };
}

/** « 1 cours complet », « 3 cours complets », « 2 vidéos »… */
function kindCount(n: number, kind: Kind) {
  return `${n} ${(n > 1 ? kindInfo(kind).label : kindInfo(kind).tag).toLowerCase()}`;
}

function plural(n: number, word: string) {
  return `${n} ${word}${n > 1 ? "s" : ""}`;
}

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(value: string) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* stockage indisponible : on ignore */
  }
}

/** Téléphone (portrait ou paysage) : l'étape suivante s'affiche hors de l'écran, on y descend. */
const TELEPHONE = "(max-width: 760px), (max-height: 500px)";

function descendreVers(cible: HTMLElement | null) {
  if (!cible || !window.matchMedia(TELEPHONE).matches) return;
  const doux = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  cible.scrollIntoView({ behavior: doux ? "smooth" : "auto", block: "start" });
}

/**
 * Vrai entre le choix d'une classe et l'affichage de sa page. Un retour en arrière ou une arrivée directe
 * sur la page ne le lève pas : la position de lecture est alors laissée au navigateur.
 */
let classeVientDEtreChoisie = false;

/** Filtre gardé pendant la visite (sessionStorage) : il suit l'élève d'une matière à l'autre. */
function useFiltreSession<T extends string>(cle: string): [T | null, (v: T | null | ((p: T | null) => T | null)) => void] {
  const [valeur, setValeur] = useState<T | null>(null);
  useEffect(() => {
    try {
      const v = window.sessionStorage.getItem(cle);
      if (v) setValeur(v as T);
    } catch {
      /* stockage indisponible */
    }
  }, [cle]);
  const maj = (v: T | null | ((p: T | null) => T | null)) =>
    setValeur((prev) => {
      const next = typeof v === "function" ? v(prev) : v;
      try {
        if (next) window.sessionStorage.setItem(cle, next);
        else window.sessionStorage.removeItem(cle);
      } catch {
        /* stockage indisponible */
      }
      return next;
    });
  return [valeur, maj];
}

/* ------------------------------------------------------------------ */
/* Composant principal                                                 */
/* ------------------------------------------------------------------ */

export default function PageClient({
  resources,
  levelOrder = [],
  styleData = {},
  etablissements = [],
  mode = "classes",
  initialNiveau = null,
  initialMatiere = null,
  toutesMatieres = false,
}: {
  resources: Resource[];
  levelOrder?: string[];
  styleData?: StyleCatalog;
  etablissements?: Etablissement[];
  /** « classes » : accueil (classe → matière → ressources) ; « etablissements » : page /etablissements. */
  mode?: "classes" | "etablissements";
  /** Classe de la page (/6eme/), matière (/6eme/mathematiques/) ou toutes (/6eme/toutes-les-matieres/). */
  initialNiveau?: string | null;
  initialMatiere?: string | null;
  toutesMatieres?: boolean;
}) {
  const router = useRouter();
  const parEtab = mode === "etablissements";
  const [openCycle, setOpenCycle] = useState<string | null>(null);
  // La classe et la matière viennent de l'adresse de la page : le bouton « Retour » du navigateur marche.
  const niveau = initialNiveau;
  const matiere = toutesMatieres ? ALL_SUBJECTS : initialMatiere;
  /** Filtre par catégorie (cours complets, exercices…) ; conservé quand on change de matière. */
  const [kind, setKind] = useFiltreSession<Kind>("education:filtre-categorie");
  /** Filtre par langue du contenu (null : toutes) ; conservé d'une matière à l'autre, comme la catégorie. */
  const [langue, setLangue] = useFiltreSession<string>("education:filtre-langue");
  /** Recherche de l'accueil (?q=…). */
  const [q, setQ] = useState("");
  const [lastNiveau, setLastNiveau] = useState<string | null>(null);
  /** Établissement choisi depuis l'accueil : toutes ses ressources, sans passer par la classe ni la matière. */
  const [etab, setEtab] = useState<string | null>(null);

  const step = !niveau ? 1 : !matiere ? 2 : 3;

  useEffect(() => {
    setLastNiveau(readStorage());
  }, []);

  const panneauClasses = useRef<HTMLElement>(null);
  const choixMatiere = useRef<HTMLElement>(null);

  // Téléphone : choisir « Primaire », « Collège »… descend jusqu'au choix de la classe.
  useEffect(() => {
    if (openCycle) descendreVers(panneauClasses.current);
  }, [openCycle]);

  // Téléphone : choisir une classe descend jusqu'au choix de la matière.
  useEffect(() => {
    if (step !== 2 || !classeVientDEtreChoisie) return;
    // Après l'affichage de la page, que Next.js remonte d'abord tout en haut.
    const id = window.requestAnimationFrame(() => {
      classeVientDEtreChoisie = false;
      descendreVers(choixMatiere.current);
    });
    return () => window.cancelAnimationFrame(id);
  }, [step]);

  // Page /etablissements : « ?nom=… » dans l'adresse, pour le partage et le bouton « Retour ».
  useEffect(() => {
    if (!parEtab) return;
    const lire = () => {
      const nom = new URLSearchParams(window.location.search).get("nom");
      setEtab(nom && etablissements.some((e) => e.nom === nom) ? nom : null);
    };
    lire();
    window.addEventListener("popstate", lire);
    return () => window.removeEventListener("popstate", lire);
  }, [parEtab, etablissements]);

  const choisirEtab = (nom: string | null) => {
    setEtab(nom);
    const url = nom ? `?nom=${encodeURIComponent(nom)}` : window.location.pathname;
    window.history.pushState(null, "", url);
    window.scrollTo({ top: 0 });
  };

  // Accueil : « ?q=… » garde la recherche dans l'adresse.
  useEffect(() => {
    if (parEtab || niveau) return;
    const lire = () => setQ(new URLSearchParams(window.location.search).get("q") ?? "");
    lire();
    window.addEventListener("popstate", lire);
    return () => window.removeEventListener("popstate", lire);
  }, [parEtab, niveau]);

  const changerRecherche = (valeur: string) => {
    setQ(valeur);
    const url = valeur.trim() ? `?q=${encodeURIComponent(valeur)}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  };

  /* ---------- Données dérivées ---------- */

  const palette = (name: string | null, kind: "niveau" | "matiere"): Required<ColorPalette> => {
    const found = name ? (kind === "niveau" ? styleData.niveaux?.[name] : styleData.matieres?.[name]) : undefined;
    return { ...neutralPalette, ...found };
  };

  const niveauxDisponibles = useMemo(() => {
    const unique = [...new Set(resources.map((r) => r.niveau))];
    const order = levelOrder.length > 0 ? levelOrder : (styleData.ordreNiveaux ?? []);
    const ordered = order.filter((n) => unique.includes(n));
    const rest = unique.filter((n) => !order.includes(n)).sort((a, b) => a.localeCompare(b, "fr"));
    return [...ordered, ...rest];
  }, [resources, levelOrder, styleData]);

  const countByNiveau = useMemo(() => {
    const map = new Map<string, number>();
    resources.forEach((r) => map.set(r.niveau, (map.get(r.niveau) ?? 0) + 1));
    return map;
  }, [resources]);

  const cycles = useMemo(() => {
    const known = new Set(CYCLES.flatMap((c) => c.levels));
    const list = CYCLES.map((c) => ({ ...c, levels: niveauxDisponibles.filter((n) => c.levels.includes(n)) }));
    const others = niveauxDisponibles.filter((n) => !known.has(n));
    if (others.length) list.push({ id: "autres", label: "Autres", hint: "Autres niveaux", levels: others });
    return list.filter((c) => c.levels.length > 0);
  }, [niveauxDisponibles]);

  const ressourcesNiveau = useMemo(() => resources.filter((r) => r.niveau === niveau), [resources, niveau]);

  const matieres = useMemo(() => {
    const map = new Map<string, number>();
    ressourcesNiveau.forEach((r) => map.set(r.matiere, (map.get(r.matiere) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "fr"));
  }, [ressourcesNiveau]);

  /** Étape 2 : nombre de ressources par catégorie pour tout le niveau, et par matière. */
  const kindCountsNiveau = useMemo(
    () => KINDS.map((k) => ({ ...k, count: ressourcesNiveau.filter((r) => matchesKind(r, k.id)).length })),
    [ressourcesNiveau]
  );
  const countFor = (m: string | null, k: Kind | null) =>
    ressourcesNiveau.filter((r) => (m === null || r.matiere === m) && (k === null || matchesKind(r, k))).length;

  const ressourcesMatiere = useMemo(
    () => (matiere === ALL_SUBJECTS ? ressourcesNiveau : ressourcesNiveau.filter((r) => r.matiere === matiere)),
    [ressourcesNiveau, matiere]
  );

  const ressourcesCours = ressourcesMatiere;

  const kindCounts = useMemo(
    () => KINDS.map((k) => ({ ...k, count: ressourcesCours.filter((r) => matchesKind(r, k.id)).length })),
    [ressourcesCours]
  );

  const languesCours = useMemo(() => languesPresentes(ressourcesCours), [ressourcesCours]);
  const resultats = useMemo(
    () =>
      ressourcesCours
        .filter((r) => (!kind || matchesKind(r, kind)) && (!langue || langueOf(r) === langue))
        .sort(byNature),
    [ressourcesCours, kind, langue]
  );

  // Regroupement : par matière en vue « toutes », sinon par chapitre.
  const groupes = useMemo(() => {
    const map = new Map<string, Resource[]>();
    resultats.forEach((r) => {
      const key = matiere === ALL_SUBJECTS ? r.matiere : r.chapitre || "Ressources générales";
      map.set(key, [...(map.get(key) ?? []), r]);
    });
    return [...map.entries()];
  }, [resultats, matiere]);

  /* ---------- Établissements ---------- */

  const levelRank = (n: string) => {
    const i = niveauxDisponibles.indexOf(n);
    return i < 0 ? 999 : i;
  };

  /** Accueil : établissements regroupés par type, avec leur nombre de ressources. */
  const etabGroups = useMemo(() => {
    const groups = new Map<string, { nom: string; count: number }[]>();
    for (const e of etablissements) {
      const count = resources.filter((r) => r.etablissements?.includes(e.nom)).length;
      if (count) groups.set(e.type, [...(groups.get(e.type) ?? []), { nom: e.nom, count }]);
    }
    return [...groups.entries()];
  }, [etablissements, resources]);

  const ressourcesEtab = useMemo(
    () => (etab ? resources.filter((r) => r.etablissements?.includes(etab)) : []),
    [resources, etab]
  );
  const kindCountsEtab = useMemo(
    () => KINDS.map((k) => ({ ...k, count: ressourcesEtab.filter((r) => matchesKind(r, k.id)).length })),
    [ressourcesEtab]
  );
  const languesEtab = useMemo(() => languesPresentes(ressourcesEtab), [ressourcesEtab]);
  const resultatsEtab = useMemo(
    () => ressourcesEtab.filter((r) => (!kind || matchesKind(r, kind)) && (!langue || langueOf(r) === langue)),
    [ressourcesEtab, kind, langue]
  );
  /** Groupes « classe · matière », dans l'ordre des classes. */
  const groupesEtab = useMemo(() => {
    const sorted = resultatsEtab
      .slice()
      .sort((a, b) => levelRank(a.niveau) - levelRank(b.niveau) || a.matiere.localeCompare(b.matiere, "fr") || byNature(a, b));
    const map = new Map<string, Resource[]>();
    sorted.forEach((r) => {
      const key = `${r.niveau} · ${r.matiere}`;
      map.set(key, [...(map.get(key) ?? []), r]);
    });
    return [...map.entries()];
  }, [resultatsEtab, niveauxDisponibles]);

  /* ---------- Actions ---------- */

  const goHome = () => router.push("/");

  /** Retient la dernière classe choisie (bandeau « Reprendre en … »). */
  const retenirNiveau = (value: string) => {
    classeVientDEtreChoisie = true;
    setLastNiveau(value);
    writeStorage(value);
  };

  const hrefMatiere = (m: string) => matiereHref(niveau!, m === ALL_SUBJECTS ? null : m);

  /* ---------- Thème d'ambiance selon le niveau ---------- */

  const niveauPalette = palette(niveau, "niveau");
  const shellStyle = niveau
    ? ({ "--accent": niveauPalette.selected, "--accent-soft": niveauPalette.base } as CSSProperties)
    : undefined;

  const matiereLabel = matiere === ALL_SUBJECTS ? "Toutes les matières" : matiere;

  /** Chiffres de l'introduction : ressources (liens uniques), sites, classes et matières couvertes. */
  const stats = useMemo(
    () => [
      { value: new Set(resources.map((r) => r.url)).size, label: "ressources" },
      { value: new Set(resources.map((r) => r.source.trim().toLocaleLowerCase("fr")).filter(Boolean)).size, label: "sites sources" },
      { value: new Set(resources.map((r) => r.niveau)).size, label: "classes" },
      { value: new Set(resources.map((r) => r.matiere)).size, label: "matières" },
    ],
    [resources]
  );

  /** Recherche de l'accueil : à partir de deux caractères. */
  const enRecherche = !parEtab && step === 1 && q.trim().length >= 2;
  const resultatsRecherche = useMemo(
    () => (enRecherche ? rechercher(resources, q, niveauxDisponibles) : []),
    [enRecherche, resources, q, niveauxDisponibles]
  );
  const MAX_RESULTATS = 60;

  const lienSuggestion = suggestHref(niveau, matiere && matiere !== ALL_SUBJECTS ? matiere : null);

  /* ---------- Rendu ---------- */

  return (
    <main className="page-shell" style={shellStyle}>
      <SiteHeader
        niveau={niveau}
        matiere={matiere && matiere !== ALL_SUBJECTS ? matiere : null}
        onBrandClick={() => {
          setQ("");
          if (parEtab) setEtab(null);
        }}
      />

      {parEtab && !etab ? (
        <header className="simple-head">
          <p className="eyebrow">Recherche par établissement</p>
          <h1>Les cours d&apos;une école, d&apos;une université ou d&apos;un lycée</h1>
          <p>
            Certains établissements publient leurs cours en accès libre : l&apos;X, les ENS, le MIT, des universités,
            des lycées… Choisis-en un pour voir toutes ses ressources, toutes classes et matières confondues.
          </p>
        </header>
      ) : !parEtab && step === 1 && !etab ? (
        <section className="intro" aria-labelledby="intro-title">
          <div className="intro-main">
            <p className="intro-kicker">Gratuit · sans inscription · du CP au master</p>
            <h1 id="intro-title">Des cours gratuits de qualité, triés par classe et par matière.</h1>
            <p className="intro-lead">
              Enseignants, universités, grandes écoles et sites éducatifs publient en ligne d&apos;excellents cours,
              exercices et vidéos. Nous les sélectionnons et les rangeons pour que tu trouves en quelques clics ceux
              qui correspondent à ta classe et à ta matière.
            </p>
            <form className="intro-search" role="search" onSubmit={(e) => e.preventDefault()}>
              <label htmlFor="recherche" className="sr-only">
                Rechercher un cours
              </label>
              <div className="intro-search-field">
                <span className="intro-search-icon" aria-hidden="true">
                  <Search size={20} />
                </span>
                <input
                  id="recherche"
                  type="search"
                  autoComplete="off"
                  placeholder="Rechercher : conjugaison, exercices de maths, Lumni, MIT…"
                  value={q}
                  onChange={(e) => changerRecherche(e.target.value)}
                />
              </div>
              <p className="intro-search-hint">Cherche une matière, un thème, un site, un établissement ou un type de ressource (cours, exercices, vidéos).</p>
            </form>
            <div className="intro-actions">
              <a href="#classes" className="btn btn-primary">
                Choisir ma classe
              </a>
              <Link href="/avance" className="btn btn-ghost">
                Recherche avancée
              </Link>
            </div>
            <dl className="intro-stats">
              {stats.map((st) => (
                <div key={st.label}>
                  <dt>{st.label}</dt>
                  <dd>{st.value.toLocaleString("fr-FR")}</dd>
                </div>
              ))}
            </dl>
          </div>
          <ol className="intro-how" aria-label="Comment ça marche">
            <li>
              <span className="how-num">1</span>
              <div>
                <strong>Choisis ta classe</strong>
                <p>Primaire, collège, lycée, classes prépa ou université.</p>
              </div>
            </li>
            <li>
              <span className="how-num">2</span>
              <div>
                <strong>Choisis ta matière</strong>
                <p>Et filtre selon ton besoin : cours complets, exercices ou vidéos.</p>
              </div>
            </li>
            <li>
              <span className="how-num">3</span>
              <div>
                <strong>Ouvre les ressources</strong>
                <p>Des liens directs vers les sites d&apos;origine, vérifiés chaque semaine.</p>
              </div>
            </li>
          </ol>
        </section>
      ) : (
        <header className="hero card-surface">
          <h1>
            {step === 1 && etab ? (
              <span className="h1-icon">
                <Building2 aria-hidden="true" /> {etab}
              </span>
            ) : null}
            {step === 2 && `En ${niveau}, qu'est-ce que tu veux réviser ?`}
            {step === 3 && `${matiereLabel} · ${niveau}`}
          </h1>
          <ol className="steps" aria-label="Étapes" style={etab ? { display: "none" } : undefined}>
            {["Ta classe", "Ta matière", "Les ressources"].map((label, i) => {
              const n = i + 1;
              const state = n < step ? "done" : n === step ? "current" : "";
              return (
                <li key={label} className={`step ${state}`} aria-current={n === step ? "step" : undefined}>
                  <span className="step-num">{n < step ? "✓" : n}</span>
                  {label}
                </li>
              );
            })}
          </ol>
        </header>
      )}

      {step > 1 ? (
        <nav className="breadcrumb" aria-label="Fil d'Ariane">
          <ol>
            <li>
              <Link href="/" className="crumb">
                <House size="1em" aria-hidden="true" /> Accueil
              </Link>
            </li>
            <li>
              <Link href={niveauHref(niveau!)} className="crumb" aria-current={step === 2 ? "page" : undefined}>
                <NiveauIcon niveau={niveau!} /> {niveau}
              </Link>
            </li>
            {step === 3 ? (
              <li>
                <span className="crumb" aria-current="page">
                  {matiere === ALL_SUBJECTS ? <ToutIcon /> : <MatiereIcon matiere={matiere!} />} {matiereLabel}
                </span>
              </li>
            ) : null}
          </ol>
        </nav>
      ) : null}

      {/* ---------------- Ressources d'un établissement ---------------- */}
      {etab ? (
        <>
          <nav className="breadcrumb" aria-label="Fil d'Ariane">
            <ol>
              <li>
                <button type="button" className="crumb" onClick={() => choisirEtab(null)}>
                  <Building2 size="1em" aria-hidden="true" /> Établissements
                </button>
              </li>
              <li>
                <button type="button" className="crumb" aria-current="page">
                  {etab}
                </button>
              </li>
            </ol>
          </nav>

          <section className="section-head">
            <div>
              <p className="eyebrow">Établissement</p>
              <h2>
                {kind ? <><KindIcon kind={kind} /> {kindCount(resultatsEtab.length, kind)}</> : plural(resultatsEtab.length, "ressource")}
              </h2>
            </div>
            <p className="section-note">
              {plural(new Set(ressourcesEtab.map((r) => r.niveau)).size, "classe")} ·{" "}
              {plural(new Set(ressourcesEtab.map((r) => r.matiere)).size, "matière")}
            </p>
          </section>

          <div className="filters-bar">
          <div className="kind-filter" role="group" aria-label="Filtrer par catégorie">
            <button type="button" className="kind-chip" aria-pressed={kind === null} onClick={() => setKind(null)}>
              Tout <span className="kind-count">{ressourcesEtab.length}</span>
            </button>
            {kindCountsEtab
              .filter((k) => k.count > 0 || k.id === kind)
              .map((k) => (
                <button
                  key={k.id}
                  type="button"
                  className="kind-chip"
                  title={k.hint}
                  aria-pressed={kind === k.id}
                  onClick={() => setKind((prev) => (prev === k.id ? null : k.id))}
                >
                  <KindIcon kind={k.id} /> {k.label} <span className="kind-count">{k.count}</span>
                </button>
              ))}
          </div>
          <LangueFilter langues={languesEtab} value={langue} onChange={setLangue} />
          </div>

          {groupesEtab.length === 0 ? (
            <EmptyState
              onBack={() => {
                setKind(null);
                setLangue(null);
              }}
            />
          ) : null}

          {groupesEtab.map(([titre, items]) => (
            <section key={titre} className="group">
              <h3 className="group-title">
                <MatiereIcon matiere={items[0].matiere} /> {titre}
                <span className="group-count">{items.length}</span>
              </h3>
              <div className="results-grid">
                {items.map((r, i) => (
                  <ResourceCard
                    key={`${r.niveau}-${r.matiere}-${r.url}`}
                    resource={r}
                    palette={palette(r.matiere, "matiere")}
                    delay={i * 40}
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      ) : null}

      {/* ---------------- Page établissements : le choix ---------------- */}
      {parEtab && !etab ? (
        etabGroups.length ? (
          etabGroups.map(([type, list]) => (
            <section key={type} className="etab-section">
              <h2 className="etab-type-title">{type}</h2>
              <div className="tile-grid small">
                {list.map((e) => (
                  <button key={e.nom} type="button" className="tile etab-tile" onClick={() => choisirEtab(e.nom)}>
                    <span className="tile-title">{e.nom}</span>
                    <span className="tile-count">{plural(e.count, "ressource")}</span>
                  </button>
                ))}
              </div>
            </section>
          ))
        ) : (
          <p className="section-note">Aucun établissement pour l&apos;instant.</p>
        )
      ) : null}

      {/* ---------------- Recherche ---------------- */}
      {enRecherche ? (
        <section className="search-results" aria-live="polite" aria-labelledby="titre-recherche">
          <div className="section-head">
            <div>
              <p className="eyebrow">Recherche</p>
              <h2 id="titre-recherche">
                {resultatsRecherche.length === 0
                  ? `Aucun résultat pour « ${q.trim()} »`
                  : `${plural(resultatsRecherche.length, "résultat")} pour « ${q.trim()} »`}
              </h2>
            </div>
            <button type="button" className="btn btn-outline" onClick={() => changerRecherche("")}>
              Effacer la recherche
            </button>
          </div>
          {resultatsRecherche.length === 0 ? (
            <div className="empty card-surface">
              <div className="empty-icon"><SearchX aria-hidden="true" /></div>
              <h3>Rien trouvé</h3>
              <p>Essaie un autre mot, moins de mots, ou choisis ta classe ci-dessous.</p>
              <p style={{ marginTop: 14 }}>
                <Link className="resume-btn" href={suggestHref(null, null)}>
                  Suggérer une ressource →
                </Link>
              </p>
            </div>
          ) : (
            <div className="results-grid">
              {resultatsRecherche.slice(0, MAX_RESULTATS).map((res, i) => (
                <ResourceCard
                  key={res.resource.url}
                  resource={res.resource}
                  palette={palette(res.resource.matiere, "matiere")}
                  delay={Math.min(i, 12) * 30}
                  contexte={`${res.niveaux.length > 4 ? `${res.niveaux[0]} → ${res.niveaux[res.niveaux.length - 1]}` : res.niveaux.join(", ")} · ${res.matieres.join(", ")}`}
                />
              ))}
            </div>
          )}
          {resultatsRecherche.length > MAX_RESULTATS ? (
            <p className="section-note">
              Seuls les {MAX_RESULTATS} premiers résultats sont affichés : ajoute un mot pour affiner.
            </p>
          ) : null}
        </section>
      ) : null}

      {/* ---------------- Étape 1 : la classe ---------------- */}
      {!parEtab && step === 1 && !etab && !enRecherche ? (
        <>
          {lastNiveau && niveauxDisponibles.includes(lastNiveau) ? (
            <div className="resume">
              <span>Content de te revoir ! Tu étais en {lastNiveau}.</span>
              <Link className="resume-btn" href={niveauHref(lastNiveau)} onClick={() => retenirNiveau(lastNiveau)}>
                Reprendre en {lastNiveau} →
              </Link>
            </div>
          ) : null}

          <section className="section-head" id="classes">
            <div>
              <p className="eyebrow">Étape 1</p>
              <h2>Tu es en quelle classe ?</h2>
            </div>
          </section>

          <div className="tile-grid">
            {cycles.map((c, i) => {
              const total = c.levels.reduce((sum, n) => sum + (countByNiveau.get(n) ?? 0), 0);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`tile ${openCycle === c.id ? "selected" : ""}`}
                  style={{ animationDelay: `${i * 50}ms` }}
                  aria-expanded={openCycle === c.id}
                  onClick={() => setOpenCycle((prev) => (prev === c.id ? null : c.id))}
                >
                  <span className="tile-icon"><CycleIcon cycle={c.id} /></span>
                  <span className="tile-title">{c.label}</span>
                  <span className="tile-hint">{c.hint}</span>
                  <span className="tile-count">{plural(total, "ressource")}</span>
                </button>
              );
            })}
          </div>

          {cycles
            .filter((c) => c.id === openCycle)
            .map((c) => (
              <section key={c.id} ref={panneauClasses} className="levels-panel card-surface">
                <h3>
                  <CycleIcon cycle={c.id} /> {c.label} : choisis ta classe
                </h3>
                <div className="tile-grid small">
                  {c.levels.map((n, i) => {
                    const p = palette(n, "niveau");
                    return (
                      <Link
                        key={n}
                        href={niveauHref(n)}
                        className="tile small-tile"
                        style={
                          {
                            "--tile-bg": p.base,
                            "--tile-border": p.border,
                            "--tile-text": p.text,
                            "--tile-strong": p.selected,
                            animationDelay: `${i * 40}ms`,
                          } as CSSProperties
                        }
                        onClick={() => retenirNiveau(n)}
                      >
                        <span className="tile-icon"><NiveauIcon niveau={n} /></span>
                        <span className="tile-title">{n}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}

          <section className="other-ways" aria-labelledby="other-ways-title">
            <div className="section-head">
              <div>
                <p className="eyebrow">Autres façons de chercher</p>
                <h2 id="other-ways-title">Tu sais déjà ce que tu cherches ?</h2>
              </div>
            </div>
            <div className="other-ways-grid">
              <Link href="/etablissements" className="other-way card-surface">
                <span className="other-way-icon" aria-hidden="true"><Building2 /></span>
                <span className="other-way-title">Par établissement</span>
                <span className="other-way-text">
                  Tous les cours publiés par une école, une université ou un lycée : l&apos;X, les ENS, le MIT, Stanford,
                  des universités françaises… sans choisir de classe ni de matière.
                </span>
                <span className="other-way-cta">
                  {plural(etabGroups.reduce((t, [, l]) => t + l.length, 0), "établissement")} →
                </span>
              </Link>
              <Link href="/avance" className="other-way card-surface">
                <span className="other-way-icon" aria-hidden="true"><Search /></span>
                <span className="other-way-title">Recherche avancée</span>
                <span className="other-way-text">
                  Combine plusieurs classes, matières, établissements, catégories (cours, exercices, vidéos) et langues
                  pour composer ta propre sélection.
                </span>
                <span className="other-way-cta">Ouvrir la recherche avancée →</span>
              </Link>
            </div>
          </section>
        </>
      ) : null}

      {/* ---------------- Étape 2 : la matière ---------------- */}
      {step === 2 ? (
        <>
          <section className="section-head" id="matieres" ref={choixMatiere}>
            <div>
              <p className="eyebrow">Étape 2</p>
              <h2>Choisis ta matière</h2>
            </div>
            <p className="section-note">
              {kind
                ? `${kindCount(countFor(null, kind), kind)} en ${niveau}`
                : `${plural(ressourcesNiveau.length, "ressource")} en ${niveau}`}
            </p>
          </section>

          {ressourcesNiveau.length ? (
            <div className="kind-filter" role="group" aria-label="Ce que tu cherches">
              <button type="button" className="kind-chip" aria-pressed={kind === null} onClick={() => setKind(null)}>
                Tout <span className="kind-count">{ressourcesNiveau.length}</span>
              </button>
              {kindCountsNiveau
                .filter((k) => k.count > 0 || k.id === kind)
                .map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    className="kind-chip"
                    title={k.hint}
                    aria-pressed={kind === k.id}
                    onClick={() => setKind((prev) => (prev === k.id ? null : k.id))}
                  >
                    <KindIcon kind={k.id} /> {k.label} <span className="kind-count">{k.count}</span>
                  </button>
                ))}
            </div>
          ) : null}

          {matieres.length === 0 ? (
            <EmptyState onBack={goHome} />
          ) : (
            <div className="tile-grid">
              {matieres.map(([m, count], i) => {
                const p = palette(m, "matiere");
                const nCours = countFor(m, "cours");
                const nKind = kind ? countFor(m, kind) : count;
                return (
                  <Link
                    key={m}
                    href={hrefMatiere(m)}
                    className={`tile ${kind && nKind === 0 ? "dimmed" : ""}`}
                    style={
                      {
                        "--tile-bg": p.base,
                        "--tile-border": p.border,
                        "--tile-text": p.text,
                        "--tile-strong": p.selected,
                        animationDelay: `${i * 40}ms`,
                      } as CSSProperties
                    }
                  >
                    <span className="tile-icon"><MatiereIcon matiere={m} /></span>
                    <span className="tile-title">{m}</span>
                    {kind ? (
                      <span className="tile-count">
                        {nKind === 0 ? `Pas de ${kindInfo(kind).label.toLowerCase()}` : <><KindIcon kind={kind} /> {kindCount(nKind, kind)}</>}
                      </span>
                    ) : (
                      <>
                        <span className="tile-hint">
                          {nCours ? <><KindIcon kind="cours" /> {plural(nCours, "cours complet")}</> : "Pas encore de cours complet"}
                        </span>
                        <span className="tile-count">{plural(count, "ressource")}</span>
                      </>
                    )}
                  </Link>
                );
              })}
              <Link
                href={hrefMatiere(ALL_SUBJECTS)}
                className="tile"
                style={{ animationDelay: `${matieres.length * 40}ms` }}
              >
                <span className="tile-icon"><ToutIcon /></span>
                <span className="tile-title">Tout voir</span>
                <span className="tile-hint">Toutes les matières de {niveau}</span>
                <span className="tile-count">
                  {kind ? <><KindIcon kind={kind} /> {kindCount(countFor(null, kind), kind)}</> : plural(ressourcesNiveau.length, "ressource")}
                </span>
              </Link>
            </div>
          )}
        </>
      ) : null}

      {/* ---------------- Étape 3 : les ressources ---------------- */}
      {step === 3 ? (
        <>
          <section className="section-head">
            <div>
              <p className="eyebrow">Étape 3</p>
              <h2>
                {kind ? <><KindIcon kind={kind} /> {kindCount(resultats.length, kind)}</> : `${plural(resultats.length, "ressource")} pour toi`}
              </h2>
            </div>
          </section>

          <div className="filters-bar">
          <div className="kind-filter" role="group" aria-label="Filtrer par catégorie">
            <button type="button" className="kind-chip" aria-pressed={kind === null} onClick={() => setKind(null)}>
              Tout <span className="kind-count">{ressourcesCours.length}</span>
            </button>
            {kindCounts
              .filter((k) => k.count > 0 || k.id === kind)
              .map((k) => (
                <button
                  key={k.id}
                  type="button"
                  className="kind-chip"
                  title={k.hint}
                  aria-pressed={kind === k.id}
                  onClick={() => setKind((prev) => (prev === k.id ? null : k.id))}
                >
                  <KindIcon kind={k.id} /> {k.label} <span className="kind-count">{k.count}</span>
                </button>
              ))}
          </div>
          <LangueFilter langues={languesCours} value={langue} onChange={setLangue} />
          </div>
          {kind ? <p className="kind-hint">{kindInfo(kind).hint}</p> : null}

          {groupes.length === 0 && (kind || langue) && ressourcesCours.length > 0 ? (
            <div className="empty card-surface">
              <div className="empty-icon">{kind ? <KindIcon kind={kind} /> : <Globe aria-hidden="true" />}</div>
              <h3>
                {kind
                  ? `Pas encore de « ${kindInfo(kind).label.toLowerCase()} »${langue ? ` en ${nomLangue(langue).toLocaleLowerCase("fr")}` : ""} ici`
                  : `Pas de ressource en ${nomLangue(langue!).toLocaleLowerCase("fr")} ici`}
              </h3>
              <p>D'autres ressources existent pour ce choix.</p>
              <p style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="resume-btn"
                  onClick={() => {
                    setKind(null);
                    setLangue(null);
                  }}
                >
                  Tout afficher ({ressourcesCours.length})
                </button>
              </p>
            </div>
          ) : groupes.length === 0 ? (
            <EmptyState onBack={() => router.push(niveauHref(niveau!))} />
          ) : null}

          {groupes.map(([titre, items]) => (
            <section key={titre} className="group">
              <h3 className="group-title">
                {matiere === ALL_SUBJECTS ? <MatiereIcon matiere={titre} /> : <Pin size="1em" aria-hidden="true" />} {titre}
                <span className="group-count">{items.length}</span>
              </h3>
              <div className="results-grid">
                {items.map((r, i) => (
                  <ResourceCard
                    key={`${r.niveau}-${r.matiere}-${r.url}`}
                    resource={r}
                    palette={palette(r.matiere, "matiere")}
                    delay={i * 40}
                  />
                ))}
              </div>
            </section>
          ))}

          <aside className="suggest card-surface">
            <span className="suggest-text"><Lightbulb size="1.2em" aria-hidden="true" /> Tu connais une bonne ressource pour {matiere === ALL_SUBJECTS ? `la ${niveau}` : `${matiereLabel} en ${niveau}`} ?</span>
            <Link className="resume-btn" href={lienSuggestion}>
              Suggérer une ressource →
            </Link>
          </aside>
        </>
      ) : null}

      <SiteFooter />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Carte de ressource                                                  */
/* ------------------------------------------------------------------ */

export function ResourceCard({
  resource: r,
  palette: p,
  delay,
  contexte,
}: {
  resource: Resource;
  palette: Required<ColorPalette>;
  delay: number;
  /** Classes et matière, affichées au-dessus des étiquettes (résultats de recherche). */
  contexte?: string;
}) {
  const [faviconOk, setFaviconOk] = useState(true);
  const info = typeInfo(r);
  const host = hostOf(r.url);
  const ytId = youtubeId(r.url);

  const style = {
    "--resource-bg": p.card,
    "--resource-border": p.border,
    "--resource-link": p.selected,
    "--resource-badge-bg": p.base,
    "--resource-badge-text": p.text,
    animationDelay: `${delay}ms`,
  } as CSSProperties;

  return (
    <article className="resource-card" style={style}>
      {ytId ? (
        <a className="resource-thumb" href={r.url} target="_blank" rel="noreferrer" aria-label={`Regarder : ${r.titre}`}>
          <img src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="play" aria-hidden="true">
            ▶
          </span>
        </a>
      ) : null}

      <div className="resource-body">
        {contexte ? <span className="search-context">{contexte}</span> : null}
        <div className="resource-tags">
          {natureOf(r) !== "ressource" ? (
            <span className={`tag nature-${natureOf(r)}`}>
              <KindIcon kind={natureOf(r)} /> {kindInfo(natureOf(r)).tag}
            </span>
          ) : null}
          <span className="tag">
            {info.icon} {info.label}
          </span>
          {r.chapitre ? <span className="tag neutral">{r.chapitre}</span> : null}
          {langueOf(r) !== "fr" ? (
            <span className="tag neutral" title={`Contenu en ${nomLangue(langueOf(r)).toLocaleLowerCase("fr")}`}>
              <Globe size="1em" aria-hidden="true" /> En {nomLangue(langueOf(r)).toLocaleLowerCase("fr")}
            </span>
          ) : null}
        </div>

        <h3>{r.titre}</h3>

        {r.source || host ? (
          <p className="resource-source">
            {host && faviconOk ? (
              <img src={`https://${host}/favicon.ico`} alt="" loading="lazy" onError={() => setFaviconOk(false)} />
            ) : null}
            <span>{r.source || host}</span>
          </p>
        ) : null}

        {r.type === "iframe" ? <iframe className="resource-frame" src={r.url} title={r.titre} loading="lazy" /> : null}

        {r.sousRessources?.length ? (
          <details className="parts">
            <summary>
              <ListOrdered size="1em" aria-hidden="true" />
              <span className="parts-label">
                {plural(r.sousRessources.length, r.nature === "cours" ? "chapitre" : "partie")}
              </span>
              <span className="parts-hint" aria-hidden="true" />
            </summary>
            <ol className={r.sousRessources.length > 12 ? "parts-long" : undefined}>
              {r.sousRessources.map((sub) => (
                <li key={sub.url}>
                  <a href={sub.url} target="_blank" rel="noreferrer">
                    <span>{sub.titre}</span> <ExternalLink size="0.9em" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ol>
          </details>
        ) : null}

        <div className="resource-actions">
          <a className="open-btn" href={r.url} target="_blank" rel="noreferrer">
            {info.action} <ExternalLink size="1em" aria-hidden="true" />
          </a>
          <FavoriButton url={r.url} titre={r.titre} />
        </div>

        <StarRating url={r.url} />
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* État vide                                                           */
/* ------------------------------------------------------------------ */

/** Puces « Toutes langues / Français / Anglais… », affichées seulement si plusieurs langues sont présentes. */
function LangueFilter({
  langues,
  value,
  onChange,
}: {
  langues: { code: string; count: number }[];
  value: string | null;
  onChange: (code: string | null) => void;
}) {
  if (langues.length < 2 && !value) return null;
  return (
    <div className="kind-filter langue-filter" role="group" aria-label="Filtrer par langue">
      <span className="langue-label">Langue :</span>
      <button type="button" className="kind-chip" aria-pressed={value === null} onClick={() => onChange(null)}>
        Toutes
      </button>
      {langues.map((l) => (
        <button
          key={l.code}
          type="button"
          className="kind-chip"
          aria-pressed={value === l.code}
          onClick={() => onChange(value === l.code ? null : l.code)}
        >
          <span className="langue-code">{codeLangue(l.code)}</span> {nomLangue(l.code)} <span className="kind-count">{l.count}</span>
        </button>
      ))}
    </div>
  );
}

function EmptyState({ onBack }: { onBack: () => void }) {
  return (
    <div className="empty card-surface">
      <div className="empty-icon"><SearchX aria-hidden="true" /></div>
      <h3>Rien par ici pour le moment</h3>
      <p>Aucune ressource n'est encore disponible pour ce choix.</p>
      <p style={{ marginTop: 14 }}>
        <button type="button" className="resume-btn" onClick={onBack}>
          <ArrowLeft size="1em" aria-hidden="true" /> Revenir en arrière
        </button>
      </p>
    </div>
  );
}
