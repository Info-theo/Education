// Deux cibles de déploiement :
//  * Vercel (variable VERCEL définie par la plateforme) : rendu Next.js complet, pages
//    régénérées toutes les heures (ISR) à partir de Supabase, sans redéployer ;
//  * GitHub Pages : site 100 % statique exporté dans out/, données figées au build.
const onVercel = Boolean(process.env.VERCEL);

// Sous-chemin du site, ex. "/Education" pour https://<compte>.github.io/Education/.
// Vide en local et sur Vercel ; fourni par le workflow GitHub Pages (NEXT_BASE_PATH).
const basePath = process.env.NEXT_BASE_PATH ?? "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(onVercel ? {} : { output: "export" }),
  basePath,
  // /avance → /avance/index.html, servi correctement par GitHub Pages.
  trailingSlash: true,
  images: { unoptimized: true },
  experimental: {
    // Autorise l'import du module partagé ../tools/catalog.mjs (hors du dossier de l'app).
    externalDir: true,
  },
};

export default nextConfig;
