# Consignes pour les agents (Claude Code, Codex…)

Ce dépôt est un catalogue de ressources pédagogiques gratuites. Le fonctionnement général est décrit
dans [README.md](README.md) ; ce fichier rassemble les règles à suivre quand on travaille dessus.

## Le catalogue

- La base Supabase est la référence, `catalogue.json` en est l'export (chaque nuit) et l'import
  (à chaque push qui le modifie). On édite `catalogue.json` avec `tools/catalog.mjs`
  (`lireCatalogue()` / `ecrireCatalogue()`), jamais à la main pour un gros changement.
- Après toute modification de `catalogue.json` :
  `node tools/build-catalog.mjs` (valide et régénère `Flutter_app/assets/catalog.json` et `RESSOURCES.md`),
  puis `node tools/missing-courses.mjs` si des classements ont changé.
- Avant de pousser, vérifier qu'aucune ressource n'a disparu ni changé sans le vouloir (comparer à
  `git show HEAD:catalogue.json`). Un export nocturne a déjà effacé des ajouts non importés.
- Commit et push seulement quand l'utilisateur le demande, directement sur `main`.

## À chaque ajout de ressources

Une ressource n'est retenue que si elle est gratuite, sans inscription, d'un niveau scolaire précis
et avec du contenu réel (pas une page de vente ni un site généré automatiquement). Vérifier le
site avant de l'ajouter.

Une fois les ressources ajoutées (dans `catalogue.json`, ou après l'export de celles ajoutées depuis
`/admin/`), faire **systématiquement** les deux étapes suivantes, en passant le commit d'avant l'ajout :

1. **Les chapitres.**
   ```
   node tools/extraire-chapitres.mjs --depuis <commit>
   ```
   Le script propose la liste des chapitres de chaque nouvelle ressource (pages d'un même site, PDF,
   vidéos d'une playlist YouTube) dans `chapitres-proposes.md` / `.json` (fichiers locaux).
   Relire chaque proposition : écarter les menus, les liens de navigation entre classes et les listes
   partielles (`"exclue": true` dans le JSON), nettoyer les intitulés (chemins de dossiers, majuscules,
   noms de fichiers), puis `node tools/extraire-chapitres.mjs --appliquer`.
   Une proposition « incertaine » n'est pas appliquée d'office : la corriger à la main si elle est
   récupérable (ancres `#1`, `#2`… d'une page unique, par exemple).
2. **Les ressources citées.**
   ```
   node tools/decouvrir-sources.mjs --depuis <commit>
   ```
   Le script relève les sites cités par les nouvelles ressources (liens, sitographies) qui ne sont pas
   encore au catalogue et les classe dans `decouverte-sources.md` (local). Vérifier les pistes
   prometteuses avec les critères ci-dessus et proposer à l'utilisateur celles qui méritent d'être
   ajoutées ; chaque nouvel ajout repasse par ces deux étapes.

Dire à l'utilisateur, à la fin, combien de ressources ont reçu des chapitres et quelles pistes de
nouvelles ressources ont été trouvées, retenues ou écartées (et pourquoi).

## Fichiers locaux

`todo.md`, `chapitres-proposes.*`, `decouverte-*.md/json`, `forge-a-verifier.md` restent en local
(listés dans `.git/info/exclude`) : ne pas les commiter.

## Secrets

Ne jamais écrire ni afficher la clé de Supabase (`EducReact_app/.env.local`, variables de Vercel et
secrets GitHub). La clé `service_role` n'a rien à faire dans le code.
