"use client";

// Suggestions et notes, enregistrées dans Supabase et lisibles uniquement par l'admin (page /admin).
//  * Suggestion : sans compte, par la fonction SQL suggerer() (validation et garde-fous côté base).
//  * Note : réservée aux personnes connectées, par la fonction SQL noter() (une note par compte).
import { supabase, supabaseConfigured } from "./supabase";

export { supabaseConfigured };

/** Lien vers le formulaire de suggestion, pré-rempli avec la classe et la matière en cours. */
export function suggestHref(niveau?: string | null, matiere?: string | null): string {
  const params = new URLSearchParams();
  if (niveau) params.set("niveau", niveau);
  if (matiere) params.set("matiere", matiere);
  const qs = params.toString();
  return `/suggerer/${qs ? `?${qs}` : ""}`;
}

/** Identifiant aléatoire de ce navigateur : sert seulement à limiter les envois en masse. */
function visiteur(): string {
  const KEY = "education:visiteur";
  try {
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export interface Suggestion {
  url: string;
  titre?: string;
  niveau?: string;
  matiere?: string;
  commentaire?: string;
}

export async function envoyerSuggestion(s: Suggestion): Promise<void> {
  const { error } = await supabase().rpc("suggerer", {
    p_url: s.url,
    p_visiteur: visiteur(),
    p_titre: s.titre || null,
    p_niveau: s.niveau || null,
    p_matiere: s.matiere || null,
    p_commentaire: s.commentaire || null,
  });
  // PGRST202 : la fonction n'existe pas encore (migration non appliquée).
  if (error) {
    throw new Error(error.code === "PGRST202" ? "Les suggestions ne sont pas encore ouvertes : réessaie plus tard." : error.message);
  }
}

export async function envoyerNote(url: string, note: number): Promise<void> {
  const { error } = await supabase().rpc("noter", { p_url: url, p_note: note });
  if (error) throw new Error(error.message);
}

/** Note déjà donnée par la personne connectée (null si aucune). */
export async function maNote(url: string): Promise<number | null> {
  const db = supabase();
  const { data: session } = await db.auth.getSession();
  if (!session.session) return null;
  const { data } = await db
    .from("notes")
    .select("note, ressources!inner(url)")
    .eq("ressources.url", url)
    .eq("user_id", session.session.user.id)
    .maybeSingle();
  return (data as { note: number } | null)?.note ?? null;
}
