# Ressources pédagogiques

Catalogue de cours et de vidéos du CP à la fac, classés par niveau et par matière.

## Organisation du dépôt

```
catalogue.json    export de la base : toutes les ressources, partagées par les deux applications
supabase/         schéma de la base (migrations SQL)
tools/            lecture, validation et génération du catalogue (Node.js, sans dépendance)
EducReact_app/    application web Next.js (version guidée + recherche avancée)
Flutter_app/      application Flutter (mobile, web, Windows) — version guidée
```

### Le catalogue

La **base Supabase** est la référence : on ajoute, modifie ou archive une ressource depuis la page `/admin/`
du site (onglet **Ressources**), et une suggestion retenue s'ajoute en un clic (**Ajouter au catalogue**).

[`catalogue.json`](catalogue.json) en est l'export, versionné pour garder l'historique des ajouts dans git.
Il est mis à jour chaque nuit par le workflow `catalogue.yml` (« Synchronisation du catalogue »), qui commite
les changements avec un message qui les résume (« Catalogue : 2 ajouts, 1 archivage ») puis republie GitHub Pages.
On peut aussi le modifier à la main et le pousser : le même workflow réimporte alors le fichier dans la base
(après avoir vérifié que la base n'a pas changé entre-temps). Voir [docs/base-de-donnees.md](docs/base-de-donnees.md).

Une ressource : `url`, `titre`, `nature`, `source`, `classements` (`niveau`, `matiere` et, si besoin,
un `titre` propre à la classe), et au besoin :

- `type` : `video` ou `iframe` (`link` par défaut) ;
- `nature` : `cours` (cours complet, propre au niveau et qui suit le programme), `exercices` (entraînement, quiz)
  ou `ressource` (outil, site de référence ou général). Les applications proposent un filtre
  Cours complets / Exercices / Ressources / Vidéos (« Vidéos » vient du `type`) ;
- `langue` : code à deux lettres (`en`, `es`…) pour un contenu qui n'est pas en français ;
- `chapitre`, `parties` (sous-liens `{ titre, url }` d'un cours en plusieurs parties) ;
- `titrePage` : titre attendu de la page, pour détecter un contenu remplacé (voir « Vérifier les liens ») ;
- `statut: "archive"` et `motif` : ressource masquée des applications mais conservée.

Le fichier contient aussi les cycles, niveaux (ordre, couleurs, icônes), matières, établissements et sources.

[`RESSOURCES.md`](RESSOURCES.md) : tableau de toutes les ressources (une ligne par matière, une colonne par niveau),
avec la nature de chacune (cours complet, exercices, ressource, vidéo). Il est **généré** par
`node tools/build-catalog.mjs` (ou `node tools/build-table.mjs`) : on ne le modifie pas à la main.
La même vue, **filtrable** par catégorie et par cycle, est la page `/tableau/` du site.

### Valider et générer le catalogue

La logique de lecture est écrite une seule fois, dans `tools/catalog.mjs`, et partagée par les deux apps.

```bash
node tools/build-catalog.mjs --check             # valide catalogue.json sans rien écrire
node tools/build-catalog.mjs                     # valide puis génère Flutter_app/assets/catalog.json et RESSOURCES.md
node tools/build-catalog.mjs --check --archives  # liste les ressources archivées
```

- **Erreurs** (titre ou URL manquants, classe ou matière inconnue…) : la génération est refusée
  (`--force` génère quand même, sans les ressources invalides).
- **Avertissements** (liens d'exemple, `http://`, matière sans couleur ou sans icône…) : signalés seulement.

### Lister les cours manquants

```bash
node tools/missing-courses.mjs   # régénère cours-manquants.txt
```

Niveau par niveau, les matières du programme sans **vrai cours** (nature `cours`, page ou document, hors vidéo) :
celles qui n'ont que des exercices ou des vidéos, et celles qui n'ont rien. Le programme attendu est dans le script.

### Vérifier les liens

```bash
node tools/check-links.mjs                    # liens des ressources publiées
node tools/check-links.mjs --archives         # + archivées : un lien cassé remarche-t-il ?
node tools/check-links.mjs --report liens.md  # rapport Markdown en plus
node tools/check-links.mjs --save-titles      # enregistre le titre actuel des pages dans « titrePage »
node tools/check-links.mjs --update-titles    # idem, et remplace les titres qui ont changé
```

Résultat : **cassés** (404, domaine introuvable, délai dépassé…), **à vérifier** (401/403/429 : souvent un site
qui bloque les robots), **redirigés** vers un autre domaine, et **titre changé** : la page répond mais son titre
ne correspond plus à `titrePage` (page remplacée, cours déplacé…). Le titre lu est la balise `<title>` (ou `og:title`) ;
pour YouTube, le titre officiel de la vidéo ou de la playlist, ce qui détecte aussi les vidéos supprimées ou privées.

Pour surveiller le contenu : lance une fois `--save-titles` (qui met à jour `catalogue.json`), relis le diff,
commite. Quand un titre change, ouvre la page : si elle convient toujours, `--update-titles` ; sinon, remplace
ou archive la ressource (page `/admin/`). Le workflow `check-links.yml` lance la vérification
chaque lundi, à la demande, et sur chaque pull request qui modifie `catalogue.json` ; le rapport s'affiche
dans le résumé de l'exécution (onglet **Actions**).

### EducReact_app

```bash
cd EducReact_app
npm install
npm run dev
```

- `/` : parcours guidé (classe → matière → ressources).
- `/avance` : recherche avancée (plusieurs niveaux et matières à la fois).
- `/admin` : gestion du catalogue, suggestions et notes (réservé à l'administrateur).

Les données viennent de Supabase quand `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sont
définies (Vercel, `.env.local`), sinon de `../catalogue.json` (GitHub Pages, ou `DATA_SOURCE=json`).

### Flutter_app

```bash
node tools/build-catalog.mjs   # depuis la racine, après chaque mise à jour de catalogue.json
cd Flutter_app
flutter run
```

Le catalogue est embarqué dans l'application (`assets/catalog.json`) : après une modification,
régénère-le puis appuie sur `R` dans `flutter run`, ou rebuild l'application.

## Publication sur GitHub Pages

Le workflow `.github/workflows/pages.yml` construit les deux applications et publie le site
à chaque push sur `main` (ou à la demande depuis l'onglet **Actions**) :

| Adresse | Contenu |
|---|---|
| `https://<compte>.github.io/<dépôt>/` | version React guidée |
| `…/avance/` | version React, recherche avancée |
| `…/tableau/` | tableau filtrable des ressources (matière × niveau) |
| `…/remerciements/` | sites et auteurs référencés, par matière (générée depuis le catalogue) |
| `…/flutter/` | version Flutter (web) |
| `…/catalog.json` | catalogue complet des ressources |

À faire une seule fois : **Settings → Pages → Build and deployment → Source : GitHub Actions**.
Le déploiement échoue si `catalogue.json` contient des erreurs (`node tools/build-catalog.mjs --check`).

## Notes et suggestions des utilisateurs

Site React (avec Supabase) : tout est enregistré dans la base et **visible uniquement par l'administrateur**,
sur la page `/admin` (non liée depuis le site, connexion par e-mail et mot de passe).

- **Suggestions** : bouton **Suggérer une ressource** → page `/suggerer`, sans compte. La fonction SQL
  `suggerer()` valide l'adresse et limite les envois (10 par heure et par navigateur, 200 par heure en tout).
  Dans `/admin`, une suggestion peut être ajoutée au catalogue (formulaire pré-rempli), refusée ou supprimée.
- **Notes** : réservées aux personnes connectées (une note par compte et par ressource, modifiable). Les étoiles
  ne s'affichent qu'une fois connecté ; elles seront visibles par tous les élèves quand la connexion sera ouverte
  sur le site. Les moyennes et le détail sont dans `/admin`.
- Mise en place : migrations `supabase/migrations/*.sql`, puis créer son compte et lui donner le rôle
  admin (voir `docs/base-de-donnees.md`).

L'app Flutter et la version GitHub Pages (sans Supabase) utilisent encore les formulaires d'issue GitHub
(`.github/ISSUE_TEMPLATE/`, publics), lisibles avec `node tools/feedback.mjs`.

