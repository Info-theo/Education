"use client";

// Cours favoris (« Mes favoris ») : la liste des adresses est gardée dans le navigateur (localStorage),
// sans compte. Tous les boutons et compteurs de la page se mettent à jour ensemble, y compris
// d'un onglet à l'autre (événement « storage »).
import { useCallback, useSyncExternalStore } from "react";

const CLE = "education:favoris";
const EVENEMENT = "education:favoris";

let cache: string[] | null = null;

function lire(): string[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(window.localStorage.getItem(CLE) ?? "[]");
    cache = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    cache = [];
  }
  return cache;
}

function ecrire(urls: string[]) {
  cache = urls;
  try {
    window.localStorage.setItem(CLE, JSON.stringify(urls));
  } catch {
    /* stockage indisponible (navigation privée…) : la liste vit le temps de la page */
  }
  window.dispatchEvent(new Event(EVENEMENT));
}

function abonner(rappel: () => void) {
  const surStockage = (e: StorageEvent) => {
    if (e.key === CLE) {
      cache = null;
      rappel();
    }
  };
  window.addEventListener(EVENEMENT, rappel);
  window.addEventListener("storage", surStockage);
  return () => {
    window.removeEventListener(EVENEMENT, rappel);
    window.removeEventListener("storage", surStockage);
  };
}

const VIDE: string[] = [];

/** Adresses des favoris, du plus récent au plus ancien, et actions pour les modifier. */
export function useFavoris() {
  const urls = useSyncExternalStore(abonner, lire, () => VIDE);
  const estFavori = useCallback((url: string) => urls.includes(url), [urls]);
  const basculer = useCallback((url: string) => {
    const actuels = lire();
    ecrire(actuels.includes(url) ? actuels.filter((u) => u !== url) : [url, ...actuels]);
  }, []);
  const vider = useCallback(() => ecrire([]), []);
  return { urls, estFavori, basculer, vider };
}
