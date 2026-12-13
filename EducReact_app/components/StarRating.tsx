"use client";

import { useEffect, useState } from "react";
import { envoyerNote, maNote, supabaseConfigured } from "../lib/feedback";
import { supabase } from "../lib/supabase";

/**
 * Étoiles de notation. Affichées seulement aux personnes connectées : les notes sont liées
 * à un compte et lisibles uniquement par l'admin. Sans connexion, rien n'est affiché.
 */
export default function StarRating({ url }: { url: string }) {
  const [connecte, setConnecte] = useState(false);
  const [given, setGiven] = useState<number | null>(null);
  const [hover, setHover] = useState(0);
  const [etat, setEtat] = useState<"" | "envoi" | "ok" | "erreur">("");

  useEffect(() => {
    if (!supabaseConfigured) return;
    let actif = true;
    const db = supabase();
    const maj = async () => {
      const { data } = await db.auth.getSession();
      if (!actif) return;
      setConnecte(Boolean(data.session));
      if (data.session) setGiven(await maNote(url).catch(() => null));
    };
    maj();
    const { data: abo } = db.auth.onAuthStateChange(() => maj());
    return () => {
      actif = false;
      abo.subscription.unsubscribe();
    };
  }, [url]);

  if (!connecte) return null;

  const noter = async (n: number) => {
    setEtat("envoi");
    try {
      await envoyerNote(url, n);
      setGiven(n);
      setEtat("ok");
    } catch {
      setEtat("erreur");
    }
  };

  const shown = hover || given || 0;
  return (
    <div className="rating" onMouseLeave={() => setHover(0)}>
      <span className="rating-label">
        {etat === "erreur" ? "Erreur, réessaie" : etat === "ok" ? `Merci ! ${given}/5` : given ? `Ta note : ${given}/5` : "Noter :"}
      </span>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`star ${n <= shown ? "on" : ""}`}
          aria-label={`Noter ${n} sur 5`}
          disabled={etat === "envoi"}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onClick={() => noter(n)}
        >
          ★
        </button>
      ))}
    </div>
  );
}
