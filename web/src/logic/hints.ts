import {
  numberOf,
  diff,
  subclasses,
  type Subclass,
  type ActiveChain,
  type Residue,
  type Site,
  type Motif,
} from "../data/types";

export const lanes = ["cdr", "ss", "fcrn", "fx", "fr"] as const;
type Kind = (typeof lanes)[number];
type Partner = "intra" | "toLight" | "toHeavy" | "toPartnerHeavy";
const cdrRanges = { CDR1: "27–38", CDR2: "56–65", CDR3: "105–117" };
const siteKind = (site: Site) => (site === "fcrn" ? "fcrn" : "fx");

type Hint =
  | {
      kind: "fr";
      source: "fr";
      motif: Motif;
      key: `hint.fr.motifs.${Motif}.body`;
    }
  | {
      kind: "cdr";
      source: "cdr";
      title: string;
      key: "hint.cdr";
      params: { range: string };
    }
  | {
      kind: "ss";
      source: "ss";
      key: "hint.bond" | "hint.unrecorded";
      params: { from: string; to: string; partner: Partner };
    }
  | {
      kind: "fcrn" | "fx";
      source: Site;
      key: `hint.${Site}.body`;
      params?: undefined;
    }
  | {
      kind: "diff";
      source: "diff";
      key: "hint.difference";
      params: { reference: string; sub: Subclass; residue: string | null };
    };

export function kinds(residue: Residue): Kind[] {
  const out = new Set<Kind>();
  if (residue.cdr) out.add("cdr");
  if (residue.bond) out.add("ss");
  if (residue.motif) out.add("fr");
  for (const site of residue.sites ?? []) out.add(siteKind(site));
  return [...out];
}

export function hints(
  residue: Residue,
  chain: ActiveChain,
  sub: Subclass = "IgG1",
): Hint[] {
  const out: Hint[] = [];
  if (residue.cdr) {
    out.push({
      kind: "cdr",
      source: "cdr",
      title: `${chain}-${residue.cdr}`,
      key: "hint.cdr",
      params: { range: cdrRanges[residue.cdr] },
    });
  }
  const bond = residue.bond;
  if (bond) {
    const partner = bond.intra
      ? "intra"
      : chain === "L"
        ? "toPartnerHeavy"
        : bond.chain === "L" || bond.chain === "M"
          ? "toLight"
          : "toHeavy";
    out.push({
      kind: "ss",
      source: "ss",
      key:
        chain === "H" && residue.eu === 229 ? "hint.unrecorded" : "hint.bond",
      params: { from: numberOf(residue), to: bond.label, partner },
    });
  }
  for (const site of residue.sites ?? []) {
    out.push({ kind: siteKind(site), source: site, key: `hint.${site}.body` });
  }
  if (residue.motif) {
    out.push({
      kind: "fr",
      source: "fr",
      motif: residue.motif,
      key: `hint.fr.motifs.${residue.motif}.body`,
    });
  }
  if (chain === "H" && sub !== "IgG1") {
    const site = diff.find((d) => d.eu === residue.eu);
    if (site) {
      const [reference] = site.aa;
      const current = site.aa[subclasses.indexOf(sub)];
      if (reference && current !== reference) {
        out.push({
          kind: "diff",
          source: "diff",
          key: "hint.difference",
          params: { reference, sub, residue: current === "-" ? null : current },
        });
      }
    }
  }
  return out;
}
