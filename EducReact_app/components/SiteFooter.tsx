import Link from "next/link";

/** Pied de page commun à toutes les pages. */
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Ressources pédagogiques recense des liens vers des contenus publiés gratuitement par leurs auteurs, qui en
        restent propriétaires. Les liens sont vérifiés automatiquement chaque semaine.
      </p>
      <nav aria-label="Liens du pied de page">
        <Link href="/etablissements/">Établissements</Link>
        <Link href="/avance/">Recherche avancée</Link>
        <Link href="/tableau/">Tableau des ressources</Link>
        <Link href="/favoris/">Mes favoris</Link>
        <Link href="/remerciements/">Remerciements</Link>
        <Link href="/suggerer/">Suggérer une ressource</Link>
      </nav>
    </footer>
  );
}
