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
  Clapperboard,
  Code,
  Cog,
  Compass,
  Cpu,
  Divide,
  Dna,
  Drama,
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
  PiggyBank,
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
  Philosophie: Drama,
  SES: ChartPie,
  SNT: Monitor,
  Sciences: Microscope,
  "Sciences de l'ingénieur": Cog,
  Technologie: Wrench,
  Informatique: Laptop,
  "Économie-Gestion": Briefcase,
  "Lettres et sciences humaines": Library,
  ESH: PiggyBank,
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

type Props = Omit<LucideProps, "ref">;
const base = (p: Props): Props => ({ size: "1em", strokeWidth: 2, "aria-hidden": true, ...p });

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

/** Anneaux olympiques (EPS) : cinq anneaux entrelacés. */
const ANNEAUX_HAUT = [
  { cx: 11, cy: 11, color: "#0081c8" },
  { cx: 33, cy: 11, color: "#000" },
  { cx: 55, cy: 11, color: "#ee334e" },
];
const ANNEAUX_BAS = [
  { cx: 22, cy: 21, color: "#fcb131" },
  { cx: 44, cy: 21, color: "#00a651" },
];
/** Croisements du haut où l'anneau du bas repasse devant : [x, y, indice de l'anneau du bas]. */
const ENTRELACS: [number, number, number][] = [
  [19.9, 12.25, 0],
  [24.1, 12.25, 0],
  [41.9, 12.25, 1],
  [46.1, 12.25, 1],
];

function OlympicRings({ size = "1em", className, style, ...p }: Props) {
  const scale = (k: number) => (typeof size === "number" ? size * k : `calc(${size} * ${k})`);
  const ring = (r: { cx: number; cy: number; color: string }, key: string, clip?: string) => (
    <circle key={key} cx={r.cx} cy={r.cy} r="9" fill="none" stroke={r.color} strokeWidth="2.6" clipPath={clip} />
  );
  return (
    <svg
      viewBox="0 0 66 32"
      className={["lucide", "rings-icon", className].filter(Boolean).join(" ")}
      style={{ width: scale(1.5), height: scale(0.75), ...style }}
      aria-hidden
      {...(p as React.SVGProps<SVGSVGElement>)}
    >
      <defs>
        {ENTRELACS.map(([x, y], i) => (
          <clipPath key={i} id={`anneaux-${i}`}>
            <rect x={x - 2.5} y={y - 2.5} width="5" height="5" />
          </clipPath>
        ))}
      </defs>
      {ANNEAUX_BAS.map((r, i) => ring(r, `b${i}`))}
      {ANNEAUX_HAUT.map((r, i) => ring(r, `h${i}`))}
      {ENTRELACS.map(([, , bas], i) => ring(ANNEAUX_BAS[bas], `e${i}`, `url(#anneaux-${i})`))}
    </svg>
  );
}

const DRAPEAUX: Record<string, (p: FlagProps) => React.ReactElement> = {
  Anglais: FlagGB,
  Français: FlagFR,
  Espagnol: FlagES,
  Allemand: FlagDE,
};

export function NiveauIcon({ niveau, ...p }: { niveau: string } & Props) {
  const I = NIVEAUX[niveau] ?? GraduationCap;
  return <I {...base(p)} />;
}

export function MatiereIcon({ matiere, ...p }: { matiere: string } & Props) {
  const D = DRAPEAUX[matiere];
  if (D) return <D {...p} />;
  if (matiere === "EPS") return <OlympicRings {...p} />;
  const I = MATIERES[matiere] ?? BookOpen;
  return <I {...base(p)} />;
}

export function KindIcon({ kind, ...p }: { kind: Kind } & Props) {
  const I = KINDS[kind];
  return <I {...base(p)} />;
}

export function CycleIcon({ cycle, ...p }: { cycle: string } & Props) {
  const I = CYCLE_ICONS[cycle] ?? Package;
  return <I {...base(p)} />;
}

/** Toutes les matières. */
export const ToutIcon = (p: Props) => <Sparkles {...base(p)} />;
/** Type d'affichage : page web ou contenu intégré. */
export const SiteIcon = (p: Props) => <Globe {...base(p)} />;
export const IntegreIcon = (p: Props) => <AppWindow {...base(p)} />;

export { base as iconProps };
