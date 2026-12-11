-- =====================================================================
-- Ressources pédagogiques : schéma initial (Supabase / PostgreSQL)
--
-- Principes :
--  * Une ressource = une URL, enregistrée une seule fois. Les classes et
--    matières où elle apparaît sont dans « classements » (aujourd'hui une
--    même URL est recopiée dans jusqu'à 13 dossiers de classe).
--  * Tables de référence petites (cycles, niveaux, matières, établissements,
--    sources) avec des identifiants smallint : jointures très rapides.
--  * La vue « catalogue » renvoie tout ce qu'affiche le site en UNE requête.
--    Le site Next.js la lit au build puis la met en cache (ISR) : la base
--    n'est interrogée qu'à chaque revalidation, pas à chaque visite.
--  * Les moyennes de notes sont tenues à jour par trigger dans « ressources »
--    (pas d'agrégat calculé à la lecture).
--  * Sécurité par lignes (RLS) : lecture publique du catalogue, écriture
--    réservée aux admins ; chacun gère ses propres notes, favoris et
--    suggestions (connexion anonyme Supabase possible pour les élèves).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Référentiels
-- ---------------------------------------------------------------------

create table cycles (
  id     smallint generated always as identity primary key,
  slug   text not null unique,              -- « college », « prepa-sci »…
  nom    text not null,                     -- « Collège »
  icone  text,
  aide   text,                              -- « De la 6ème à la 3ème »
  ordre  smallint not null
);

create table niveaux (
  id        smallint generated always as identity primary key,
  slug      text not null unique,           -- « 6eme », « bcpst-1 »
  nom       text not null unique,           -- « 6ème », « BCPST 1 »
  cycle_id  smallint not null references cycles (id),
  ordre     smallint not null,              -- ordre global d'affichage
  icone     text,
  couleurs  jsonb not null default '{}'     -- { base, selected, border, text, card }
);

create table matieres (
  id        smallint generated always as identity primary key,
  slug      text not null unique,
  nom       text not null unique,
  icone     text,
  couleurs  jsonb not null default '{}'
);

create table etablissements (
  id     smallint generated always as identity primary key,
  nom    text not null unique,              -- « ENS de Lyon »
  type   text not null check (type in (
           'Grandes écoles', 'Universités', 'Universités numériques',
           'Lycées et collèges', 'Académies', 'Autres')),
  ville  text,
  url    text
);

-- Qui publie : un site (Lumni), un auteur (Yvan Monka) ou une école.
-- Remplace le rapprochement par motifs de etablissements.json.
create table sources (
  id                smallint generated always as identity primary key,
  nom               text not null unique,   -- « Géoconfluences (ENS de Lyon) »
  url               text,                   -- page d'accueil (remerciements)
  etablissement_id  smallint references etablissements (id)
);

-- ---------------------------------------------------------------------
-- Ressources
-- ---------------------------------------------------------------------

create table ressources (
  id              bigint generated always as identity primary key,
  url             text not null unique,
  titre           text not null,
  type            text not null default 'link'      check (type in ('link', 'video', 'iframe')),
  nature          text not null default 'ressource' check (nature in ('cours', 'exercices', 'ressource')),
  source_id       smallint references sources (id),
  chapitre        text,
  -- Parties d'un cours : [{ "titre": "…", "url": "…" }]. Rarement utilisé,
  -- toujours lu avec la ressource : une colonne évite une table et une jointure.
  parties         jsonb not null default '[]',

  -- Cycle de vie
  statut          text not null default 'actif' check (statut in ('actif', 'archive')),
  motif_archive   text,

  -- Vérification des liens (tools/check-links)
  titre_page      text,                              -- titre attendu de la page
  lien_etat       text not null default 'inconnu'
                  check (lien_etat in ('inconnu', 'ok', 'casse', 'a_verifier', 'titre_change')),
  lien_verifie_le timestamptz,

  -- Notes : agrégats tenus à jour par trigger (lecture gratuite)
  nb_notes        integer not null default 0,
  note_moyenne    numeric(3, 2),

  cree_le         timestamptz not null default now(),
  maj_le          timestamptz not null default now()
);

create index ressources_actives_idx on ressources (id) where statut = 'actif';
create index ressources_source_idx  on ressources (source_id);

-- Où une ressource apparaît : une ligne par (classe, matière).
create table classements (
  ressource_id  bigint   not null references ressources (id) on delete cascade,
  niveau_id     smallint not null references niveaux (id),
  matiere_id    smallint not null references matieres (id),
  -- Titre propre à cette classe, si différent (« Cours de maths 4e » pour un
  -- même lien commun à la 5e, la 4e et la 3e). Sinon, titre de la ressource.
  titre         text,
  primary key (ressource_id, niveau_id, matiere_id)
);

-- Filtre principal du site : « toutes les ressources de 6ème en maths ».
create index classements_niveau_matiere_idx on classements (niveau_id, matiere_id);
create index classements_matiere_idx        on classements (matiere_id);

-- ---------------------------------------------------------------------
-- Utilisateurs (Supabase Auth) et contributions
-- ---------------------------------------------------------------------

create table profils (
  id      uuid primary key references auth.users (id) on delete cascade,
  pseudo  text,
  role    text not null default 'eleve' check (role in ('eleve', 'contributeur', 'admin')),
  cree_le timestamptz not null default now()
);

create table notes (
  ressource_id  bigint not null references ressources (id) on delete cascade,
  user_id       uuid   not null references auth.users (id) on delete cascade,
  note          smallint not null check (note between 1 and 5),
  commentaire   text,
  cree_le       timestamptz not null default now(),
  primary key (ressource_id, user_id)              -- une note par personne
);

create table favoris (
  user_id       uuid   not null references auth.users (id) on delete cascade,
  ressource_id  bigint not null references ressources (id) on delete cascade,
  cree_le       timestamptz not null default now(),
  primary key (user_id, ressource_id)
);

create table suggestions (
  id            bigint generated always as identity primary key,
  user_id       uuid references auth.users (id) on delete set null,
  url           text not null,
  titre         text,
  niveau_id     smallint references niveaux (id),
  matiere_id    smallint references matieres (id),
  commentaire   text,
  statut        text not null default 'en_attente'
                check (statut in ('en_attente', 'acceptee', 'refusee')),
  ressource_id  bigint references ressources (id) on delete set null,  -- si acceptée
  cree_le       timestamptz not null default now()
);

create index suggestions_en_attente_idx on suggestions (cree_le) where statut = 'en_attente';

-- ---------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------

create function maj_horodatage() returns trigger language plpgsql as $$
begin
  new.maj_le := now();
  return new;
end $$;

create trigger ressources_maj before update on ressources
  for each row execute function maj_horodatage();

-- Recalcule nb_notes / note_moyenne de la ressource concernée uniquement.
create function maj_moyenne_notes() returns trigger language plpgsql security definer
set search_path = public as $$
declare
  rid bigint := coalesce(new.ressource_id, old.ressource_id);
begin
  update ressources r
     set nb_notes = s.n, note_moyenne = s.moy
    from (select count(*) as n, round(avg(note), 2) as moy
            from notes where ressource_id = rid) s
   where r.id = rid;
  return null;
end $$;

create trigger notes_moyenne after insert or update or delete on notes
  for each row execute function maj_moyenne_notes();

-- Crée le profil à l'inscription (y compris connexion anonyme).
create function creer_profil() returns trigger language plpgsql security definer
set search_path = public as $$
begin
  insert into profils (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger auth_nouvel_utilisateur after insert on auth.users
  for each row execute function creer_profil();

-- ---------------------------------------------------------------------
-- Vue de lecture : tout le catalogue publié en une requête
-- (une ligne par ressource × classe × matière, déjà dénormalisée)
-- ---------------------------------------------------------------------

create view catalogue with (security_invoker = true) as
select
  r.id, r.url, coalesce(c.titre, r.titre) as titre, r.type, r.nature, r.chapitre, r.parties,
  r.nb_notes, r.note_moyenne,
  n.nom  as niveau,  n.ordre as niveau_ordre, cy.slug as cycle,
  m.nom  as matiere,
  s.nom  as source,
  e.nom  as etablissement, e.type as etablissement_type
from ressources r
join classements c     on c.ressource_id = r.id
join niveaux n         on n.id = c.niveau_id
join cycles cy         on cy.id = n.cycle_id
join matieres m        on m.id = c.matiere_id
left join sources s        on s.id = r.source_id
left join etablissements e on e.id = s.etablissement_id
where r.statut = 'actif'
  and r.lien_etat <> 'casse';

-- ---------------------------------------------------------------------
-- Sécurité (RLS)
-- ---------------------------------------------------------------------

create function est_admin() returns boolean language sql stable security definer
set search_path = public as $$
  select exists (select 1 from profils where id = auth.uid() and role = 'admin')
$$;

alter table cycles         enable row level security;
alter table niveaux        enable row level security;
alter table matieres       enable row level security;
alter table etablissements enable row level security;
alter table sources        enable row level security;
alter table ressources     enable row level security;
alter table classements    enable row level security;
alter table profils        enable row level security;
alter table notes          enable row level security;
alter table favoris        enable row level security;
alter table suggestions    enable row level security;

-- Catalogue : lecture publique, écriture admin.
create policy lecture on cycles         for select using (true);
create policy lecture on niveaux        for select using (true);
create policy lecture on matieres       for select using (true);
create policy lecture on etablissements for select using (true);
create policy lecture on sources        for select using (true);
create policy lecture on classements    for select using (true);
create policy lecture on ressources     for select using (statut = 'actif' or est_admin());

create policy admin on cycles         for all using (est_admin()) with check (est_admin());
create policy admin on niveaux        for all using (est_admin()) with check (est_admin());
create policy admin on matieres       for all using (est_admin()) with check (est_admin());
create policy admin on etablissements for all using (est_admin()) with check (est_admin());
create policy admin on sources        for all using (est_admin()) with check (est_admin());
create policy admin on ressources     for all using (est_admin()) with check (est_admin());
create policy admin on classements    for all using (est_admin()) with check (est_admin());

-- Profil : chacun lit le sien ; le rôle ne se change que par un admin.
create policy moi    on profils for select using (id = auth.uid() or est_admin());
create policy admin  on profils for update using (est_admin()) with check (est_admin());

-- Notes : lecture publique (moyennes déjà dans ressources), écriture de ses propres notes.
create policy lecture on notes for select using (true);
create policy mes_notes on notes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Favoris : privés.
create policy mes_favoris on favoris for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Suggestions : on propose et on suit les siennes ; les admins modèrent.
create policy proposer on suggestions for insert with check (user_id = auth.uid());
create policy mes_suggestions on suggestions for select using (user_id = auth.uid() or est_admin());
create policy moderer on suggestions for update using (est_admin()) with check (est_admin());
