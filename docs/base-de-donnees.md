# Base de données (Supabase / PostgreSQL)

Schéma : [`supabase/migrations/20261211000000_schema_initial.sql`](../supabase/migrations/20261211000000_schema_initial.sql).

## Diagramme

```mermaid
erDiagram
    cycles ||--o{ niveaux : regroupe
    niveaux ||--o{ classements : ""
    matieres ||--o{ classements : ""
    ressources ||--|{ classements : "apparaît en"
    etablissements |o--o{ sources : "rattache"
    sources |o--o{ ressources : publie
    ressources ||--o{ notes : ""
    ressources ||--o{ favoris : ""
    ressources |o--o{ suggestions : "issue de"
    profils ||--o{ notes : donne
    profils ||--o{ favoris : garde
    profils |o--o{ suggestions : propose
    niveaux |o--o{ suggestions : ""
    matieres |o--o{ suggestions : ""

    cycles {
        smallint id PK
        text slug UK
        text nom
        text icone
        text aide
        smallint ordre
    }
    niveaux {
        smallint id PK
        text slug UK
        text nom UK
        smallint cycle_id FK
        smallint ordre
        text icone
        jsonb couleurs
    }
    matieres {
        smallint id PK
        text slug UK
        text nom UK
        text icone
        jsonb couleurs
    }
    etablissements {
        smallint id PK
        text nom UK
        text type
        text ville
        text url
    }
    sources {
        smallint id PK
        text nom UK
        text url
        smallint etablissement_id FK
    }
    ressources {
        bigint id PK
        text url UK
        text titre
        text type "link | video | iframe"
        text nature "cours | exercices | ressource"
        smallint source_id FK
        text chapitre
        jsonb parties
        text statut "actif | archive"
        text titre_page
        text lien_etat
        text langue "fr par défaut"
    }
    classements {
        bigint ressource_id PK,FK
        smallint niveau_id PK,FK
        smallint matiere_id PK,FK
        text titre "si différent par classe"
    }
    profils {
        uuid id PK "= auth.users"
        text pseudo
        text role "eleve | contributeur | admin"
    }
    notes {
        bigint ressource_id PK,FK
        uuid user_id PK,FK
        smallint note "1 à 5"
        text commentaire
        timestamptz maj_le
    }
    favoris {
        uuid user_id PK,FK
        bigint ressource_id PK,FK
    }
    suggestions {
        bigint id PK
        uuid visiteur "navigateur, anti-abus"
        text url
        text titre
        text commentaire
        smallint niveau_id FK
        smallint matiere_id FK
        text statut "en_attente | acceptee | refusee"
        bigint ressource_id FK
    }
```

## Choix de conception

| Choix | Pourquoi |
|---|---|
| **Une ressource = une URL** ; les classes et matières sont dans `classements` | Aujourd'hui 605 entrées pour 387 URL : 69 liens sont recopiés jusqu'à 13 fois. Une correction (titre, lien cassé, note) se fait une seule fois. |
| **Référentiels en `smallint`** (cycles, niveaux, matières, établissements, sources) | Tables minuscules, jointures et index très compacts. Les cycles, ordres, couleurs et icônes, aujourd'hui codés en dur à 5 endroits et dans `generic_data.json`, deviennent des données. |
| **Établissement porté par la source** | Plus de motifs à maintenir : « Géoconfluences (ENS de Lyon) » pointe vers « ENS de Lyon ». |
| **Vue `catalogue`** | Tout ce qu'affiche le site en une requête, sans logique côté client. |
| **Notes et suggestions privées** | Lisibles seulement par l'admin (RLS). Les visiteurs écrivent par deux fonctions, `suggerer()` (sans compte) et `noter()` (compte requis), qui valident les données. Les moyennes sont calculées dans la page `/admin`. |
| **`parties` en `jsonb`** | Rare et toujours lu avec la ressource : pas de table ni de jointure en plus. |
| **Index ciblés** | `(niveau_id, matiere_id)` pour le filtre principal, index partiels sur les ressources actives et les suggestions en attente. |
| **RLS** | Lecture publique du catalogue ; écriture réservée aux admins ; chacun gère ses notes et favoris ; suggestions et notes de tous visibles par l'admin seulement. |

