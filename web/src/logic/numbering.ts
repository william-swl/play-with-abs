import {
  chains,
  folds,
  numberOf,
  type Cdr,
  type FoldDomain,
  type Numbering,
  type Residue,
} from "../data/types";

export const numberingChoices = ["imgt", "kabat", "both"] as const;
export const foldDomains = Object.keys(folds) as FoldDomain[];
export const cdrs = ["CDR1", "CDR2", "CDR3"] as const;

export function isFoldDomain(value: string | null): value is FoldDomain {
  return foldDomains.some((domain) => domain === value);
}

export function foldTarget(domain: FoldDomain) {
  const { chain, trp } = folds[domain];
  return {
    chain,
    pos: chains[chain].findIndex((r) => r.n === trp),
    sel: domain,
  };
}

export function readoutNumber(r: Residue, num: Numbering) {
  if (r.eu !== undefined || !r.kabat || num === "imgt") return numberOf(r);
  const kabat = `Kabat ${r.kabat}`;
  return num === "both" ? `${numberOf(r)} · ${kabat}` : kabat;
}

export function comparisonWindow(list: Residue[], cdr: Cdr) {
  const inEither = (residue: Residue) =>
    residue.cdr === cdr || residue.kabatCdr === cdr;
  const start = list.findIndex(inEither);
  if (start < 0) return [];
  const end = list.findLastIndex(inEither);
  return list.slice(Math.max(start - 2, 0), end + 3);
}
