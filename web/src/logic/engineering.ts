import {
  chains,
  engineering,
  type EngineeringId,
  type EngineeringSite,
  type Subclass,
} from "../data/types";

export const engineeringIds = Object.keys(engineering) as EngineeringId[];

export function engineeringId(value: string | null) {
  return engineeringIds.find((id) => id === value) ?? null;
}

export function compatibleEngineering(id: EngineeringId | null, sub: Subclass) {
  return id && engineering[id].sub === sub ? id : null;
}

export function engineeringTarget(id: EngineeringId) {
  const preset = engineering[id];
  const pos = chains.H.findIndex((r) => r.eu === preset.sites[0].eu);
  const domain = chains.H[pos].d;
  const sel = id === "afucosylation" ? "glycan" : domain;
  return { chain: "H", pos, sel, sub: preset.sub } as const;
}

export function siteLabel({ eu, from, to }: EngineeringSite) {
  return from + eu + (to ?? "");
}
