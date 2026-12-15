import Link from "next/link";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

export const metadata = { title: "Page introuvable · Ressources pédagogiques" };

export default function NotFound() {
  return (
    <main className="page-shell simple-shell">
      <SiteHeader />
      <header className="simple-head">
        <p className="eyebrow">Erreur 404</p>
        <h1>Cette page n&apos;existe pas</h1>
        <p>Le lien est peut-être ancien ou mal recopié. Tu peux repartir de l&apos;accueil ou lancer une recherche.</p>
      </header>
      <p>
        <Link href="/" className="btn btn-primary">
          Retour à l&apos;accueil
        </Link>
      </p>
      <SiteFooter />
    </main>
  );
}
