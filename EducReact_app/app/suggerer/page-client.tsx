"use client";

import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import { useEffect, useState, type FormEvent } from "react";
import { envoyerSuggestion, supabaseConfigured } from "../../lib/feedback";

export default function SuggestPageClient({ niveaux, matieres }: { niveaux: string[]; matieres: string[] }) {
  const [url, setUrl] = useState("");
  const [titre, setTitre] = useState("");
  const [niveau, setNiveau] = useState("");
  const [matiere, setMatiere] = useState("");
  const [commentaire, setCommentaire] = useState("");
  const [piege, setPiege] = useState("");
  const [etat, setEtat] = useState<"" | "envoi" | "ok" | "erreur">("");
  const [erreur, setErreur] = useState("");

  // Classe et matière pré-remplies depuis le lien (« Suggérer une ressource » d'une page de matière).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const n = p.get("niveau");
    const m = p.get("matiere");
    if (n && niveaux.includes(n)) setNiveau(n);
    if (m && matieres.includes(m)) setMatiere(m);
  }, [niveaux, matieres]);

  const envoyer = async (e: FormEvent) => {
    e.preventDefault();
    if (piege) {
      setEtat("ok"); // robot : on fait comme si de rien n'était
      return;
    }
    setEtat("envoi");
    setErreur("");
    try {
      await envoyerSuggestion({ url: url.trim(), titre, niveau, matiere, commentaire });
      setEtat("ok");
      setUrl("");
      setTitre("");
      setCommentaire("");
    } catch (err) {
      setEtat("erreur");
      setErreur(err instanceof Error ? err.message : "Envoi impossible");
    }
  };

  return (
    <main className="page-shell simple-shell">
      <SiteHeader />

      <header className="simple-head">
        <p className="eyebrow">Suggérer une ressource</p>
        <h1>Tu connais un bon cours gratuit en ligne ?</h1>
        <p>
          Propose-le ici : nous le regardons, et s'il est de qualité et gratuit, nous l'ajoutons au site. Pas besoin de
          compte, et ta suggestion n'est visible que par l'équipe.
        </p>
      </header>

      {!supabaseConfigured ? (
        <p className="form-message erreur">Les suggestions ne sont pas disponibles sur cette version du site.</p>
      ) : (
        <form className="form-card card-surface" onSubmit={envoyer}>
          <label className="form-field">
            Adresse de la ressource *
            <input
              type="url"
              required
              maxLength={2000}
              placeholder="https://…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>

          <label className="form-field">
            Titre <small>(facultatif)</small>
            <input
              type="text"
              maxLength={300}
              placeholder="Ex. : Cours de géométrie de 5e"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
            />
          </label>

          <div className="form-row">
            <label className="form-field">
              Classe
              <select value={niveau} onChange={(e) => setNiveau(e.target.value)}>
                <option value="">Je ne sais pas / plusieurs</option>
                {niveaux.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              Matière
              <select value={matiere} onChange={(e) => setMatiere(e.target.value)}>
                <option value="">Je ne sais pas / plusieurs</option>
                {matieres.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="form-field">
            Pourquoi la recommandes-tu ? <small>(facultatif)</small>
            <textarea
              maxLength={2000}
              placeholder="Ce qu'on y trouve, pour qui c'est utile…"
              value={commentaire}
              onChange={(e) => setCommentaire(e.target.value)}
            />
          </label>

          <label className="form-trap" aria-hidden="true">
            Ne pas remplir
            <input type="text" tabIndex={-1} autoComplete="off" value={piege} onChange={(e) => setPiege(e.target.value)} />
          </label>

          <p className="form-field" style={{ margin: 0 }}>
            <small>N'indique pas d'informations personnelles (nom, e-mail, téléphone) dans ce formulaire.</small>
          </p>

          {etat === "ok" ? (
            <p className="form-message ok" role="status">
              Merci ! Ta suggestion a bien été envoyée.
            </p>
          ) : null}
          {etat === "erreur" ? (
            <p className="form-message erreur" role="alert">
              {erreur}
            </p>
          ) : null}

          <div className="form-actions">
            <button type="submit" className="btn btn-accent" disabled={etat === "envoi"}>
              {etat === "envoi" ? "Envoi…" : "Envoyer la suggestion"}
            </button>
          </div>
        </form>
      )}
      <SiteFooter />
    </main>
  );
}
