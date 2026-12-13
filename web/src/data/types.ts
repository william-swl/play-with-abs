import igg from "./igg.json";

export type ActiveChain = "H" | "L";
export type Chain = ActiveChain | "K" | "M";
export const subclasses = ["IgG1", "IgG2", "IgG3", "IgG4"] as const;
export type Subclass = (typeof subclasses)[number];
export const isoforms = ["A", "AB", "B"] as const;
export type Isoform = (typeof isoforms)[number];
export const armStates = ["own", "half", "swapped"] as const;
export type Arms = (typeof armStates)[number];
export type Display = "line" | "cartoon" | "surface";
export type Point = [number, number, number];
export type Site = "fcrn" | "fcgr" | "c1q" | "glycan";
export type Cdr = "CDR1" | "CDR2" | "CDR3";
export type Motif =
  | "vhStart"
  | "vlStart"
  | "cys23"
  | "vhW41"
  | "vlW41"
  | "vhCdr2"
  | "vlCdr2"
  | "vlFr3"
  | "hydrophobic89"
  | "cys104"
  | "vhJ"
  | "vlJ"
  | "vhEnd"
  | "vlEnd";
export const domains = {
  H: ["VH", "CH1", "hinge", "CH2", "CH3"],
  L: ["VL", "CL"],
} as const;
export type Domain = (typeof domains)[ActiveChain][number];
export type FoldDomain = keyof typeof igg.folds;
export type PartnerId = keyof typeof igg.partners;
export type PartnerLandmark = { chain: "H" | "K"; eu: number };
export interface PartnerSugar {
  chain: string;
  site: string;
  // JSON carries a plain array; the viewer only needs its three numbers.
  at: number[];
}
export interface PartnerModel {
  pdb: string;
  paper: string;
  rmsd: number;
  count: number;
  contacts: (PartnerLandmark & { distance: number })[];
  landmarks: PartnerLandmark[];
  anchor: number;
  center: Point;
  radius: number;
  // Present only when the partner contributes a glycan to the display file.
  sugars?: PartnerSugar[];
}
export type FoldFace = [number, number][];
export interface FoldModel {
  chain: ActiveChain;
  kind: "v" | "c1";
  sheets: [FoldFace, FoldFace];
  bond: [number, number];
  bridge: [Point, Point];
  trp: number;
}

export const parts = [
  ...domains.H,
  ...domains.L,
  "glycan",
  "ssHL",
  "ssHH",
  "ssB",
] as const;
export type Part = (typeof parts)[number];
export type Card = Part | Subclass;
export function isCard(selection: string | null): selection is Card {
  return (
    parts.some((part) => part === selection) ||
    subclasses.some((sub) => sub === selection)
  );
}
export type DifferenceSelection = `eu${number}`;
export const searchSelections = [
  "jump-residue",
  "jump-cdr",
  "jump-ss",
  "jump-fcrn",
  "jump-fcgr",
  "jump-c1q",
] as const;
export type SearchSelection = (typeof searchSelections)[number];
export type Selection = Card | DifferenceSelection | SearchSelection;

export interface Difference {
  eu: number;
  d: "CH1" | "CH2" | "CH3";
  aa: (string | null)[];
}

type FunctionKey =
  | "hinge"
  | "hhBonds"
  | "fcgri"
  | "fcgriiaH131"
  | "fcgriiaR131"
  | "fcgriibc"
  | "fcgriiiaF158"
  | "fcgriiiaV158"
  | "c1q"
  | "fcrn"
  | "halfLife"
  | "serumShare";

export interface FunctionRow {
  key: FunctionKey;
  values: (string | number)[];
  source: { citation: string; url: string; table?: number };
}

export type EngineeringId = keyof typeof igg.engineering;
export type EffectDirection = "up" | "down" | "similar";
export type EngineeringSite = { eu: number; from: string; to: string | null };
type Citation = { citation: string; url: string };
interface EngineeringPreset {
  sub: Subclass;
  sites: EngineeringSite[];
  effects: Partial<Record<FunctionKey, EffectDirection>>;
  case: { name: string; source: Citation };
  sources: Citation[];
}

export function isDomain(value: string | null): value is Domain {
  return (
    domains.H.some((domain) => domain === value) ||
    domains.L.some((domain) => domain === value)
  );
}

export interface Residue {
  n: number;
  d: Domain;
  xyz: Point;
  eu?: number;
  imgt?: string;
  kabat?: string;
  kabatCdr?: Cdr;
  aa?: string;
  fr?: string;
  motif?: Motif;
  cdr?: Cdr;
  sites?: Site[];
  bond?: { chain: Chain; n: number; label: string; intra: boolean };
}

export function searchSelectionAt(selection: string | null, residue: Residue) {
  const match = searchSelections.find((item) => item === selection);
  switch (match) {
    case "jump-residue":
      return match;
    case "jump-cdr":
      return residue.cdr ? match : undefined;
    case "jump-ss":
      return residue.bond ? match : undefined;
    case "jump-fcrn":
    case "jump-fcgr":
    case "jump-c1q":
      return residue.sites?.some((site) => `jump-${site}` === match)
        ? match
        : undefined;
  }
}

export interface IggData {
  chains: Record<Chain, Residue[]>;
  hinge: Record<Subclass, string>;
  hhBonds: Record<Subclass, number>;
  diff: Difference[];
  functions: FunctionRow[];
  engineering: Record<EngineeringId, EngineeringPreset>;
  folds: Record<FoldDomain, FoldModel>;
  foldTopology: Record<
    FoldModel["kind"],
    { count: number; faces: [string[], string[]] }
  >;
  kabatCdrs: Record<ActiveChain, Record<Cdr, [number, number]>>;
  partners: Record<PartnerId, PartnerModel>;
  cl: { kappa: string; lambda: string };
}

// The offline export is checked against the committed JSON by the pipeline tests.
export const {
  chains,
  hinge,
  hhBonds,
  diff,
  functions,
  cl,
  engineering,
  folds,
  foldTopology,
  kabatCdrs,
  partners,
} = igg as IggData;

export const numberOf = (r: Residue) =>
  r.eu === undefined ? `IMGT ${r.imgt}` : `EU ${r.eu}`;

export function differenceId(eu: number): DifferenceSelection {
  return `eu${eu}`;
}

export function isDifferenceSelection(
  selection: Selection | null,
): selection is DifferenceSelection {
  return selection !== null && selection.startsWith("eu");
}

export function selectedDifference(
  selection: string | null,
): Difference | undefined {
  return diff.find(({ eu }) => differenceId(eu) === selection);
}
