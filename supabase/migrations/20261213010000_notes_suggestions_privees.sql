-- Notes et suggestions lisibles uniquement par l'administrateur (page /admin du site).
--
-- * Suggestions : envoyées sans compte, par la fonction suggerer() qui valide les
--   données. Personne d'autre que l'admin ne peut les lire.
-- * Notes : réservées aux personnes connectées (une note par compte et par ressource).
--   Chacun voit et modifie la sienne ; seul l'admin voit toutes les notes.
-- * Les moyennes ne sont plus publiques : nb_notes et note_moyenne disparaissent
--   de « ressources » et de la vue « catalogue ».
--
-- À exécuter après 20261213000000_langue.sql (la vue recréée contient « langue »).

-- ---------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------

drop view if exists catalogue;
drop trigger if exists notes_moyenne on notes;
drop function if exists maj_moyenne_notes();
alter table ressources drop column if exists nb_notes, drop column if exists note_moyenne;

alter table notes
  add column maj_le timestamptz not null default now(),
  add constraint notes_commentaire_longueur check (char_length(commentaire) <= 1000);

create trigger notes_maj before update on notes
  for each row execute function maj_horodatage();

-- Plus de lecture publique : chacun sa note, l'admin toutes.
drop policy if exists lecture   on notes;
drop policy if exists mes_notes on notes;
create policy mes_notes on notes for all
  using (user_id = auth.uid() or est_admin())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- Suggestions
-- ---------------------------------------------------------------------

alter table suggestions
  add column visiteur uuid,
  add constraint suggestions_url_longueur   check (char_length(url) <= 2000),
  add constraint suggestions_titre_longueur check (char_length(titre) <= 300),
  add constraint suggestions_commentaire_longueur check (char_length(commentaire) <= 2000);

drop policy if exists proposer        on suggestions;
drop policy if exists mes_suggestions on suggestions;
drop policy if exists moderer         on suggestions;
create policy admin on suggestions for all using (est_admin()) with check (est_admin());

-- ---------------------------------------------------------------------
-- Fonctions appelées par le site
-- ---------------------------------------------------------------------

-- Suggestion d'un nouveau site. La classe et la matière sont données par leur nom.
create function suggerer(
  p_url text, p_visiteur uuid,
  p_titre text default null, p_niveau text default null, p_matiere text default null,
  p_commentaire text default null
) returns void language plpgsql security definer
set search_path = public as $$
declare
  u text := trim(p_url);
begin
  if p_visiteur is null then raise exception 'Visiteur manquant'; end if;
  if u is null or u !~* '^https?://[^\s/]+\.[^\s]+$' or char_length(u) > 2000 then
    raise exception 'Adresse invalide : elle doit commencer par http:// ou https://';
  end if;

  -- Garde-fous : 10 suggestions par heure et par visiteur, 200 par heure en tout.
  if (select count(*) from suggestions where visiteur = p_visiteur and cree_le > now() - interval '1 hour') >= 10 then
    raise exception 'Trop de suggestions envoyées : réessaie dans une heure';
  end if;
  if (select count(*) from suggestions where cree_le > now() - interval '1 hour') >= 200 then
    raise exception 'Trop de suggestions en ce moment : réessaie plus tard';
  end if;

  insert into suggestions (url, titre, niveau_id, matiere_id, commentaire, visiteur)
  values (
    u,
    nullif(left(trim(p_titre), 300), ''),
    (select id from niveaux where nom = p_niveau),
    (select id from matieres where nom = p_matiere),
    nullif(left(trim(p_commentaire), 2000), ''),
    p_visiteur
  );
end $$;

-- Note (1 à 5) de la personne connectée pour une ressource, repérée par son URL.
-- Renvoyer une note la remplace. Réservée aux comptes (rôle authenticated).
create function noter(p_url text, p_note integer, p_commentaire text default null)
returns void language plpgsql security definer
set search_path = public as $$
declare
  rid bigint;
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Connecte-toi pour noter'; end if;
  if p_note is null or p_note not between 1 and 5 then raise exception 'La note doit être comprise entre 1 et 5'; end if;

  select id into rid from ressources where url = p_url and statut = 'actif';
  if rid is null then raise exception 'Ressource inconnue'; end if;

  insert into notes (ressource_id, user_id, note, commentaire)
  values (rid, uid, p_note, nullif(left(trim(p_commentaire), 1000), ''))
  on conflict (ressource_id, user_id) do update
    set note = excluded.note,
        commentaire = coalesce(excluded.commentaire, notes.commentaire);
end $$;

revoke all on function noter(text, integer, text) from public;
grant execute on function noter(text, integer, text) to authenticated;

revoke all on function suggerer(text, uuid, text, text, text, text) from public;
grant execute on function suggerer(text, uuid, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Vue du catalogue, sans les moyennes
-- ---------------------------------------------------------------------

create view catalogue with (security_invoker = true) as
select
  r.id, r.url, coalesce(c.titre, r.titre) as titre, r.type, r.nature, r.chapitre, r.parties,
  n.nom  as niveau,  n.ordre as niveau_ordre, cy.slug as cycle,
  m.nom  as matiere,
  s.nom  as source,
  e.nom  as etablissement, e.type as etablissement_type,
  r.langue
from ressources r
join classements c     on c.ressource_id = r.id
join niveaux n         on n.id = c.niveau_id
join cycles cy         on cy.id = n.cycle_id
join matieres m        on m.id = c.matiere_id
left join sources s        on s.id = r.source_id
left join etablissements e on e.id = s.etablissement_id
where r.statut = 'actif'
  and r.lien_etat <> 'casse';
