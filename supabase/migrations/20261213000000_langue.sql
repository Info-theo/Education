-- Langue du contenu des ressources (filtre « Langue » du site).
-- Code ISO 639-1 : « fr » par défaut ; « en » pour les cours du MIT, de Stanford…

alter table ressources
  add column langue text not null default 'fr' check (langue ~ '^[a-z]{2}$');

-- La vue expose la nouvelle colonne (ajoutée en fin de liste : « create or replace » l'exige).
create or replace view catalogue with (security_invoker = true) as
select
  r.id, r.url, coalesce(c.titre, r.titre) as titre, r.type, r.nature, r.chapitre, r.parties,
  r.nb_notes, r.note_moyenne,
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
