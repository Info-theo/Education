"use client";

// Gestion du catalogue depuis /admin/ : recherche, ajout, modification, archivage et suppression
// des ressources. Écritures par la fonction SQL enregistrer_ressource() (réservée aux admins) ;
// catalogue.json est mis à jour chaque nuit à partir de la base.
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

export interface Classement {
  niveau: string;
  matiere: string;
  titre?: string | null;
}

export interface RessourceEdit {
  url: string;
  titre: string;
  type: "link" | "video" | "iframe";
  nature: "cours" | "exercices" | "ressource";
  source: string;
  langue: string;
  chapitre: string;
  statut: "actif" | "archive";
  motif: string;
  classements: Classement[];
}

interface RessourceRow {
  url: string;
  titre: string;
  type: RessourceEdit["type"];
  nature: RessourceEdit["nature"];
  langue: string;
  chapitre: string | null;
  statut: RessourceEdit["statut"];
  motif_archive: string | null;
  lien_etat: string;
  maj_le: string;
  sources: { nom: string } | null;
  classements: { titre: string | null; niveaux: { nom: string } | null; matieres: { nom: string } | null }[];
}

export interface Referentiels {
  niveaux: string[];
  matieres: string[];
  sources: string[];
}

const NATURES = { cours: "Cours", exercices: "Exercices", ressource: "Ressource" } as const;
const TYPES = { link: "Site web", video: "Vidéo", iframe: "Page intégrée" } as const;
const LANGUES = { fr: "Français", en: "Anglais", es: "Espagnol", de: "Allemand", it: "Italien" } as const;

export const vide = (classements: Classement[] = []): RessourceEdit => ({
  url: "",
  titre: "",
  type: "link",
  nature: "cours",
  source: "",
  langue: "fr",
  chapitre: "",
  statut: "actif",
  motif: "",
  classements,
});

const versEdit = (r: RessourceRow): RessourceEdit => ({
  url: r.url,
  titre: r.titre,
  type: r.type,
  nature: r.nature,
  source: r.sources?.nom ?? "",
  langue: r.langue || "fr",
  chapitre: r.chapitre ?? "",
  statut: r.statut,
  motif: r.motif_archive ?? "",
  classements: r.classements
    .filter((c) => c.niveaux && c.matieres)
    .map((c) => ({ niveau: c.niveaux!.nom, matiere: c.matieres!.nom, titre: c.titre })),
});

const normaliser = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Niveaux (dans l'ordre d'affichage), matières et sources, pour les listes du formulaire. */
export function useReferentiels() {
  const [refs, setRefs] = useState<Referentiels>({ niveaux: [], matieres: [], sources: [] });
  const charger = useCallback(async () => {
    const db = supabase();
    const [n, m, s] = await Promise.all([
      db.from("niveaux").select("nom").order("ordre"),
      db.from("matieres").select("nom").order("nom"),
      db.from("sources").select("nom").order("nom"),
    ]);
    setRefs({
      niveaux: (n.data ?? []).map((x) => x.nom as string),
      matieres: (m.data ?? []).map((x) => x.nom as string),
      sources: (s.data ?? []).map((x) => x.nom as string),
    });
  }, []);
  useEffect(() => {
    charger();
  }, [charger]);
  return { refs, recharger: charger };
}

/** Enregistre une ressource (ajout si ancienneUrl est null). Renvoie un message d'erreur, ou null. */
export async function enregistrer(r: RessourceEdit, ancienneUrl: string | null, suggestion?: number): Promise<string | null> {
  const { error } = await supabase().rpc("enregistrer_ressource", {
    p_ancienne_url: ancienneUrl,
    p_url: r.url.trim(),
    p_titre: r.titre.trim(),
    p_type: r.type,
    p_nature: r.nature,
    p_source: r.source.trim() || null,
    p_langue: r.langue,
    p_chapitre: r.chapitre.trim() || null,
    p_statut: r.statut,
    p_motif: r.statut === "archive" ? r.motif.trim() || null : null,
    p_classements: r.classements,
    p_suggestion: suggestion ?? null,
  });
  if (!error) return null;
  if (error.code === "PGRST202") {
    return "La fonction enregistrer_ressource n'existe pas encore : applique la migration supabase/migrations/20261218000000_admin_ressources.sql.";
  }
  return error.message;
}

/* ------------------------------------------------------------------ */
/* Formulaire                                                          */
/* ------------------------------------------------------------------ */

