import {
  chains,
  domains,
  engineering,
  numberOf,
  partners,
  type ActiveChain,
  type Cdr,
  type Domain,
  type EngineeringId,
  type PartnerId,
  type Site,
  type Subclass,
} from "../data/types";
import type { Action } from "../state";
import { engineeringIds } from "./engineering";
import { partnerIds } from "./partners";
import { domainStart } from "./walk";

type Location = { chain: ActiveChain; index: number };
export type SearchHit =
  | (Location &
      (
        | { kind: "site"; site: Site }
        | { kind: "domain"; domain: Domain }
        | { kind: "cdr"; cdr: Cdr }
        | { kind: "bond" }
        | { kind: "residue" }
      ))
  | { kind: "engineering"; id: EngineeringId }
  | { kind: "partner"; id: PartnerId };

const representatives = {
  glycan: [
    297,
    "N297",
    "N297 glycan",
    "glycan",
    "glycosylation",
    "糖链",
    "糖基化",
  ],
  fcrn: [310, "FcRn", "FcRn binding", "neonatal Fc receptor", "新生儿 Fc 受体"],
  fcgr: [
    234,
    "FcγR",
    "Fcγ receptor",
    "Fcγ receptor binding",
    "FcγRI",
    "FcγRIIa",
    "FcγRIIb/c",
    "FcγRIIIa",
    "Fcγ 受体",
  ],
  c1q: [322, "C1q", "C1q binding", "complement", "补体"],
} as const satisfies Record<Site, readonly [number, ...string[]]>;

// Names a reader is likely to type for a preset or a partner complex.
const presetAliases: Record<EngineeringId, readonly string[]> = {
  s228p: ["S228P", "IgG4 hinge", "铰链稳定"],
  lala: ["LALA", "L234A", "L235A", "效应沉默"],
  "lala-pg": ["LALA-PG", "P329G", "PG-LALA"],
  yte: ["YTE", "half-life extension", "半衰期延长"],
  ls: ["LS", "FcRn affinity", "FcRn 亲和力"],
  afucosylation: [
    "afucosylation",
    "afucosylated",
    "defucosylation",
    "fucose",
    "core fucose",
    "去岩藻糖基化",
    "岩藻糖",
    "核心岩藻糖",
  ],
};
const partnerAliases: Record<PartnerId, readonly string[]> = {
  fcrn: ["FcRn", "neonatal Fc receptor", "新生儿 Fc 受体"],
  fcgr3a: ["FcγRIIIa", "FcγRIII", "CD16", "ADCC"],
  c1q: ["C1q", "complement", "补体"],
};

export const cdrName = (chain: ActiveChain, cdr: Cdr) =>
  `CDR-${chain}${cdr.slice(-1)}`;

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replaceAll("γ", "gamma")
    .replace(/[\s\p{Dash_Punctuation}−]/gu, "");
}

function entry(hit: SearchHit, aliases: readonly string[]) {
  return { hit, keys: aliases.map(normalize) };
}

const sites = (Object.keys(representatives) as Site[]).flatMap((site) => {
  const [eu, ...aliases] = representatives[site];
  const index = chains.H.findIndex(
    (r) => r.eu === eu && r.sites?.includes(site),
  );
  return index < 0
    ? []
    : [entry({ kind: "site", site, chain: "H", index }, aliases)];
});
const activeChains = ["H", "L"] as const;
const cdrs = ["CDR1", "CDR2", "CDR3"] as const;
const regions = activeChains.flatMap((chain) => [
  ...domains[chain].map((domain) =>
    entry(
      {
        kind: "domain",
        domain,
        chain,
        index: domainStart(chains[chain], domain),
      },
      domain === "hinge" ? [domain, "铰链"] : [domain],
    ),
  ),
  ...cdrs.flatMap((cdr) => {
    const index = chains[chain].findIndex((r) => r.cdr === cdr);
    return index < 0
      ? []
      : [
          entry({ kind: "cdr", cdr, chain, index }, [
            cdrName(chain, cdr),
            cdr,
            "CDR",
          ]),
        ];
  }),
]);
const bonds = activeChains.flatMap((chain) =>
  chains[chain].flatMap((r, index) => {
    const bond = r.bond;
    // The heavy and light chains both export the same inter-chain connection.
    if (!bond || (chain === "L" && bond.chain === "H")) return [];
    return [
      entry({ kind: "bond", chain, index }, [
        "disulfide",
        "disulfide bond",
        "S–S",
        "二硫键",
        `C${r.eu ?? r.imgt}`,
        `C${bond.label.split(" ")[1]}`,
      ]),
    ];
  }),
);
const residues = activeChains.flatMap((chain) =>
  chains[chain].map((r, index) =>
    entry({ kind: "residue", chain, index }, [
      numberOf(r),
      String(r.eu ?? r.imgt),
      ...(r.aa && r.eu !== undefined ? [r.aa + r.eu] : []),
      // Kabat with the scheme name (Kabat 100A) or a chain prefix (H100A, L27)
      ...(r.kabat ? [`Kabat ${r.kabat}`, chain + r.kabat] : []),
    ]),
  ),
);
const index = [...sites, ...bonds, ...regions, ...residues];
const presets = engineeringIds.map((id) =>
  entry({ kind: "engineering", id }, [
    id,
    ...engineering[id].sites.flatMap(({ from, to, eu }) => [
      `${from}${eu}${to ?? ""}`,
      `${from}${eu}`,
    ]),
    ...presetAliases[id],
  ]),
);
const complexes = partnerIds.map((id) =>
  entry({ kind: "partner", id }, [id, partners[id].pdb, ...partnerAliases[id]]),
);
const catalogue = [...presets, ...complexes, ...index];
const suggested = [
  sites.find(({ hit }) => hit.kind === "site" && hit.site === "glycan"),
  residues.find(
    ({ hit, keys }) =>
      hit.kind === "residue" && hit.chain === "H" && keys.includes("imgt104"),
  ),
  regions.find(
    ({ hit }) => hit.kind === "cdr" && hit.chain === "H" && hit.cdr === "CDR3",
  ),
  sites.find(({ hit }) => hit.kind === "site" && hit.site === "fcrn"),
].flatMap((result) => (result ? [result.hit] : []));

export function searchResidues(query: string): SearchHit[] {
  const key = normalize(query);
  if (!key) return suggested;
  const exact = catalogue.filter(({ keys }) => keys.includes(key));
  const matches = exact.length
    ? exact
    : catalogue.filter(({ keys }) =>
        keys.some((alias) => alias.startsWith(key)),
      );
  if (key === "n297") {
    const glycan = matches.find(
      ({ hit }) => hit.kind === "site" && hit.site === "glycan",
    );
    if (glycan) return [glycan.hit];
  }
  return matches.slice(0, 10).map(({ hit }) => hit);
}

export function searchAction(hit: SearchHit, sub: Subclass): Action {
  if (hit.kind === "engineering") return { type: "engineering", eng: hit.id };
  if (hit.kind === "partner") return { type: "partner", partner: hit.id };
  const { chain, index } = hit;
  switch (hit.kind) {
    case "domain":
      return { type: "select", domain: hit.domain };
    case "site":
      return hit.site === "glycan"
        ? { type: "select", part: "glycan", sub }
        : { type: "pick", chain, index, selection: `jump-${hit.site}` };
    case "cdr":
      return { type: "pick", chain, index, selection: "jump-cdr" };
    case "bond":
      return { type: "pick", chain, index, selection: "jump-ss" };
    case "residue":
      return {
        type: "pick",
        chain,
        index,
        selection: "jump-residue",
      };
  }
}
