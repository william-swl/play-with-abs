import type { Domain, Residue } from "../data/types";

export function dwell(residue: Residue) {
  return residue.bond || residue.sites?.length ? 900 : residue.cdr ? 160 : 50;
}

export function delay(
  previous: Residue | undefined,
  next: Residue,
  zoomed: boolean,
) {
  return Math.max(dwell(next), zoomed && previous?.d !== next.d ? 800 : 0);
}

export function domainEnd(residues: Residue[], domain: Domain) {
  return residues.findLastIndex((residue) => residue.d === domain);
}

export function atEnd(residues: Residue[], position: number) {
  return position >= residues.length - 1;
}
