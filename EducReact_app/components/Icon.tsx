// Icônes du site (Lucide, SVG) : remplacent les emojis, qui s'affichent différemment selon le système.
import {
  AppWindow,
  Atom,
  Award,
  Backpack,
  Binary,
  Book,
  BookA,
  BookMarked,
  BookOpen,
  BookOpenText,
  Brain,
  Briefcase,
  Building2,
  ChartLine,
  ChartPie,
  CircleHelp,
  Clapperboard,
  Code,
  Cog,
  Compass,
  Cpu,
  Divide,
  Dna,
  Earth,
  Factory,
  Feather,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Languages,
  Laptop,
  Leaf,
  Library,
  Lightbulb,
  Map,
  MessageCircle,
  Microscope,
  Monitor,
  Notebook,
  NotebookPen,
  Package,
  Palette,
  PencilLine,
  PencilRuler,
  Rocket,
  Ruler,
  Scale,
  School,
  ScrollText,
  Sigma,
  Sparkles,
  Star,
  Telescope,
  TrendingUp,
  Trophy,
  Wrench,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import type React from "react";
import type { Kind } from "../lib/kinds";

const NIVEAUX: Record<string, LucideIcon> = {
  CP: PencilLine,
  CE1: BookA,
  CE2: Book,
  CM1: Notebook,
  CM2: Backpack,
  "6ème": School,
  "5ème": Library,
  "4ème": NotebookPen,
  "3ème": Award,
  Seconde: Brain,
  Première: Star,
  Terminale: GraduationCap,
  L1: Lightbulb,
  L2: BookMarked,
  L3: Compass,
  M1: Microscope,
  M2: Rocket,
  MPSI: Ruler,
  MP2I: Binary,
  PCSI: FlaskConical,
  PTSI: Wrench,
  "BCPST 1": Dna,
  MP: Sigma,
  MPI: Cpu,
  PC: Atom,
  PSI: Cog,
  PT: Building2,
  "BCPST 2": Leaf,
  "ECG 1": TrendingUp,
  "ECG 2": ChartLine,
  Hypokhâgne: Feather,
  Khâgne: Landmark,
};

const MATIERES: Record<string, LucideIcon> = {
  Mathématiques: Divide,
  Français: BookOpenText,
  "Histoire-Géographie": Map,
  "Physique-Chimie": FlaskConical,
  SVT: Leaf,
  Anglais: Globe,
  Espagnol: MessageCircle,
  Allemand: Languages,
  EMC: Scale,
  Arts: Palette,
  EPS: Trophy,
  "Enseignement scientifique": Telescope,
  "Enseignements technologiques": Factory,
  HLP: ScrollText,
  LLCER: Languages,
  "Langues anciennes": Landmark,
  "NSI (option)": Code,
  Philosophie: CircleHelp,
  SES: ChartPie,
  SNT: Monitor,
  Sciences: Microscope,
  "Sciences de l'ingénieur": Cog,
  Technologie: Wrench,
  Informatique: Laptop,
  "Économie-Gestion": Briefcase,
  "Lettres et sciences humaines": Library,
  ESH: Earth,
};

export const CYCLE_ICONS: Record<string, LucideIcon> = {
  primaire: Backpack,
  college: School,
  lycee: GraduationCap,
  "prepa-sci": PencilRuler,
  "prepa-eco-lettres": Landmark,
  superieur: Microscope,
  autres: Package,
};

const KINDS: Record<Kind, LucideIcon> = {
  cours: BookOpen,
  exercices: PencilLine,
  ressource: Package,
  video: Clapperboard,
};

// ---------- Couleurs : une teinte par icône, trait plein et léger remplissage ----------

const COULEURS_NIVEAUX: Record<string, string> = {
  CP: "#f59e0b",
  CE1: "#22c55e",
  CE2: "#0ea5e9",
  CM1: "#f97316",
  CM2: "#e11d48",
  "6ème": "#16a34a",
  "5ème": "#0891b2",
  "4ème": "#7c3aed",
  "3ème": "#d97706",
  Seconde: "#db2777",
  Première: "#eab308",
  Terminale: "#2563eb",
  L1: "#f59e0b",
  L2: "#0d9488",
  L3: "#4f46e5",
  M1: "#059669",
  M2: "#e11d48",
  MPSI: "#2563eb",
  MP2I: "#0f766e",
  PCSI: "#7c3aed",
  PTSI: "#ea580c",
  "BCPST 1": "#16a34a",
  MP: "#1d4ed8",
  MPI: "#0891b2",
  PC: "#9333ea",
  PSI: "#475569",
  PT: "#c2410c",
  "BCPST 2": "#15803d",
  "ECG 1": "#0284c7",
  "ECG 2": "#be123c",
  Hypokhâgne: "#a16207",
  Khâgne: "#9f1239",
};

const COULEURS_MATIERES: Record<string, string> = {
  Mathématiques: "#2563eb",
  Français: "#dc2626",
  "Histoire-Géographie": "#b45309",
  "Physique-Chimie": "#7c3aed",
  SVT: "#16a34a",
  Anglais: "#1d4ed8",
  Espagnol: "#ea580c",
  Allemand: "#ca8a04",
  EMC: "#0891b2",
  Arts: "#db2777",
  EPS: "#f59e0b",
  "Enseignement scientifique": "#4f46e5",
  "Enseignements technologiques": "#64748b",
  HLP: "#a16207",
  LLCER: "#0d9488",
  "Langues anciennes": "#92400e",
  "NSI (option)": "#0f766e",
  Philosophie: "#9333ea",
  SES: "#0284c7",
  SNT: "#0369a1",
  Sciences: "#059669",
  "Sciences de l'ingénieur": "#475569",
  Technologie: "#ea580c",
  Informatique: "#1d4ed8",
  "Économie-Gestion": "#be123c",
  "Lettres et sciences humaines": "#c2410c",
  ESH: "#15803d",
};

const COULEURS_CYCLES: Record<string, string> = {
  primaire: "#f59e0b",
  college: "#16a34a",
  lycee: "#2563eb",
  "prepa-sci": "#7c3aed",
  "prepa-eco-lettres": "#be185d",
  superieur: "#0891b2",
  autres: "#64748b",
};

const COULEURS_KINDS: Record<Kind, string> = {
  cours: "#2563eb",
  exercices: "#ea580c",
  ressource: "#7c3aed",
  video: "#dc2626",
};

type Props = Omit<LucideProps, "ref">;
const base = (p: Props): Props => ({ size: "1em", strokeWidth: 2, "aria-hidden": true, ...p });

/** Icône colorée : trait de la couleur, intérieur teinté (sauf si on passe une autre couleur). */
const colore = (p: Props, couleur: string): Props =>
  base({
    ...p,
    className: ["icon-color", p.className].filter(Boolean).join(" "),
    style: { color: couleur, fill: couleur, fillOpacity: 0.16, ...p.style },
  });

// ---------- Drapeaux des langues (SVG, car les emojis drapeaux ne s'affichent pas sous Windows) ----------

type FlagProps = Props & { title?: string };

/** Cadre commun : rectangle 3:2 aux coins arrondis, à la hauteur d'une icône. */
function Flag({ children, viewBox = "0 0 30 20", size = "1em", className, style, title, ...p }: FlagProps & { children: React.ReactNode; viewBox?: string }) {
  const scale = (k: number) => (typeof size === "number" ? size * k : `calc(${size} * ${k})`);
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      className={["lucide", "flag-icon", className].filter(Boolean).join(" ")}
      style={{ width: scale(1.2), height: scale(0.8), borderRadius: 2, ...style }}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      {...(p as React.SVGProps<SVGSVGElement>)}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}

const FlagFR = (p: FlagProps) => (
  <Flag {...p}>
    <rect width="10" height="20" fill="#002654" />
    <rect x="10" width="10" height="20" fill="#fff" />
    <rect x="20" width="10" height="20" fill="#ce1126" />
  </Flag>
);

const FlagES = (p: FlagProps) => (
  <Flag {...p}>
    <rect width="30" height="20" fill="#aa151b" />
    <rect y="5" width="30" height="10" fill="#f1bf00" />
  </Flag>
);

const FlagDE = (p: FlagProps) => (
  <Flag {...p}>
    <rect width="30" height="20" fill="#000" />
    <rect y="6.67" width="30" height="6.67" fill="#dd0000" />
    <rect y="13.33" width="30" height="6.67" fill="#ffce00" />
  </Flag>
);

/** Union Jack, dessiné en 60×30 et recadré au format 3:2. */
const FlagGB = (p: FlagProps) => (
  <Flag viewBox="0 0 60 30" {...p}>
    <rect width="60" height="30" fill="#012169" />
    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#c8102e" strokeWidth="2" />
    <path d="M30,0 V30 M0,15 H60" stroke="#fff" strokeWidth="10" />
    <path d="M30,0 V30 M0,15 H60" stroke="#c8102e" strokeWidth="6" />
  </Flag>
);

const DRAPEAUX: Record<string, (p: FlagProps) => React.ReactElement> = {
  Anglais: FlagGB,
  Français: FlagFR,
  Espagnol: FlagES,
  Allemand: FlagDE,
};

export function NiveauIcon({ niveau, ...p }: { niveau: string } & Props) {
  const I = NIVEAUX[niveau] ?? GraduationCap;
  return <I {...colore(p, COULEURS_NIVEAUX[niveau] ?? "#2563eb")} />;
}

export function MatiereIcon({ matiere, ...p }: { matiere: string } & Props) {
  const D = DRAPEAUX[matiere];
  if (D) return <D {...p} />;
  const I = MATIERES[matiere] ?? BookOpen;
  return <I {...colore(p, COULEURS_MATIERES[matiere] ?? "#2563eb")} />;
}

export function KindIcon({ kind, ...p }: { kind: Kind } & Props) {
  const I = KINDS[kind];
  return <I {...colore(p, COULEURS_KINDS[kind])} />;
}

export function CycleIcon({ cycle, ...p }: { cycle: string } & Props) {
  const I = CYCLE_ICONS[cycle] ?? Package;
  return <I {...colore(p, COULEURS_CYCLES[cycle] ?? "#64748b")} />;
}

/** Toutes les matières. */
export const ToutIcon = (p: Props) => <Sparkles {...colore(p, "#eab308")} />;
/** Type d'affichage : page web ou contenu intégré. */
export const SiteIcon = (p: Props) => <Globe {...colore(p, "#0284c7")} />;
export const IntegreIcon = (p: Props) => <AppWindow {...colore(p, "#7c3aed")} />;

export { base as iconProps, colore as iconeColoree };
