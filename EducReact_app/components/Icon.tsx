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

export function NiveauIcon({ niveau, ...p }: { niveau: string } & Props) {
  const I = NIVEAUX[niveau] ?? GraduationCap;
  return <I {...base(p)} />;
}

export function MatiereIcon({ matiere, ...p }: { matiere: string } & Props) {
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
