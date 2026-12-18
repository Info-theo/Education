"use client";

// Page d'administration : le catalogue (ajout, modification, archivage des ressources),
// les suggestions et les notes. La page elle-même est publique, mais les données et les
// écritures ne le sont pas : Supabase les réserve à un compte dont le profil a le rôle
// « admin » (règles RLS de la base). Elle n'est liée depuis aucune autre page.
import SiteHeader from "../../components/SiteHeader";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "../../lib/supabase";
import { Ressources, RessourceForm, useReferentiels, vide } from "./ressources";

type Statut = "en_attente" | "acceptee" | "refusee";

interface SuggestionRow {
  id: number;
  url: string;
  titre: string | null;
  commentaire: string | null;
  statut: Statut;
  cree_le: string;
  niveaux: { nom: string } | null;
  matieres: { nom: string } | null;
}

interface NoteRow {
  note: number;
  commentaire: string | null;
  maj_le: string;
  ressources: { titre: string; url: string } | null;
}

const STATUTS: Record<Statut, string> = { en_attente: "En attente", acceptee: "Acceptée", refusee: "Refusée" };
const date = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function AdminPageClient() {
  const [session, setSession] = useState<Session | null>(null);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) {
      setPret(true);
      return;
    }
    const db = supabase();
    db.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setPret(true);
    });
    const { data: abo } = db.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => abo.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setAdmin(null);
      return;
    }
    supabase()
      .rpc("est_admin")
      .then(({ data }) => setAdmin(data === true));
  }, [session]);

  return (
    <main className="page-shell simple-shell">
      <SiteHeader />
      <header className="simple-head">
        <p className="eyebrow">Administration</p>
        <h1>Catalogue, suggestions et notes</h1>
        {session ? (
          <p>
            Connecté : {session.user.email}{" "}
            <button type="button" className="btn btn-outline" style={{ padding: "4px 10px", marginLeft: 8 }} onClick={() => supabase().auth.signOut()}>
              Se déconnecter
            </button>
          </p>
        ) : null}
      </header>

      {!supabaseConfigured ? (
        <p className="form-message erreur">Supabase n'est pas configuré pour cette version du site.</p>
      ) : !pret ? null : !session ? (
        <Connexion />
      ) : admin === null ? (
        <p>Vérification des droits…</p>
      ) : !admin ? (
        <p className="form-message erreur">Ce compte n'a pas les droits d'administration.</p>
      ) : (
        <Tableau />
      )}
    </main>
  );
}

function Connexion() {
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const connecter = async (e: FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    setErreur("");
    const { error } = await supabase().auth.signInWithPassword({ email, password: motDePasse });
    setEnvoi(false);
    if (error) setErreur("Connexion refusée : vérifie l'e-mail et le mot de passe.");
  };

  return (
    <form className="form-card card-surface" onSubmit={connecter}>
      <label className="form-field">
        E-mail
        <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="form-field">
        Mot de passe
        <input
          type="password"
          required
          autoComplete="current-password"
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
        />
      </label>
      {erreur ? (
        <p className="form-message erreur" role="alert">
          {erreur}
        </p>
      ) : null}
      <div className="form-actions">
        <button type="submit" className="btn btn-accent" disabled={envoi}>
          {envoi ? "Connexion…" : "Se connecter"}
        </button>
      </div>
    </form>
  );
}

