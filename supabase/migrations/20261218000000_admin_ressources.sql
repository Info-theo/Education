-- Gestion du catalogue depuis la page /admin/ du site : la base devient la source,
-- catalogue.json en est l'export (workflow « Synchronisation du catalogue »).
--
-- enregistrer_ressource() ajoute ou modifie une ressource, sa source et ses classements
-- en une seule transaction. Réservée aux administrateurs (profils.role = 'admin').
-- Les suppressions et archivages passent par les règles RLS déjà en place (politique « admin »).
--
-- À exécuter une fois dans l'éditeur SQL de Supabase.

create or replace function enregistrer_ressource(
  p_ancienne_url text,          -- null pour un ajout ; l'adresse actuelle pour une modification
  p_url          text,
  p_titre        text,
  p_type         text,
  p_nature       text,
  p_source       text,          -- nom de la source ; créée si elle n'existe pas
  p_langue       text,
  p_chapitre     text,
  p_statut       text,
  p_motif        text,
  p_classements  jsonb,         -- [{ "niveau": "6ème", "matiere": "Mathématiques", "titre": null }]
  p_suggestion   bigint default null   -- suggestion à marquer « acceptée »
) returns bigint language plpgsql security definer
set search_path = public as $$
declare
  u   text := trim(p_url);
  rid bigint;
  sid smallint;
  nb  integer;
begin
  if not est_admin() then raise exception 'Réservé aux administrateurs'; end if;
  if u is null or u !~* '^https?://[^\s/]+\.[^\s]+$' then raise exception 'Adresse invalide'; end if;
  if coalesce(trim(p_titre), '') = '' then raise exception 'Le titre est obligatoire'; end if;
  if jsonb_typeof(p_classements) <> 'array' or jsonb_array_length(p_classements) = 0 then
    raise exception 'Choisis au moins une classe et une matière';
  end if;

  if coalesce(trim(p_source), '') <> '' then
    insert into sources (nom, url)
    values (trim(p_source), substring(u from '^(https?://[^/]+/)'))
    on conflict (nom) do nothing;
    select id into sid from sources where nom = trim(p_source);
  end if;

  if p_ancienne_url is null then
    if exists (select 1 from ressources where url = u) then
      raise exception 'Cette adresse est déjà dans le catalogue';
    end if;
    insert into ressources (url, titre, type, nature, source_id, chapitre, langue, statut, motif_archive)
    values (u, trim(p_titre), coalesce(p_type, 'link'), coalesce(p_nature, 'ressource'), sid,
            nullif(trim(p_chapitre), ''), coalesce(nullif(p_langue, ''), 'fr'), coalesce(p_statut, 'actif'),
            nullif(trim(p_motif), ''))
    returning id into rid;
  else
    if u <> p_ancienne_url and exists (select 1 from ressources where url = u) then
      raise exception 'Cette adresse est déjà dans le catalogue';
    end if;
    update ressources
       set url = u, titre = trim(p_titre), type = coalesce(p_type, 'link'), nature = coalesce(p_nature, 'ressource'),
           source_id = sid, chapitre = nullif(trim(p_chapitre), ''), langue = coalesce(nullif(p_langue, ''), 'fr'),
           statut = coalesce(p_statut, 'actif'), motif_archive = nullif(trim(p_motif), '')
     where url = p_ancienne_url
    returning id into rid;
    if rid is null then raise exception 'Ressource introuvable'; end if;
  end if;

  delete from classements where ressource_id = rid;
  insert into classements (ressource_id, niveau_id, matiere_id, titre)
  select rid, n.id, m.id, nullif(trim(c.titre), '')
    from jsonb_to_recordset(p_classements) as c (niveau text, matiere text, titre text)
    join niveaux n on n.nom = c.niveau
    join matieres m on m.nom = c.matiere
  on conflict do nothing;
  get diagnostics nb = row_count;
  if nb = 0 then raise exception 'Classe ou matière inconnue'; end if;

  if p_suggestion is not null then
    update suggestions set statut = 'acceptee', ressource_id = rid where id = p_suggestion;
  end if;

  return rid;
end $$;

revoke all on function enregistrer_ressource(text, text, text, text, text, text, text, text, text, text, jsonb, bigint) from public;
grant execute on function enregistrer_ressource(text, text, text, text, text, text, text, text, text, text, jsonb, bigint) to authenticated;
