type HeavyChain = "H" | "K";
type LightChain = "L" | "M";
type Chain = HeavyChain | LightChain;
type Subclass = "IgG1" | "IgG2" | "IgG3" | "IgG4";

interface Residue {
  n: number;
  d: string;
  xyz: number[];
  eu?: number;
  imgt?: string;
  aa?: string;
  cdr?: string;
  sites?: string[];
  bond?: { chain: string; n: number; label: string; intra: boolean };
}

export interface IggData {
  chains: Record<Chain, Residue[]>;
  hinge: Record<Subclass, string>;
  diff: { eu: number; aa: (string | null)[] }[];
  cl: { kappa: string; lambda: string };
}
