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
export const domains = {
  H: ["VH", "CH1", "hinge", "CH2", "CH3"],
  L: ["VL", "CL"],
} as const;
export type Domain = (typeof domains)[ActiveChain][number];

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
  aa?: string;
  cdr?: Cdr;
  sites?: Site[];
  bond?: { chain: Chain; n: number; label: string; intra: boolean };
}

export interface IggData {
  chains: Record<Chain, Residue[]>;
  hinge: Record<Subclass, string>;
  hhBonds: Record<Subclass, number>;
  diff: { eu: number; aa: (string | null)[] }[];
  cl: { kappa: string; lambda: string };
}

// The offline export is checked against the committed JSON by the pipeline tests.
export const { chains, hinge, hhBonds, diff, cl } = igg as IggData;

export const numberOf = (r: Residue) =>
  r.eu === undefined ? `IMGT ${r.imgt}` : `EU ${r.eu}`;
