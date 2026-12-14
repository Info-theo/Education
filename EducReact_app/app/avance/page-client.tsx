"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { suggestHref } from "../../lib/feedback";
import StarRating from "../../components/StarRating";
import { KINDS, kindInfo, matchesKind, natureOf, type Kind } from "../../lib/kinds";
import { codeLangue, langueOf, languesPresentes, nomLangue } from "../../lib/langues";
import Link from "next/link";
import type { ColorPalette, Etablissement, Resource, StyleCatalog } from "../../types/resources";

const fallbackPalette: Required<ColorPalette> = {
  base: "#fff5f5",
  selected: "#dc2626",
  border: "#fecaca",
  text: "#991b1b",
  card: "#fff7f7",
  accent: "#ef4444",
};

export default function PageClient({
  resources,
  levelOrder = [],
  styleData = {},
  etablissements = [],
}: {
  resources: Resource[];
  levelOrder?: string[];
  styleData?: StyleCatalog;
  etablissements?: Etablissement[];
}) {
  const [selectedNiveaux, setSelectedNiveaux] = useState<string[]>([]);
  const [selectedMatieres, setSelectedMatieres] = useState<string[]>([]);
  const [selectedCourseFiles, setSelectedCourseFiles] = useState<string[]>([]);
  const [selectedKinds, setSelectedKinds] = useState<Kind[]>([]);
  const [selectedEtabs, setSelectedEtabs] = useState<string[]>([]);
  const [selectedLangues, setSelectedLangues] = useState<string[]>([]);
  const langues = useMemo(() => languesPresentes(resources), [resources]);

  /** Ressources de l'établissement choisi (toutes si aucun). */
  const ressourcesEtab = useMemo(
    () =>
      selectedEtabs.length === 0
        ? resources
        : resources.filter((r) => r.etablissements?.some((e) => selectedEtabs.includes(e))),
    [resources, selectedEtabs]
  );

  /** Établissements regroupés par type, avec leur nombre de ressources pour les classes choisies. */
  const etabGroups = useMemo(() => {
    const groups = new Map<string, { nom: string; count: number }[]>();
    for (const e of etablissements) {
      const count = resources.filter(
        (r) => r.etablissements?.includes(e.nom) && (selectedNiveaux.length === 0 || selectedNiveaux.includes(r.niveau))
      ).length;
      groups.set(e.type, [...(groups.get(e.type) ?? []), { nom: e.nom, count }]);
    }
    return [...groups.entries()];
  }, [etablissements, resources, selectedNiveaux]);

  const niveaux = useMemo(() => {
    const unique = [...new Set(resources.map((r) => r.niveau))];
    const preferredOrder = levelOrder.length > 0 ? levelOrder : (styleData.ordreNiveaux ?? []);

    if (preferredOrder.length > 0) {
      const ordered = preferredOrder.filter((item) => unique.includes(item));
      const rest = unique.filter((item) => !preferredOrder.includes(item)).sort((a, b) => a.localeCompare(b));
      return [...ordered, ...rest];
    }

    return unique.sort((a, b) => a.localeCompare(b));
  }, [resources, levelOrder, styleData]);

  const levelGroups = useMemo(
    () => [
      { label: "Primaire", values: niveaux.filter((item) => ["CP", "CE1", "CE2", "CM1", "CM2"].includes(item)) },
      { label: "Collège", values: niveaux.filter((item) => ["6ème", "5ème", "4ème", "3ème"].includes(item)) },
      { label: "Lycée", values: niveaux.filter((item) => ["Seconde", "Première", "Terminale"].includes(item)) },
      { label: "Prépa scientifique", values: niveaux.filter((item) => ["MPSI", "MP2I", "PCSI", "PTSI", "BCPST 1", "MP", "MPI", "PC", "PSI", "PT", "BCPST 2"].includes(item)) },
      { label: "Prépa éco et lettres", values: niveaux.filter((item) => ["ECG 1", "ECG 2", "Hypokhâgne", "Khâgne"].includes(item)) },
      { label: "Supérieur", values: niveaux.filter((item) => ["L1", "L2", "L3", "M1", "M2"].includes(item)) },
    ],
    [niveaux]
  );

  const matieres = useMemo(
    () =>
      [...new Set(
        ressourcesEtab
          .filter((r) => selectedNiveaux.length === 0 || selectedNiveaux.includes(r.niveau))
          .map((r) => r.matiere)
      )].sort(),
    [ressourcesEtab, selectedNiveaux]
  );

  const availableCourseFiles = useMemo(() => {
    const filtered = resources.filter(
      (r) =>
        (selectedNiveaux.length === 0 || selectedNiveaux.includes(r.niveau)) &&
        (selectedMatieres.length === 0 || selectedMatieres.includes(r.matiere)) &&
        typeof r.sourceFile === "string" &&
        /(^|\/)cours[^/]*\.json$/i.test(r.sourceFile)
    );

    return [...new Map(
      filtered.map((r) => [
        r.sourceFile as string,
        {
          file: r.sourceFile as string,
          label: r.courseLabel || r.sourceFile,
          matiere: r.matiere,
        },
      ])
    ).values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [resources, selectedNiveaux, selectedMatieres]);

  useEffect(() => {
    setSelectedMatieres((prev) => prev.filter((m) => matieres.includes(m)));
  }, [matieres]);

  useEffect(() => {
    setSelectedCourseFiles((prev) => prev.filter((file) => availableCourseFiles.some((entry) => entry.file === file)));
  }, [availableCourseFiles]);

  const getPalette = (name: string, kind: "niveau" | "matiere") => {
    const palette = kind === "niveau" ? styleData.niveaux?.[name] : styleData.matieres?.[name];

    return {
      ...fallbackPalette,
      ...palette,
    } as Required<ColorPalette>;
  };

  const getChipStyle = (name: string, kind: "niveau" | "matiere") => {
    const palette = getPalette(name, kind);

    return {
      "--chip-bg": palette.base,
      "--chip-border": palette.border,
      "--chip-hover-bg": palette.card,
      "--chip-active-bg": palette.selected,
      "--chip-active-border": palette.selected,
      "--chip-text": palette.text,
      "--chip-active-text": "#fff",
    } as CSSProperties;
  };

  const getResultStyle = (resource: Resource) => {
    const palette = getPalette(resource.matiere, "matiere");

    return {
      "--resource-bg": palette.card,
      "--resource-border": palette.border,
      "--resource-accent": palette.base,
      "--resource-link": palette.selected,
      "--resource-badge-bg": palette.base,
      "--resource-badge-text": palette.text,
    } as CSSProperties;
  };

  const canShowCourseFilters = selectedNiveaux.length === 1 && selectedMatieres.length === 1;

  const resultats = useMemo(
    () =>
      ressourcesEtab.filter((r) => {
        const matchNiveau = selectedNiveaux.length === 0 || selectedNiveaux.includes(r.niveau);
        const matchMatiere = selectedMatieres.length === 0 || selectedMatieres.includes(r.matiere);
        const matchCourse = selectedCourseFiles.length === 0 || selectedCourseFiles.includes(r.sourceFile ?? "");
        const matchKind = selectedKinds.length === 0 || selectedKinds.some((k) => matchesKind(r, k));
        const matchLangue = selectedLangues.length === 0 || selectedLangues.includes(langueOf(r));
        return matchNiveau && matchMatiere && matchCourse && matchKind && matchLangue;
      }),
    [ressourcesEtab, selectedNiveaux, selectedMatieres, selectedCourseFiles, selectedKinds, selectedLangues]
  );

  return (
    <main className="adv-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Recherche avancée</p>
          <h1>Combinez librement plusieurs niveaux, matières, établissements et cours pour trouver les ressources disponibles.</h1>
          <p className="lede">
            Sélectionnez un ou plusieurs niveaux, matières ou établissements (l&apos;X, l&apos;ENS, un lycée…) : chaque filtre
            peut s&apos;utiliser seul. Le filtre « Cours » apparaît quand un seul niveau et une seule matière sont choisis.
          </p>
        </div>
        <div className="hero-pills">
          <Link href="/" className="switch-link">
            ← Version guidée
          </Link>
          <Link href="/tableau" className="switch-link">
            📋 Tableau
          </Link>
          <Link href="/etablissements" className="switch-link">
            🏛️ Établissements
          </Link>
          <Link href="/remerciements" className="switch-link">
            💐 Remerciements
          </Link>
          <Link
            href={suggestHref(
              selectedNiveaux.length === 1 ? selectedNiveaux[0] : null,
              selectedMatieres.length === 1 ? selectedMatieres[0] : null
            )}
            className="switch-link"
          >
            💡 Suggérer une ressource
          </Link>
        </div>
      </section>

      <section className="panel">
        <div className="field filter-card classes-field">
          <label>Classes</label>
          <div className="chip-grid compact-grid">
            <button
              type="button"
              className={selectedNiveaux.length === 0 ? "chip active" : "chip"}
              onClick={() => setSelectedNiveaux([])}
            >
              Toutes
            </button>
          </div>
          {levelGroups.map((group) => (
            <div key={group.label} className="level-group">
              <p className="level-group-title">{group.label}</p>
              <div className="chip-grid">
                {group.values.map((niveauValue) => (
                  <button
                    key={niveauValue}
                    type="button"
                    className={selectedNiveaux.includes(niveauValue) ? "chip active" : "chip"}
                    style={getChipStyle(niveauValue, "niveau")}
                    onClick={() =>
                      setSelectedNiveaux((prev) =>
                        prev.includes(niveauValue) ? prev.filter((item) => item !== niveauValue) : [...prev, niveauValue]
                      )
                    }
                  >
                    <span className="chip-icon">{styleData.icons?.niveaux?.[niveauValue] ?? "📘"}</span>
                    <span>{niveauValue}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="field filter-card">
          <label>Matières</label>
          <div className="chip-grid">
            <button
              type="button"
              className={selectedMatieres.length === 0 ? "chip active" : "chip"}
              onClick={() => setSelectedMatieres([])}
            >
              <span className="chip-icon">✨</span>
              <span>Toutes</span>
            </button>
            {matieres.map((matiereValue) => (
              <button
                key={matiereValue}
                type="button"
                className={selectedMatieres.includes(matiereValue) ? "chip active" : "chip"}
                style={getChipStyle(matiereValue, "matiere")}
                onClick={() =>
                  setSelectedMatieres((prev) =>
                    prev.includes(matiereValue)
                      ? prev.filter((item) => item !== matiereValue)
                      : [...prev, matiereValue]
                  )
                }
              >
                <span className="chip-icon">{styleData.icons?.matieres?.[matiereValue] ?? "📘"}</span>
                <span>{matiereValue}</span>
              </button>
            ))}
          </div>
        </div>

        {etabGroups.length ? (
          <div className="field filter-card classes-field">
            <label>Établissements</label>
            <p className="helper-text">Écoles, universités, lycées… dont viennent les cours. Utilisable sans choisir de classe ni de matière.</p>
            <div className="chip-grid compact-grid">
              <button
                type="button"
                className={selectedEtabs.length === 0 ? "chip active" : "chip"}
                onClick={() => setSelectedEtabs([])}
              >
                <span className="chip-icon">✨</span>
                <span>Tous</span>
              </button>
            </div>
            {etabGroups.map(([type, list]) => (
              <div key={type} className="level-group">
                <p className="level-group-title">{type}</p>
                <div className="chip-grid">
                  {list.map((e) => (
                    <button
                      key={e.nom}
                      type="button"
                      className={`${selectedEtabs.includes(e.nom) ? "chip active" : "chip"}${e.count === 0 ? " chip-empty" : ""}`}
                      onClick={() =>
                        setSelectedEtabs((prev) =>
                          prev.includes(e.nom) ? prev.filter((item) => item !== e.nom) : [...prev, e.nom]
                        )
                      }
                    >
                      <span className="chip-icon">🏛️</span>
                      <span>{e.nom}</span>
                      <span className="chip-count">{e.count}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="field filter-card">
          <label>Catégories</label>
          <p className="helper-text">Cours complets du niveau, exercices, ressources générales ou vidéos (cumulables).</p>
          <div className="chip-grid">
            <button
              type="button"
              className={selectedKinds.length === 0 ? "chip active" : "chip"}
              onClick={() => setSelectedKinds([])}
            >
              <span className="chip-icon">✨</span>
              <span>Toutes</span>
            </button>
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                title={k.hint}
                className={selectedKinds.includes(k.id) ? "chip active" : "chip"}
                onClick={() =>
                  setSelectedKinds((prev) => (prev.includes(k.id) ? prev.filter((item) => item !== k.id) : [...prev, k.id]))
                }
              >
                <span className="chip-icon">{k.icon}</span>
                <span>{k.label}</span>
              </button>
            ))}
          </div>
        </div>

        {langues.length > 1 ? (
          <div className="field filter-card">
            <label>Langue</label>
            <p className="helper-text">Langue du contenu : par exemple, les cours du MIT ou de Stanford sont en anglais.</p>
            <div className="chip-grid">
              <button
                type="button"
                className={selectedLangues.length === 0 ? "chip active" : "chip"}
                onClick={() => setSelectedLangues([])}
              >
                <span className="chip-icon">🌐</span>
                <span>Toutes</span>
              </button>
              {langues.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  className={selectedLangues.includes(l.code) ? "chip active" : "chip"}
                  onClick={() =>
                    setSelectedLangues((prev) => (prev.includes(l.code) ? prev.filter((c) => c !== l.code) : [...prev, l.code]))
                  }
                >
                  <span className="chip-icon langue-code">{codeLangue(l.code)}</span>
                  <span>{nomLangue(l.code)}</span>
                  <span className="chip-count">{l.count}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {canShowCourseFilters ? (
          <div className="field filter-card">
            <label>Cours</label>
            <p className="helper-text">Sélectionnez un cours uniquement quand un niveau et une matière sont déjà choisis.</p>
            <div className="chip-grid">
              <button
                type="button"
                className={selectedCourseFiles.length === 0 ? "chip active" : "chip"}
                onClick={() => setSelectedCourseFiles([])}
              >
                <span className="chip-icon">📚</span>
                <span>Tous</span>
              </button>
              {availableCourseFiles.map((entry) => (
                <button
                  key={entry.file}
                  type="button"
                  className={selectedCourseFiles.includes(entry.file) ? "chip active" : "chip"}
                  style={getChipStyle(entry.matiere ?? "Mathématiques", "matiere")}
                  onClick={() =>
                    setSelectedCourseFiles((prev) =>
                      prev.includes(entry.file) ? prev.filter((item) => item !== entry.file) : [...prev, entry.file]
                    )
                  }
                >
                  <span className="chip-icon">📄</span>
                  <span>{entry.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className="results-header">
        <div>
          <p className="eyebrow">Résultats</p>
          <h2>{resultats.length} ressource{resultats.length > 1 ? "s" : ""} affichée{resultats.length > 1 ? "s" : ""}</h2>
        </div>
        <p className="mini-note">Filtres actifs : {selectedNiveaux.length ? selectedNiveaux.join(", ") : "Tous les niveaux"} • {selectedMatieres.length ? selectedMatieres.join(", ") : "Toutes les matières"} • {selectedKinds.length ? selectedKinds.map((k) => kindInfo(k).label).join(", ") : "Toutes les catégories"}{selectedEtabs.length ? ` • ${selectedEtabs.join(", ")}` : ""}{selectedLangues.length ? ` • ${selectedLangues.map(nomLangue).join(", ")}` : ""}</p>
      </section>

      <section className="results-grid">
        {resultats.length === 0 ? (
          <article className="empty-card">
            <h3>Aucune ressource pour ce choix</h3>
            <p>Essayez un autre niveau ou une autre matière pour afficher d’autres contenus.</p>
          </article>
        ) : null}

        {resultats.map((r) => (
          <article
            key={`${r.niveau}-${r.matiere}-${r.sourceFile ?? "unknown"}-${r.titre}-${r.url}-${r.chapitre}`}
            className="adv-card"
            style={getResultStyle(r)}
          >
            <div className="resource-head">
              <p className="resource-meta">{r.niveau} • {r.matiere}</p>
              <span className="badge">
                {kindInfo(natureOf(r)).icon} {kindInfo(natureOf(r)).tag}
              </span>
              {r.chapitre ? <span className="badge">Chapitre : {r.chapitre}</span> : null}
              {langueOf(r) !== "fr" ? (
                <span className="badge">
                  🌐 En {nomLangue(langueOf(r)).toLocaleLowerCase("fr")}
                </span>
              ) : null}
            </div>
            <h2>{r.titre}</h2>
            {r.source ? <p className="resource-source">Source : {r.source}</p> : null}
            {r.etablissements?.length ? <p className="resource-source">🏛️ {r.etablissements.join(", ")}</p> : null}

            {r.type === "iframe" ? (
              <iframe className="resource-frame" src={r.url} title={r.titre} loading="lazy" />
            ) : (
              <a className="resource-link" href={r.url} target="_blank" rel="noreferrer">
                {r.type === "video" ? "Voir la vidéo" : "Ouvrir le site de la ressource"}
              </a>
            )}

            {r.sousRessources?.length ? (
              <ul className="sub-resources">
                {r.sousRessources.map((sub) => (
                  <li key={sub.url}>
                    <a href={sub.url} target="_blank" rel="noreferrer">
                      {sub.titre}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}

            <StarRating url={r.url} />
          </article>
        ))}
      </section>

      <style jsx>{`

        .adv-shell {
          min-height: 100vh;
          padding: 32px 18px 48px;
          background:
            linear-gradient(180deg, rgba(255,255,255,0.25), rgba(245,249,255,0.2)),
            radial-gradient(circle at top, rgba(255,255,255,0.95), rgba(237,244,255,0.9) 35%, rgba(231,239,252,0.92) 100%);
        }

        .hero-card,
        .panel,
        .adv-card,
        .empty-card {
          background: rgba(255, 255, 255, 0.92);
          border: 1px solid #dbe6f7;
          border-radius: 24px;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
          backdrop-filter: blur(8px);
        }

        .hero-card {
          max-width: 1180px;
          margin: 0 auto 18px;
          padding: 24px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 18px;
          background:
            linear-gradient(145deg, rgba(255,255,255,0.96), rgba(241,247,255,0.96));
        }

        .hero-copy { max-width: 820px; }

        .eyebrow {
          text-transform: uppercase;
          letter-spacing: 0.18em;
          font-size: 0.78rem;
          color: #4b6bff;
          font-weight: 800;
        }

        h1 {
          margin: 6px 0 8px;
          font-size: clamp(1.8rem, 4vw, 2.6rem);
          line-height: 1.1;
        }

        .lede {
          color: #4c6383;
          max-width: 780px;
          font-size: 1.02rem;
        }

        .hero-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: flex-end;
        }

        .hero-pills :global(.switch-link) {
          padding: 10px 14px;
          border-radius: 999px;
          background: #edf3ff;
          color: #3b5bd8;
          font-weight: 700;
          font-size: 0.92rem;
          text-decoration: none;
          white-space: nowrap;
        }

        .hero-pills :global(.switch-link:hover) {
          background: #dfe9ff;
        }

        .panel {
          max-width: 1180px;
          margin: 0 auto 16px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .filter-card {
          padding: 14px;
          border: 1px solid #e5edf8;
          border-radius: 18px;
          background: linear-gradient(180deg, rgba(255,255,255,0.97), rgba(248,251,255,0.98));
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.8);
        }

        .classes-field {
          gap: 10px;
        }

        .level-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 10px;
          border: 1px solid #e5edf8;
          border-radius: 16px;
          background: rgba(255,255,255,0.92);
        }

        .level-group-title {
          margin: 0;
          color: #4b6bff;
          font-size: 0.88rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.12em;
        }

        .compact-grid {
          margin-bottom: 2px;
        }

        .helper-text {
          margin: 0;
          color: #56708f;
          font-size: 0.92rem;
        }

        label {
          font-weight: 700;
          color: #24405c;
        }

        .chip-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid var(--chip-border, #cdd9ef);
          border-radius: 999px;
          padding: 10px 13px;
          background: var(--chip-bg, #fff);
          color: var(--chip-text, #17324d);
          font-size: 0.95rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
        }

        .chip:hover {
          transform: translateY(-1px);
          border-color: var(--chip-active-border, #5b7cff);
          background: var(--chip-hover-bg, #f4f7ff);
          box-shadow: 0 12px 24px rgba(79, 70, 229, 0.12);
        }

        .chip.active {
          background: var(--chip-active-bg, #dc2626);
          border-color: var(--chip-active-border, #dc2626);
          color: var(--chip-active-text, #fff);
          box-shadow: 0 12px 24px rgba(220, 38, 38, 0.22);
        }

        .chip-count {
          padding: 1px 8px;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.08);
          font-size: 0.8rem;
        }

        .chip-empty {
          opacity: 0.5;
        }

        .chip-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 1.1rem;
          font-size: 1rem;
        }

        .results-header {
          max-width: 1180px;
          margin: 0 auto 12px;
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 14px;
          flex-wrap: wrap;
        }

        .results-header h2 {
          margin: 4px 0 0;
          font-size: 1.15rem;
        }

        .mini-note {
          color: #56708f;
          font-size: 0.95rem;
          margin: 0;
        }

        .results-grid {
          max-width: 1180px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 18px;
        }

        .adv-card,
        .empty-card {
          padding: 16px;
          background: var(--resource-bg, rgba(255, 255, 255, 0.92));
          border-color: var(--resource-border, #dbe6f7);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }

        .adv-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 34px rgba(31, 41, 55, 0.14);
        }

        .resource-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }

        .resource-meta,
        .resource-source {
          color: #56708f;
          font-size: 0.95rem;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          border-radius: 999px;
          padding: 6px 10px;
          background: var(--resource-badge-bg, #edf3ff);
          color: var(--resource-badge-text, #3b5bd8);
          font-size: 0.85rem;
          font-weight: 700;
        }

        h2 {
          margin: 0 0 8px;
          font-size: 1.15rem;
          line-height: 1.3;
        }

        .resource-link {
          display: inline-block;
          margin-top: 10px;
          color: var(--resource-link, #2858d4);
          font-weight: 700;
          text-decoration: none;
        }

        .rate-link {
          display: inline-block;
          margin-top: 12px;
          color: #b45309;
          font-size: 0.9rem;
          font-weight: 700;
          text-decoration: none;
        }

        .rate-link:hover {
          text-decoration: underline;
        }

        .sub-resources {
          margin: 12px 0 0;
          padding-left: 18px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .sub-resources a {
          color: var(--resource-link, #2858d4);
          font-weight: 600;
          text-decoration: none;
        }

        .sub-resources a:hover {
          text-decoration: underline;
        }

        .resource-frame {
          width: 100%;
          min-height: 320px;
          border: 1px solid #d7e2f2;
          border-radius: 16px;
          margin-top: 10px;
          background: #fff;
        }
      `}</style>
    </main>
  );
}
