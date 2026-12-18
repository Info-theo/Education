// Page « Autres ressources » : les plateformes qui ne rentrent pas dans le catalogue
// (pas de classement par niveau et par matière), mais où l'on trouve des cours libres.
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import { pageMeta } from "../../lib/site";

export const metadata = pageMeta({
  title: "Autres ressources",
  description:
    "La Forge des communs numériques éducatifs, les vidéos de profs sur apps.education.fr et d'autres sites de cours libres et gratuits.",
  path: "/autres-ressources/",
});

interface Lien {
  nom: string;
  url: string;
  texte: string;
}

interface Section {
  titre: string;
  intro: string;
  liens: Lien[];
}

const SECTIONS: Section[] = [
  {
    titre: "La Forge des communs numériques éducatifs",
    intro:
      "L'équivalent de GitHub géré par l'Éducation nationale. Des centaines de profs y publient leurs cours, leurs exercices et leurs applications, librement réutilisables. Les meilleurs sont déjà dans le catalogue ; il en reste beaucoup à découvrir.",
    liens: [
      {
        nom: "Explorer la Forge",
        url: "https://explorer-la-forge.forge.apps.education.fr/",
        texte: "Le moteur de recherche des projets publics de la Forge, par discipline et par niveau.",
      },
      {
        nom: "La Forge (forge.apps.education.fr)",
        url: "https://forge.apps.education.fr/",
        texte: "La plateforme elle-même : les projets, leur code source et leurs auteurs.",
      },
      {
        nom: "CodEx : le code par les exercices",
        url: "https://codex.forge.apps.education.fr/",
        texte: "Des centaines d'exercices de programmation Python et SQL corrigés, du débutant au niveau prépa.",
      },
      {
        nom: "MathsMentales",
        url: "https://mathsmentales.forge.apps.education.fr/",
        texte: "Calcul mental et automatismes en mathématiques, du primaire au lycée.",
      },
      {
        nom: "Passe-moi le programme !",
        url: "https://guerinludovic.forge.apps.education.fr/passe-moi-le-programme/",
        texte: "Les programmes officiels du primaire au lycée, classés par cycle et par discipline.",
      },
    ],
  },
  {
    titre: "Les vidéos des profs sur apps.education.fr",
    intro:
      "Les plateformes vidéo de l'Éducation nationale (PeerTube), sans publicité ni pistage. On y trouve des capsules de cours, des expériences filmées et des tutoriels. Attention : chaque prof y dépose ce qu'il veut, la qualité est inégale.",
    liens: [
      {
        nom: "Vidéos sciences et technologies",
        url: "https://tube-sciences-technologies.apps.education.fr/",
        texte: "Maths, physique-chimie, SVT, technologie : près de 30 000 vidéos.",
      },
      {
        nom: "Vidéos langues vivantes",
        url: "https://tube-langues-vivantes.apps.education.fr/",
        texte: "Anglais, espagnol, allemand et autres langues.",
      },
      {
        nom: "Vidéos cycle 3 (CM1, CM2, 6e)",
        url: "https://tube-cycle-3.apps.education.fr/",
        texte: "Capsules de cours et activités pour le CM1, le CM2 et la 6e.",
      },
      {
        nom: "Vidéos cycle 2 (CP, CE1, CE2)",
        url: "https://tube-cycle-2.apps.education.fr/",
        texte: "Ressources vidéo pour les premières années de l'école.",
      },
      {
        nom: "Chaîne « Ressources vidéo pour les activités cycle 4 »",
        url: "https://tube-sciences-technologies.apps.education.fr/c/ressourcescycle4/videos",
        texte: "La chaîne la plus regardée en technologie au collège.",
      },
      {
        nom: "Chaîne « Résolution de problèmes et modèle en barre »",
        url: "https://tube-cycle-3.apps.education.fr/c/capsule_groupe_maths38/videos",
        texte: "Des capsules de maths pour apprendre à résoudre des problèmes en cycle 3.",
      },
      {
        nom: "Pod Educ",
        url: "https://podeduc.apps.education.fr/",
        texte: "L'autre plateforme vidéo d'apps.education.fr, plutôt tournée vers les MOOC et la formation.",
      },
    ],
  },
  {
    titre: "Grands sites de cours gratuits",
    intro: "Des sites couvrant de nombreux niveaux, utiles en complément des cours référencés dans le catalogue.",
    liens: [
      {
        nom: "Lumni",
        url: "https://www.lumni.fr/",
        texte: "Le site éducatif de l'audiovisuel public : vidéos, jeux et dossiers de la maternelle au lycée.",
      },
      {
        nom: "Sésamath",
        url: "https://www.sesamath.net/",
        texte: "Manuels et exercices de mathématiques libres, écrits par une association de profs.",
      },
      {
        nom: "MathALÉA (Coopmaths)",
        url: "https://coopmaths.fr/alea/",
        texte: "Des milliers d'exercices de maths générés aléatoirement, avec corrections.",
      },
      {
        nom: "Khan Academy en français",
        url: "https://fr.khanacademy.org/",
        texte: "Vidéos et exercices en maths, sciences et informatique, du primaire au supérieur.",
      },
      {
        nom: "FUN MOOC",
        url: "https://www.fun-mooc.fr/fr/",
        texte: "Les cours en ligne gratuits des universités et grandes écoles françaises.",
      },
      {
        nom: "Éduscol",
        url: "https://eduscol.education.gouv.fr/",
        texte: "Le site officiel des programmes et des ressources d'accompagnement du ministère.",
      },
    ],
  },
  {
    titre: "Outils libres pour la classe",
    intro: "Pas des cours, mais des outils gratuits et respectueux des données que beaucoup de profs utilisent pour publier les leurs.",
    liens: [
      {
        nom: "apps.education.fr",
        url: "https://portail.apps.education.fr/",
        texte: "Le portail des services numériques de l'Éducation nationale (nuage, visio, vidéos, Forge…).",
      },
      {
        nom: "La Digitale",
        url: "https://ladigitale.dev/",
        texte: "Des outils libres pour la classe : murs collaboratifs (Digipad), questionnaires, documents partagés…",
      },
      {
        nom: "Capytale",
        url: "https://capytale2.ac-paris.fr/",
        texte: "Activités de programmation (Python, web, Scratch) partagées entre profs et élèves.",
      },
      {
        nom: "Créer un site de cours sur la Forge",
        url: "https://docs.forge.apps.education.fr/modeles/tutoriels/tutoriel-site-simple/",
        texte: "Le tutoriel officiel pour publier ses cours en ligne gratuitement, sans connaissances techniques.",
      },
    ],
  },
];

export default function AutresRessourcesPage() {
  return (
    <main className="page-shell thanks-shell">
      <SiteHeader />

      <article className="thanks-page">
        <h1>Autres ressources</h1>
        <p>
          Le catalogue classe les cours par niveau et par matière. Ces sites-là ne rentrent pas dans ces cases, mais ils
          valent le détour : plateformes de profs, vidéos et grands sites de cours gratuits.
        </p>

        {SECTIONS.map((s) => (
          <section key={s.titre} className="autres-section">
            <h2>{s.titre}</h2>
            <p>{s.intro}</p>
            <ul className="thanks-list">
              {s.liens.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noreferrer" className="thanks-name">
                    {l.nom}
                  </a>
                  <span className="thanks-meta">
                    {l.texte} · {new URL(l.url).hostname.replace(/^www\./, "")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="thanks-note">
          Tu connais un site qui manque ? Propose-le avec le bouton « Suggérer » en haut de la page.
        </p>
      </article>
      <SiteFooter />
    </main>
  );
}