## Coût et rapidité

- Le site Next.js sur Vercel lit la vue `catalogue` **au build puis en cache (ISR, par ex. toutes les heures)** :
  la base n'est interrogée qu'à la revalidation, pas à chaque visite. Le catalogue entier (~400 ressources,
  ~700 lignes de vue) fait quelques centaines de Ko : une requête suffit, et les filtres restent instantanés
  dans le navigateur comme aujourd'hui.
- Les écritures (notes, favoris, suggestions) sont de petites insertions unitaires.
- Volume : quelques Mo, très loin des 500 Mo de l'offre gratuite.
- Penser à garder le projet actif (pause après 7 jours sans requête) : la GitHub Action hebdomadaire de
  vérification des liens l'interrogera.

## Importer les données de `Resources/`

```bash
node tools/export-supabase.mjs        # génère supabase/seed.sql (non versionné)
```

Puis, au choix :

- **Tableau de bord Supabase** → *SQL Editor* : coller d'abord la migration (une seule fois), puis `supabase/seed.sql`.
- **CLI Supabase** : `supabase db push` applique la migration ; `psql "<URL de connexion>" -f supabase/seed.sql`
  importe les données (l'URL est dans *Project Settings → Database*, à garder secrète).

Le script n'a besoin d'aucune clé ni d'aucun accès réseau : il produit un fichier SQL. Il est **rejouable** :
il met à jour par clé naturelle (`slug`, `nom`, `url`), remplace les classements des ressources importées et
ne touche ni aux notes, ni aux favoris, ni aux suggestions, ni à l'état des liens.

Ce qu'il fait des JSON :

- les entrées qui partagent une URL deviennent **une** ressource (titre le plus fréquent) et autant de
  classements ; un titre propre à une classe (« Cours de maths 4e ») est gardé dans `classements.titre` ;
- la source la plus précise est retenue (« Planet-Terre (ENS de Lyon) » plutôt que « ENS de Lyon ») et rattachée
  au premier établissement dont un motif correspond (`etablissements.json`) ;
- les ressources archivées sont importées avec `statut = 'archive'`, sauf si leur lien est actif ailleurs ou
  n'est pas une URL web.

Tant que le site lit encore les JSON, ceux-ci restent la référence : modifier `Resources/`, puis relancer l'import.

## Lecture par le site React

`EducReact_app/lib/data.ts` lit Supabase quand `NEXT_PUBLIC_SUPABASE_URL` et
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sont définies (fichier `EducReact_app/.env.local`, jamais commité ;
variables d'environnement du projet sur Vercel). Sinon, ou avec `DATA_SOURCE=json`, il lit `Resources/` comme avant.

- Une seule lecture par build, partagée par les quatre pages : la vue `catalogue` et les référentiels
  (niveaux, matières avec couleurs et icônes, établissements), par pages de 1 000 lignes.
- Les lectures sont mises en cache une heure (`revalidate`) : utile dès que le site tourne sur Vercel sans
  export statique ; avec l'export statique (GitHub Pages), les données sont figées au build.
- Le build affiche « Catalogue lu depuis Supabase : … » quand la base est utilisée.

## Notes, suggestions et compte administrateur

Migrations à exécuter dans l'ordre (SQL Editor), puis relancer l'import (`supabase/seed.sql`) :

1. `20261213000000_langue.sql` : colonne `langue` (filtre « Langue »).
2. `20261213010000_notes_suggestions_privees.sql` : notes et suggestions lisibles par l'admin seulement,
   fonctions `suggerer()` et `noter()`, moyennes retirées de la vue publique.

Créer le compte administrateur :

1. **Authentication → Users → Add user → Create new user** : e-mail et mot de passe, « Auto Confirm User » coché.
2. Dans le SQL Editor, lui donner le rôle admin (remplacer l'adresse) :
   ```sql
   update profils set role = 'admin'
   where id = (select id from auth.users where email = 'mon.adresse@exemple.fr');
   ```
3. Conseillé : **Authentication → Sign In / Providers**, désactiver « Allow new users to sign up » tant que la
   connexion des élèves n'est pas ouverte.

La page `/admin` du site permet alors de se connecter et de lire suggestions et notes.
