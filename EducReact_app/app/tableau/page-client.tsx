"use client";

// Tableau de toutes les ressources : une ligne par matière, une colonne par niveau,
// filtrable par catégorie (cours complets, exercices, ressources, vidéos) et par cycle.
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Resource, StyleCatalog } from "../../types/resources";
import { KINDS, NATURE_ORDER, byNature, isVideo, kindInfo, matchesKind, natureOf, type Kind } from "../../lib/kinds";

const CYCLES = [
  { id: "primaire", label: "Primaire", levels: ["CP", "CE1", "CE2", "CM1", "CM2"] },
  { id: "college", label: "Collège", levels: ["6ème", "5ème", "4ème", "3ème"] },
  { id: "lycee", label: "Lycée", levels: ["Seconde", "Première", "Terminale"] },
  { id: "prepa-sci", label: "Prépa scientifique", levels: ["MPSI", "MP2I", "PCSI", "PTSI", "BCPST 1", "MP", "MPI", "PC", "PSI", "PT", "BCPST 2"] },
  { id: "prepa-eco-lettres", label: "Prépa éco et lettres", levels: ["ECG 1", "ECG 2", "Hypokhâgne", "Khâgne"] },
  { id: "superieur", label: "Supérieur", levels: ["L1", "L2", "L3", "M1", "M2"] },
];

export default function TablePageClient({
  resources,
  levelOrder = [],
  styleData = {},
}: {
  resources: Resource[];
  levelOrder?: string[];
  styleData?: StyleCatalog;
}) {
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [cycle, setCycle] = useState<string | null>(null);

  const filtered = useMemo(
    () => (kinds.length ? resources.filter((r) => kinds.some((k) => matchesKind(r, k))) : resources),
    [resources, kinds]
  );

  // Niveaux affichés : ceux du cycle choisi (ou tous), dans l'ordre officiel, s'ils ont au moins une ressource.
  const levels = useMemo(() => {
    const present = new Set(resources.map((r) => r.niveau));
    const known = CYCLES.flatMap((c) => c.levels);
    const order = [...known, ...levelOrder.filter((n) => !known.includes(n)), ...[...present].filter((n) => !known.includes(n))];
    const wanted = cycle ? CYCLES.find((c) => c.id === cycle)!.levels : order;
    return [...new Set(order)].filter((n) => wanted.includes(n) && present.has(n));
  }, [resources, levelOrder, cycle]);

  const matieres = useMemo(
    () =>
      [...new Set(resources.filter((r) => levels.includes(r.niveau)).map((r) => r.matiere))].sort((a, b) =>
        a.localeCompare(b, "fr")
      ),
    [resources, levels]
  );

  const cells = useMemo(() => {
    const map = new Map<string, Resource[]>();
    for (const r of filtered) {
      const key = `${r.matiere}|${r.niveau}`;
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    map.forEach((list) => list.sort(byNature));
    return map;
  }, [filtered]);

  const visible = filtered.filter((r) => levels.includes(r.niveau));
  const toggle = (k: Kind) => setKinds((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  return (
    <main className="page-shell table-shell">
      <header className="hero card-surface">
        <div className="hero-top">
          <p className="eyebrow">Ressources pédagogiques</p>
          <span className="hero-links">
            <Link href="/" className="switch-link">
              ← Version guidée
            </Link>
            <Link href="/avance" className="switch-link">
              Recherche avancée →
            </Link>
            <Link href="/remerciements" className="switch-link">
              💐 Remerciements
            </Link>
          </span>
        </div>
        <h1>Tableau des ressources</h1>
        <p className="table-lede">
          Une ligne par matière, une colonne par classe. {visible.length} ressource{visible.length > 1 ? "s" : ""} affichée
          {visible.length > 1 ? "s" : ""} : {NATURE_ORDER.map((n) => `${visible.filter((r) => natureOf(r) === n).length} ${kindInfo(n).label.toLowerCase()}`).join(", ")}
          , dont {visible.filter(isVideo).length} vidéos.
        </p>
      </header>

      <section className="table-filters card-surface" aria-label="Filtres">
        <div className="kind-filter" role="group" aria-label="Catégories (cumulables)">
          <button type="button" className="kind-chip" aria-pressed={kinds.length === 0} onClick={() => setKinds([])}>
            Tout <span className="kind-count">{resources.length}</span>
          </button>
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              className="kind-chip"
              title={k.hint}
              aria-pressed={kinds.includes(k.id)}
              onClick={() => toggle(k.id)}
            >
              {k.icon} {k.label} <span className="kind-count">{resources.filter((r) => matchesKind(r, k.id)).length}</span>
            </button>
          ))}
        </div>
        <div className="tabs" role="group" aria-label="Cycle">
          <button type="button" className="tab" aria-pressed={cycle === null} onClick={() => setCycle(null)}>
            Tous les niveaux
          </button>
          {CYCLES.filter((c) => resources.some((r) => c.levels.includes(r.niveau))).map((c) => (
            <button key={c.id} type="button" className="tab" aria-pressed={cycle === c.id} onClick={() => setCycle(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <p className="table-legend">
          📚 cours complet · ✏️ exercices · 🧰 ressource · 🎬 vidéo · — rien pour ce filtre
        </p>
      </section>

      <div className="table-scroll card-surface">
        <table className="res-table">
          <thead>
            <tr>
              <th scope="col">Matière</th>
              {levels.map((n) => (
                <th key={n} scope="col">
                  {styleData.icons?.niveaux?.[n] ?? "📘"} {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matieres.map((m) => (
              <tr key={m}>
                <th scope="row">
                  {styleData.icons?.matieres?.[m] ?? "📘"} {m}
                </th>
                {levels.map((n) => {
                  const list = cells.get(`${m}|${n}`) ?? [];
                  return (
                    <td key={n} className={list.length ? "" : "empty"}>
                      {list.length === 0 ? (
                        "—"
                      ) : (
                        <ul>
                          {list.map((r) => (
                            <li key={r.url + r.sourceFile} className={`nat-${natureOf(r)}`}>
                              <span className="res-icons" title={kindInfo(natureOf(r)).tag + (isVideo(r) ? " · vidéo" : "")}>
                                {kindInfo(natureOf(r)).icon}
                                {isVideo(r) ? "🎬" : ""}
                              </span>
                              <a href={r.url} target="_blank" rel="noreferrer">
                                {r.titre}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