export function RessourceForm({
  initial,
  ancienneUrl,
  refs,
  suggestion,
  onFini,
  onAnnuler,
}: {
  initial: RessourceEdit;
  ancienneUrl: string | null;
  refs: Referentiels;
  suggestion?: number;
  onFini: () => void;
  onAnnuler: () => void;
}) {
  const [r, setR] = useState<RessourceEdit>(initial);
  const [niveau, setNiveau] = useState(initial.classements[0]?.niveau ?? "");
  const [matiere, setMatiere] = useState(initial.classements[0]?.matiere ?? "");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const maj = <K extends keyof RessourceEdit>(k: K, v: RessourceEdit[K]) => setR((x) => ({ ...x, [k]: v }));

  const ajouterClassement = () => {
    if (!niveau || !matiere) return;
    if (r.classements.some((c) => c.niveau === niveau && c.matiere === matiere)) return;
    maj("classements", [...r.classements, { niveau, matiere }]);
  };

  const valider = async (e: FormEvent) => {
    e.preventDefault();
    if (!r.classements.length) {
      setErreur("Ajoute au moins une classe et une matière.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    const err = await enregistrer(r, ancienneUrl, suggestion);
    setEnvoi(false);
    if (err) setErreur(err);
    else onFini();
  };

  const supprimer = async () => {
    if (!ancienneUrl) return;
    if (!window.confirm("Supprimer définitivement cette ressource, avec ses notes et favoris ? (Pour la masquer seulement, archive-la.)")) return;
    const { error } = await supabase().from("ressources").delete().eq("url", ancienneUrl);
    if (error) setErreur(error.message);
    else onFini();
  };

  return (
    <form className="form-card card-surface admin-form" onSubmit={valider}>
      <h2 className="section-title-sm">{ancienneUrl ? "Modifier la ressource" : "Ajouter une ressource"}</h2>

      <label className="form-field">
        Adresse
        <input type="url" required value={r.url} onChange={(e) => maj("url", e.target.value)} placeholder="https://…" />
      </label>
      <label className="form-field">
        Titre
        <input required value={r.titre} onChange={(e) => maj("titre", e.target.value)} />
        <small>Ce que l'élève voit : dis ce qu'il trouvera (« Cours de maths de 6e en vidéo »).</small>
      </label>

      <div className="form-row">
        <label className="form-field">
          Nature
          <select value={r.nature} onChange={(e) => maj("nature", e.target.value as RessourceEdit["nature"])}>
            {Object.entries(NATURES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Type
          <select value={r.type} onChange={(e) => maj("type", e.target.value as RessourceEdit["type"])}>
            {Object.entries(TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Langue
          <select value={r.langue} onChange={(e) => maj("langue", e.target.value)}>
            {Object.entries(LANGUES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
            {r.langue in LANGUES ? null : <option value={r.langue}>{r.langue}</option>}
          </select>
        </label>
      </div>

      <div className="form-row">
        <label className="form-field">
          Source
          <input list="admin-sources" value={r.source} onChange={(e) => maj("source", e.target.value)} />
          <small>Site ou auteur. Un nouveau nom crée une nouvelle source.</small>
          <datalist id="admin-sources">
            {refs.sources.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <label className="form-field">
          Chapitre
          <input value={r.chapitre} onChange={(e) => maj("chapitre", e.target.value)} />
          <small>Facultatif.</small>
        </label>
      </div>

      <fieldset className="admin-classements">
        <legend>Classes et matières</legend>
        <div className="kind-filter">
          {r.classements.map((c) => (
            <span key={`${c.niveau}|${c.matiere}`} className="kind-chip" aria-pressed="true">
              {c.niveau} · {c.matiere}
              <button
                type="button"
                className="chip-retirer"
                aria-label={`Retirer ${c.niveau} ${c.matiere}`}
                onClick={() => maj("classements", r.classements.filter((x) => x !== c))}
              >
                ×
              </button>
            </span>
          ))}
          {r.classements.length === 0 ? <span className="section-note">Aucune pour l'instant.</span> : null}
        </div>
        <div className="form-row admin-ajout-classement">
          <label className="form-field">
            Classe
            <select value={niveau} onChange={(e) => setNiveau(e.target.value)}>
              <option value="">Choisir…</option>
              {refs.niveaux.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Matière
            <select value={matiere} onChange={(e) => setMatiere(e.target.value)}>
              <option value="">Choisir…</option>
              {refs.matieres.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-outline" onClick={ajouterClassement} disabled={!niveau || !matiere}>
            Ajouter
          </button>
        </div>
      </fieldset>

      <div className="form-row">
        <label className="form-field">
          Statut
          <select value={r.statut} onChange={(e) => maj("statut", e.target.value as RessourceEdit["statut"])}>
            <option value="actif">Publiée</option>
            <option value="archive">Archivée (masquée)</option>
          </select>
        </label>
        {r.statut === "archive" ? (
          <label className="form-field">
            Motif
            <input value={r.motif} onChange={(e) => maj("motif", e.target.value)} placeholder="Lien cassé depuis…" />
          </label>
        ) : null}
      </div>

      {erreur ? (
        <p className="form-message erreur" role="alert">
          {erreur}
        </p>
      ) : null}
      <div className="form-actions">
        <button type="submit" className="btn btn-accent" disabled={envoi}>
          {envoi ? "Enregistrement…" : suggestion ? "Ajouter au catalogue" : "Enregistrer"}
        </button>
        <button type="button" className="btn btn-outline" onClick={onAnnuler}>
          Annuler
        </button>
        {ancienneUrl ? (
          <button type="button" className="btn btn-outline admin-danger" onClick={supprimer}>
            Supprimer
          </button>
        ) : null}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Liste et recherche                                                  */
/* ------------------------------------------------------------------ */

const PAR_PAGE = 30;

export function Ressources() {
  const { refs, recharger } = useReferentiels();
  const [lignes, setLignes] = useState<RessourceRow[]>([]);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [recherche, setRecherche] = useState("");
  const [statut, setStatut] = useState<"actif" | "archive" | "toutes">("actif");
  const [limite, setLimite] = useState(PAR_PAGE);
  const [edition, setEdition] = useState<{ initial: RessourceEdit; ancienneUrl: string | null } | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase()
      .from("ressources")
      .select(
        "url, titre, type, nature, langue, chapitre, statut, motif_archive, lien_etat, maj_le, sources(nom), classements(titre, niveaux(nom), matieres(nom))"
      )
      .order("maj_le", { ascending: false })
      .limit(5000);
    if (error) setErreur(error.message);
    setLignes((data ?? []) as unknown as RessourceRow[]);
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  const filtrees = useMemo(() => {
    const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
    return lignes.filter((r) => {
      if (statut !== "toutes" && r.statut !== statut) return false;
      if (!mots.length) return true;
      const texte = normaliser(
        [r.titre, r.url, r.sources?.nom ?? "", ...r.classements.map((c) => `${c.niveaux?.nom} ${c.matieres?.nom}`)].join(" ")
      );
      return mots.every((m) => texte.includes(m));
    });
  }, [lignes, recherche, statut]);

  const fini = (quoi: string) => {
    setEdition(null);
    setMessage(`${quoi} Le site sera à jour dans l'heure, et catalogue.json la nuit prochaine.`);
    charger();
    recharger();
  };

  if (edition) {
    return (
      <RessourceForm
        initial={edition.initial}
        ancienneUrl={edition.ancienneUrl}
        refs={refs}
        onFini={() => fini(edition.ancienneUrl ? "Ressource enregistrée." : "Ressource ajoutée.")}
        onAnnuler={() => setEdition(null)}
      />
    );
  }

  return (
    <>
      <div className="admin-barre">
        <input
          type="search"
          className="admin-recherche"
          placeholder="Rechercher : titre, adresse, source, classe…"
          value={recherche}
          onChange={(e) => {
            setRecherche(e.target.value);
            setLimite(PAR_PAGE);
          }}
          aria-label="Rechercher une ressource"
        />
        <button type="button" className="btn btn-accent" onClick={() => setEdition({ initial: vide(), ancienneUrl: null })}>
          + Ajouter une ressource
        </button>
      </div>
      <div className="kind-filter" role="group" aria-label="Filtrer par statut">
        {(
          [
            ["actif", "Publiées"],
            ["archive", "Archivées"],
            ["toutes", "Toutes"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} type="button" className="kind-chip" aria-pressed={statut === k} onClick={() => setStatut(k)}>
            {l} <span className="kind-count">{k === "toutes" ? lignes.length : lignes.filter((r) => r.statut === k).length}</span>
          </button>
        ))}
      </div>

      {message ? <p className="form-message ok">{message}</p> : null}
      {erreur ? <p className="form-message erreur">{erreur}</p> : null}

      <div className="admin-list">
        {filtrees.length === 0 ? <p className="section-note">Aucune ressource ne correspond.</p> : null}
        {filtrees.slice(0, limite).map((r) => (
          <article key={r.url} className="admin-item card-surface">
            <h3>{r.titre}</h3>
            <a href={r.url} target="_blank" rel="noreferrer noopener">
              {r.url}
            </a>
            <div className="admin-meta">
              {r.statut === "archive" ? <span className="statut statut-refusee">Archivée</span> : null}
              {r.lien_etat === "casse" ? <span className="statut statut-en_attente">Lien cassé</span> : null}
              <span>{NATURES[r.nature]}</span>
              {r.sources?.nom ? <span>{r.sources.nom}</span> : null}
              <span>
                {r.classements
                  .map((c) => `${c.niveaux?.nom} · ${c.matieres?.nom}`)
                  .slice(0, 4)
                  .join(", ")}
                {r.classements.length > 4 ? ` et ${r.classements.length - 4} autres` : ""}
              </span>
            </div>
            {r.motif_archive ? <p className="admin-comment">{r.motif_archive}</p> : null}
            <div className="admin-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEdition({ initial: versEdit(r), ancienneUrl: r.url })}>
                Modifier
              </button>
            </div>
          </article>
        ))}
        {filtrees.length > limite ? (
          <button type="button" className="btn btn-outline" onClick={() => setLimite((l) => l + PAR_PAGE)}>
            Afficher plus ({filtrees.length - limite} restantes)
          </button>
        ) : null}
      </div>
    </>
  );
}
