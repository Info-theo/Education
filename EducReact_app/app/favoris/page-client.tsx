"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import { useFavoris } from "../../lib/favoris";
import type { ColorPalette, Resource, StyleCatalog } from "../../types/resources";
import { ResourceCard } from "../page-client";

const paletteNeutre: Required<ColorPalette> = {
  base: "#f1f5f9",
  selected: "#4b6bff",
  border: "#cbd5e1",
  text: "#334155",
  card: "#ffffff",
  accent: "#4b6bff",
};

export default function FavorisClient({
  resources,
  levelOrder = [],
  styleData = {},
}: {
  resources: Resource[];
  levelOrder?: string[];
  styleData?: StyleCatalog;
}) {
  const { urls, vider } = useFavoris();
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);

  /** Un favori par adresse, du plus récent au plus ancien, avec toutes les classes où il est rangé. */
  const favoris = useMemo(() => {
    const rang = (n: string) => {
      const i = levelOrder.indexOf(n);
      return i < 0 ? 999 : i;
    };
    return urls
      .map((url) => {
        const entrees = resources.filter((r) => r.url === url);
        if (!entrees.length) return null;
        const niveaux = [...new Set(entrees.map((r) => r.niveau))].sort((a, b) => rang(a) - rang(b));
        const matieres = [...new Set(entrees.map((r) => r.matiere))];
        const classes = niveaux.length > 4 ? `${niveaux[0]} → ${niveaux[niveaux.length - 1]}` : niveaux.join(", ");
        return { resource: entrees[0], contexte: `${classes} · ${matieres.join(", ")}` };
      })
      .filter((f): f is { resource: Resource; contexte: string } => f !== null);
  }, [urls, resources, levelOrder]);

  const palette = (matiere: string) => ({ ...paletteNeutre, ...styleData.matieres?.[matiere] });

  return (
    <main className="page-shell">
      <SiteHeader />

      <header className="simple-head">
        <p className="eyebrow">Ma liste</p>
        <h1>Mes favoris</h1>
        <p>
          Les cours que tu as mis de côté avec le cœur <Heart size="1em" aria-hidden="true" className="inline-heart" />.
          Ils sont gardés dans ce navigateur, sans compte : ils n&apos;apparaîtront pas sur un autre appareil.
        </p>
      </header>

      {!pret ? null : favoris.length === 0 ? (
        <div className="empty card-surface">
          <div className="empty-icon">
            <Heart aria-hidden="true" />
          </div>
          <h3>Pas encore de favori</h3>
          <p>Sur chaque cours, clique sur « Favori » pour le retrouver ici.</p>
          <p style={{ marginTop: 14 }}>
            <Link className="resume-btn" href="/">
              Choisir ma classe →
            </Link>
          </p>
        </div>
      ) : (
        <>
          <div className="favoris-toolbar">
            <h2 className="section-title-sm">
              {favoris.length} favori{favoris.length > 1 ? "s" : ""}
            </h2>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                if (window.confirm("Retirer tous les cours de tes favoris ?")) vider();
              }}
            >
              Tout retirer
            </button>
          </div>
          <div className="results-grid">
            {favoris.map((f, i) => (
              <ResourceCard
                key={f.resource.url}
                resource={f.resource}
                palette={palette(f.resource.matiere)}
                delay={Math.min(i, 12) * 30}
                contexte={f.contexte}
              />
            ))}
          </div>
        </>
      )}

      <SiteFooter />
    </main>
  );
}
