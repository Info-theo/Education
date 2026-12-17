"use client";

import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useFavoris } from "../lib/favoris";

/** Bouton cœur d'une carte : ajoute ou retire la ressource de « Mes favoris ». */
export default function FavoriButton({ url, titre }: { url: string; titre: string }) {
  const { estFavori, basculer } = useFavoris();
  // Rendu identique côté serveur et au premier affichage : l'état réel n'est connu qu'une fois la page chargée.
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);
  const actif = pret && estFavori(url);

  return (
    <button
      type="button"
      className={`favori-btn${actif ? " actif" : ""}`}
      aria-pressed={actif}
      aria-label={actif ? `Retirer « ${titre} » de mes favoris` : `Ajouter « ${titre} » à mes favoris`}
      title={actif ? "Retirer de mes favoris" : "Ajouter à mes favoris"}
      onClick={() => basculer(url)}
    >
      <Heart size={20} aria-hidden="true" />
      <span className="favori-label">{actif ? "Dans mes favoris" : "Favori"}</span>
    </button>
  );
}
