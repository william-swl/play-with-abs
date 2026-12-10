import { chains, partners, type PartnerId } from "../data/types";

export const partnerIds = Object.keys(partners) as PartnerId[];

export function partnerId(value: string | null) {
  return partnerIds.find((id) => id === value) ?? null;
}

export function partnerPosition(eu: number) {
  return chains.H.findIndex((r) => r.eu === eu);
}

export function partnerLandmarks(id: PartnerId) {
  return partners[id].landmarks.map(({ chain, eu }) => ({
    chain,
    residue: chains[chain].find((r) => r.eu === eu)!,
  }));
}
