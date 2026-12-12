import {
  chains,
  folds,
  numberOf,
  type Cdr,
  type FoldDomain,
  type Residue,
} from "../data/types";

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

// Variable domains always read IMGT and Kabat side by side; constant domains read EU.
export function readoutNumber(r: Residue) {
  if (r.eu !== undefined || !r.kabat) return numberOf(r);
  return `${numberOf(r)} · Kabat ${r.kabat}`;
}

export function comparisonWindow(list: Residue[], cdr: Cdr) {
  const inEither = (residue: Residue) =>
    residue.cdr === cdr || residue.kabatCdr === cdr;
  const start = list.findIndex(inEither);
  if (start < 0) return [];
  const end = list.findLastIndex(inEither);
  return list.slice(Math.max(start - 2, 0), end + 3);
}