function Tableau() {
  const [onglet, setOnglet] = useState<"ressources" | "suggestions" | "notes">("ressources");
  const [aAjouter, setAAjouter] = useState<SuggestionRow | null>(null);
  const { refs } = useReferentiels();
  const [filtre, setFiltre] = useState<Statut | "toutes">("en_attente");
  const [suggestions, setSuggestions] = useState<SuggestionRow[]>([]);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [erreur, setErreur] = useState("");

  const charger = useCallback(async () => {
    const db = supabase();
    const [s, n] = await Promise.all([
      db
        .from("suggestions")
        .select("id, url, titre, commentaire, statut, cree_le, niveaux(nom), matieres(nom)")
        .order("cree_le", { ascending: false }),
      db.from("notes").select("note, commentaire, maj_le, ressources(titre, url)").order("maj_le", { ascending: false }),
    ]);
    if (s.error || n.error) setErreur((s.error ?? n.error)!.message);
    setSuggestions((s.data ?? []) as unknown as SuggestionRow[]);
    setNotes((n.data ?? []) as unknown as NoteRow[]);
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  const changerStatut = async (id: number, statut: Statut) => {
    const { error } = await supabase().from("suggestions").update({ statut }).eq("id", id);
    if (error) setErreur(error.message);
    else setSuggestions((prev) => prev.map((s) => (s.id === id ? { ...s, statut } : s)));
  };

  const supprimer = async (id: number) => {
    if (!window.confirm("Supprimer définitivement cette suggestion ?")) return;
    const { error } = await supabase().from("suggestions").delete().eq("id", id);
    if (error) setErreur(error.message);
    else setSuggestions((prev) => prev.filter((s) => s.id !== id));
  };

  const enAttente = suggestions.filter((s) => s.statut === "en_attente").length;
  const visibles = filtre === "toutes" ? suggestions : suggestions.filter((s) => s.statut === filtre);

  /** Notes regroupées par ressource : moyenne, nombre et commentaires. */
  const parRessource = useMemo(() => {
    const map = new Map<string, { titre: string; url: string; notes: NoteRow[] }>();
    for (const n of notes) {
      const url = n.ressources?.url ?? "?";
      if (!map.has(url)) map.set(url, { titre: n.ressources?.titre ?? url, url, notes: [] });
      map.get(url)!.notes.push(n);
    }
    return [...map.values()]
      .map((g) => ({ ...g, moyenne: g.notes.reduce((t, n) => t + n.note, 0) / g.notes.length }))
      .sort((a, b) => b.notes.length - a.notes.length || b.moyenne - a.moyenne);
  }, [notes]);

  return (
    <>
      <div className="admin-tabs kind-filter" role="tablist">
        <button type="button" className="kind-chip" aria-pressed={onglet === "ressources"} onClick={() => setOnglet("ressources")}>
          Ressources
        </button>
        <button type="button" className="kind-chip" aria-pressed={onglet === "suggestions"} onClick={() => setOnglet("suggestions")}>
          Suggestions <span className="kind-count">{enAttente} en attente</span>
        </button>
        <button type="button" className="kind-chip" aria-pressed={onglet === "notes"} onClick={() => setOnglet("notes")}>
          Notes <span className="kind-count">{notes.length}</span>
        </button>
        {onglet !== "ressources" ? (
          <button type="button" className="kind-chip" onClick={charger}>
            ↻ Actualiser
          </button>
        ) : null}
      </div>

      {erreur ? <p className="form-message erreur">{erreur}</p> : null}

      {onglet === "ressources" ? (
        <Ressources />
      ) : aAjouter ? (
        <RessourceForm
          initial={{
            ...vide(aAjouter.niveaux && aAjouter.matieres ? [{ niveau: aAjouter.niveaux.nom, matiere: aAjouter.matieres.nom }] : []),
            url: aAjouter.url,
            titre: aAjouter.titre ?? "",
          }}
          ancienneUrl={null}
          refs={refs}
          suggestion={aAjouter.id}
          onFini={() => {
            setSuggestions((prev) => prev.map((x) => (x.id === aAjouter.id ? { ...x, statut: "acceptee" } : x)));
            setAAjouter(null);
          }}
          onAnnuler={() => setAAjouter(null)}
        />
      ) : onglet === "suggestions" ? (
        <>
          <div className="kind-filter" role="group" aria-label="Filtrer par statut">
            {(["en_attente", "acceptee", "refusee", "toutes"] as const).map((f) => (
              <button key={f} type="button" className="kind-chip" aria-pressed={filtre === f} onClick={() => setFiltre(f)}>
                {f === "toutes" ? "Toutes" : STATUTS[f]}
              </button>
            ))}
          </div>
          <div className="admin-list">
            {visibles.length === 0 ? <p className="section-note">Aucune suggestion ici.</p> : null}
            {visibles.map((s) => (
              <article key={s.id} className="admin-item card-surface">
                <h3>{s.titre || s.url}</h3>
                <a href={s.url} target="_blank" rel="noreferrer noopener">
                  {s.url}
                </a>
                <div className="admin-meta">
                  <span className={`statut statut-${s.statut}`}>{STATUTS[s.statut]}</span>
                  <span>{[s.niveaux?.nom, s.matieres?.nom].filter(Boolean).join(" · ") || "Classe et matière non précisées"}</span>
                  <span>{date(s.cree_le)}</span>
                </div>
                {s.commentaire ? <p className="admin-comment">{s.commentaire}</p> : null}
                <div className="admin-actions">
                  {s.statut !== "acceptee" ? (
                    <button type="button" className="btn btn-outline" onClick={() => setAAjouter(s)}>
                      ✓ Ajouter au catalogue
                    </button>
                  ) : null}
                  {s.statut !== "refusee" ? (
                    <button type="button" className="btn btn-outline" onClick={() => changerStatut(s.id, "refusee")}>
                      ✕ Refuser
                    </button>
                  ) : null}
                  {s.statut !== "en_attente" ? (
                    <button type="button" className="btn btn-outline" onClick={() => changerStatut(s.id, "en_attente")}>
                      Remettre en attente
                    </button>
                  ) : null}
                  <button type="button" className="btn btn-outline" onClick={() => supprimer(s.id)}>
                    Supprimer
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="admin-list">
          {parRessource.length === 0 ? (
            <p className="section-note">
              Aucune note pour l'instant. Les notes sont réservées aux personnes connectées : elles arriveront quand la
              connexion sera ouverte sur le site.
            </p>
          ) : null}
          {parRessource.map((g) => (
            <article key={g.url} className="admin-item card-surface">
              <h3>{g.titre}</h3>
              <a href={g.url} target="_blank" rel="noreferrer noopener">
                {g.url}
              </a>
              <div className="admin-meta">
                <span className="note-bar">
                  {"★".repeat(Math.round(g.moyenne))}
                  {"☆".repeat(5 - Math.round(g.moyenne))}
                </span>
                <span>
                  {g.moyenne.toFixed(1).replace(".", ",")}/5 · {g.notes.length} note{g.notes.length > 1 ? "s" : ""}
                </span>
                <span>
                  {[5, 4, 3, 2, 1].map((k) => `${k}★ ${g.notes.filter((n) => n.note === k).length}`).join("  ")}
                </span>
              </div>
              {g.notes
                .filter((n) => n.commentaire)
                .map((n, i) => (
                  <p key={i} className="admin-comment">
                    {n.note}/5 · {n.commentaire}
                  </p>
                ))}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
