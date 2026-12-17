"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { suggestHref } from "../../lib/feedback";
import { KindIcon, MatiereIcon, NiveauIcon } from "../../components/Icon";
import { Building2, FileText, SearchX } from "lucide-react";
import { ResourceCard } from "../page-client";
import { KINDS, matchesKind, type Kind } from "../../lib/kinds";
import { codeLangue, langueOf, languesPresentes, nomLangue } from "../../lib/langues";

/** Nombre de résultats affichés à la fois. */
const PAR_PAGE = 60;
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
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

    // Couleurs de la classe ou de la matière pour la puce choisie.
    return { "--accent": palette.selected, "--accent-soft": palette.base } as CSSProperties;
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

  const [limite, setLimite] = useState(PAR_PAGE);
  useEffect(() => setLimite(PAR_PAGE), [resultats]);

  const nbFiltres =
    selectedNiveaux.length + selectedMatieres.length + selectedCourseFiles.length + selectedKinds.length + selectedEtabs.length + selectedLangues.length;
  const toutEffacer = () => {
    setSelectedNiveaux([]);
    setSelectedMatieres([]);
    setSelectedCourseFiles([]);
    setSelectedKinds([]);
    setSelectedEtabs([]);
    setSelectedLangues([]);
  };
  const basculer = <T,>(set: (f: (prev: T[]) => T[]) => void, v: T) =>
    set((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));

  return (
    <main className="page-shell adv-page">
      <SiteHeader
        niveau={selectedNiveaux.length === 1 ? selectedNiveaux[0] : null}
        matiere={selectedMatieres.length === 1 ? selectedMatieres[0] : null}
      />

      <header className="simple-head">
        <p className="eyebrow">Recherche avancée</p>
        <h1>Compose ta propre sélection de ressources</h1>
        <p>
          Choisis une ou plusieurs classes, matières, établissements, catégories ou langues : chaque filtre peut
          s&apos;utiliser seul, et ils se combinent entre eux.
        </p>
      </header>

      <div className="adv-filters">
        <section className="adv-filter card-surface adv-filter-wide" aria-labelledby="f-classes">
          <div className="adv-filter-head">
            <h2 id="f-classes">Classes</h2>
            <button type="button" className="kind-chip" aria-pressed={selectedNiveaux.length === 0} onClick={() => setSelectedNiveaux([])}>
              Toutes
            </button>
          </div>
          {levelGroups
            .filter((g) => g.values.length)
            .map((group) => (
              <div key={group.label} className="adv-group">
                <p className="adv-group-title">{group.label}</p>
                <div className="kind-filter">
                  {group.values.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="kind-chip"
                      aria-pressed={selectedNiveaux.includes(n)}
                      style={getChipStyle(n, "niveau")}
                      onClick={() => basculer(setSelectedNiveaux, n)}
                    >
                      <NiveauIcon niveau={n} /> {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </section>

        <section className="adv-filter card-surface adv-filter-wide" aria-labelledby="f-matieres">
          <div className="adv-filter-head">
            <h2 id="f-matieres">Matières</h2>
            <button type="button" className="kind-chip" aria-pressed={selectedMatieres.length === 0} onClick={() => setSelectedMatieres([])}>
              Toutes
            </button>
          </div>
          <div className="kind-filter">
            {matieres.map((m) => (
              <button
                key={m}
                type="button"
                className="kind-chip"
                aria-pressed={selectedMatieres.includes(m)}
                style={getChipStyle(m, "matiere")}
                onClick={() => basculer(setSelectedMatieres, m)}
              >
                <MatiereIcon matiere={m} /> {m}
              </button>
            ))}
          </div>
        </section>

        <section className="adv-filter card-surface" aria-labelledby="f-categories">
          <div className="adv-filter-head">
            <h2 id="f-categories">Catégories</h2>
            <button type="button" className="kind-chip" aria-pressed={selectedKinds.length === 0} onClick={() => setSelectedKinds([])}>
              Toutes
            </button>
          </div>
          <div className="kind-filter">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                title={k.hint}
                className="kind-chip"
                aria-pressed={selectedKinds.includes(k.id)}
                onClick={() => basculer(setSelectedKinds, k.id)}
              >
                <KindIcon kind={k.id} /> {k.label}
              </button>
            ))}
          </div>
        </section>

        {langues.length > 1 ? (
          <section className="adv-filter card-surface" aria-labelledby="f-langues">
            <div className="adv-filter-head">
              <h2 id="f-langues">Langue du contenu</h2>
              <button type="button" className="kind-chip" aria-pressed={selectedLangues.length === 0} onClick={() => setSelectedLangues([])}>
                Toutes
              </button>
            </div>
            <div className="kind-filter">
              {langues.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  className="kind-chip"
                  aria-pressed={selectedLangues.includes(l.code)}
                  onClick={() => basculer(setSelectedLangues, l.code)}
                >
                  <span className="langue-code">{codeLangue(l.code)}</span> {nomLangue(l.code)}{" "}
                  <span className="kind-count">{l.count}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {etabGroups.length ? (
          <section className="adv-filter card-surface adv-filter-wide" aria-labelledby="f-etabs">
            <div className="adv-filter-head">
              <h2 id="f-etabs">Établissements</h2>
              <button type="button" className="kind-chip" aria-pressed={selectedEtabs.length === 0} onClick={() => setSelectedEtabs([])}>
                Tous
              </button>
            </div>
            {etabGroups.map(([type, list]) => (
              <div key={type} className="adv-group">
                <p className="adv-group-title">{type}</p>
                <div className="kind-filter">
                  {list.map((e) => (
                    <button
                      key={e.nom}
                      type="button"
                      className={`kind-chip${e.count === 0 ? " chip-empty" : ""}`}
                      aria-pressed={selectedEtabs.includes(e.nom)}
                      onClick={() => basculer(setSelectedEtabs, e.nom)}
                    >
                      <Building2 size="1em" aria-hidden="true" /> {e.nom} <span className="kind-count">{e.count}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {canShowCourseFilters ? (
          <section className="adv-filter card-surface adv-filter-wide" aria-labelledby="f-cours">
            <div className="adv-filter-head">
              <h2 id="f-cours">Cours</h2>
              <button type="button" className="kind-chip" aria-pressed={selectedCourseFiles.length === 0} onClick={() => setSelectedCourseFiles([])}>
                Tous
              </button>
            </div>
            <div className="kind-filter">
              {availableCourseFiles.map((entry) => (
                <button
                  key={entry.file}
                  type="button"
                  className="kind-chip"
                  aria-pressed={selectedCourseFiles.includes(entry.file)}
                  onClick={() => basculer(setSelectedCourseFiles, entry.file)}
                >
                  <FileText size="1em" aria-hidden="true" /> {entry.label}
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <section className="section-head adv-results-head" aria-live="polite">
        <div>
          <p className="eyebrow">Résultats</p>
          <h2>
            {resultats.length} ressource{resultats.length > 1 ? "s" : ""}
          </h2>
        </div>
        {nbFiltres ? (
          <button type="button" className="btn btn-outline" onClick={toutEffacer}>
            Effacer les filtres ({nbFiltres})
          </button>
        ) : null}
      </section>

      {resultats.length === 0 ? (
        <div className="empty card-surface">
          <div className="empty-icon">
            <SearchX aria-hidden="true" />
          </div>
          <h3>Aucune ressource pour ce choix</h3>
          <p>Essaie une autre classe ou une autre matière, ou retire un filtre.</p>
          <p style={{ marginTop: 14 }}>
            <button type="button" className="resume-btn" onClick={toutEffacer}>
              Effacer les filtres
            </button>
          </p>
        </div>
      ) : (
        <div className="results-grid">
          {resultats.slice(0, limite).map((r, i) => (
            <ResourceCard
              key={`${r.niveau}-${r.matiere}-${r.sourceFile ?? ""}-${r.titre}-${r.url}`}
              resource={r}
              palette={getPalette(r.matiere, "matiere")}
              delay={Math.min(i % PAR_PAGE, 12) * 30}
              contexte={`${r.niveau} · ${r.matiere}${r.etablissements?.length ? ` · ${r.etablissements.join(", ")}` : ""}`}
            />
          ))}
        </div>
      )}

      {resultats.length > limite ? (
        <p className="adv-more">
          <button type="button" className="btn btn-outline" onClick={() => setLimite((l) => l + PAR_PAGE)}>
            Afficher plus ({resultats.length - limite} restantes)
          </button>
        </p>
      ) : null}

      <SiteFooter />
    </main>
  );
}
