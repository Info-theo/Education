"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Vrai si le site a été construit avec les variables Supabase (Vercel, local) ; faux sur GitHub Pages. */
export const supabaseConfigured = Boolean(URL && KEY);

let client: SupabaseClient | null = null;

/** Client Supabase du navigateur (clé publique ; la session de connexion est gardée dans ce navigateur). */
export function supabase(): SupabaseClient {
  if (!URL || !KEY) throw new Error("Supabase n'est pas configuré pour ce site.");
  client ??= createClient(URL, KEY);
  return client;
}
