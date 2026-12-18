"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Menu, X } from "lucide-react";
import { useFavoris } from "../lib/favoris";
import { suggestHref } from "../lib/feedback";
import Logo from "./Logo";

const LIENS = [
  { href: "/", label: "Accueil" },
  { href: "/etablissements/", label: "Établissements" },
  { href: "/avance/", label: "Recherche avancée" },
  { href: "/tableau/", label: "Tableau" },
  { href: "/autres-ressources/", label: "Autres ressources" },
  { href: "/remerciements/", label: "Remerciements" },
];

/**
 * En-tête commun à toutes les pages : logo (retour à l'accueil), navigation et bouton de suggestion.
 * Sous 1220 px, la navigation se replie dans un menu (icône « hamburger »).
 */
export default function SiteHeader({
  niveau,
  matiere,
  onBrandClick,
}: {
  /** Classe et matière en cours : pré-remplissent le formulaire de suggestion. */
  niveau?: string | null;
  matiere?: string | null;
  onBrandClick?: () => void;
}) {
  const pathname = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const { urls: favoris } = useFavoris();
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);

  // Referme le menu après une navigation.
  useEffect(() => setOuvert(false), [pathname]);

  const chemin = pathname?.replace(/\/?$/, "/") ?? "/";
  /** Sections à part ; tout le reste (accueil, pages de classe et de matière) relève de « Accueil ». */
  const AUTRES = [...LIENS.map((l) => l.href).filter((h) => h !== "/"), "/suggerer/", "/admin/", "/favoris/"];
  const actif = (href: string) =>
    href === "/" ? !AUTRES.some((h) => chemin.startsWith(h)) : chemin.startsWith(href);

  return (
    <header className="topbar">
      <Link href="/" className="brand" onClick={onBrandClick} aria-label="Ressources pédagogiques : accueil">
        <span className="brand-mark" aria-hidden="true">
          <Logo />
        </span>
        <span className="brand-name">Ressources pédagogiques</span>
      </Link>

      <button
        type="button"
        className="menu-toggle"
        aria-expanded={ouvert}
        aria-controls="navigation-principale"
        onClick={() => setOuvert((o) => !o)}
      >
        {ouvert ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        <span className="sr-only">{ouvert ? "Fermer le menu" : "Ouvrir le menu"}</span>
      </button>

      <nav id="navigation-principale" className={`topnav ${ouvert ? "open" : ""}`} aria-label="Navigation principale">
        {LIENS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={actif(l.href) ? "page" : undefined}
            onClick={l.href === "/" ? onBrandClick : undefined}
          >
            {l.label}
          </Link>
        ))}
        <Link href="/favoris/" className="favoris-link" aria-current={actif("/favoris/") ? "page" : undefined}>
          <Heart size={16} aria-hidden="true" />
          Mes favoris
          {pret && favoris.length ? (
            <span className="favoris-count" aria-label={`${favoris.length} favori${favoris.length > 1 ? "s" : ""}`}>
              {favoris.length}
            </span>
          ) : null}
        </Link>
        <Link href={suggestHref(niveau, matiere)} className="topnav-cta" aria-current={actif("/suggerer/") ? "page" : undefined}>
          Suggérer une ressource
        </Link>
      </nav>
    </header>
  );
}
