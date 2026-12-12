import type { Domain, Residue } from "../data/types";

export const speeds = [0.5, 1, 2, 4] as const;
export type Speed = (typeof speeds)[number];
export const baseRate = 20;
// The wash blends over one residue, so its front never runs ahead of the cursor.
export const washFeather = 1;

export function advance(
  progress: number,
  ms: number,
  speed: Speed,
  end: number,
) {
  return Math.min(end, progress + (Math.max(0, ms) / 1000) * baseRate * speed);
}

export function washWeight(index: number, progress: number, feather: number) {
  if (index <= progress) return 1;
  if (feather <= 0 || index >= progress + feather) return 0;
  const t = 1 - (index - progress) / feather;
  return t * t * (3 - 2 * t);
}

export function domainStart(residues: Residue[], domain: Domain) {
  return residues.findIndex((residue) => residue.d === domain);
}

export function atEnd(residues: Residue[], position: number) {
  return position >= residues.length - 1;
}
