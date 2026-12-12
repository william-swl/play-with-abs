import { expect, test } from "vitest";
import { chains } from "../data/types";
import { createWalkState, walkReducer } from "../state";
import { cdrName, searchAction, searchResidues } from "./search";
import { encodeView } from "./url";

test("accepts amino-acid, EU and IMGT queries without exposing model variable-region letters", () => {
  const [glycan] = searchResidues("  n297 ");
  expect(glycan).toMatchObject({ kind: "site", site: "glycan", chain: "H" });
  expect(searchResidues("ＥＵ 297")).toMatchObject([
    { kind: "residue", chain: "H", index: glycan.index },
  ]);
  const conserved = searchResidues("IMGT 104");
  expect(
    conserved.map(({ chain, index }) => [chain, chains[chain][index].imgt]),
  ).toEqual([
    ["H", "104"],
    ["L", "104"],
  ]);
  expect(searchResidues("IMGT W41")).toEqual([]);
  expect(
    searchResidues("W41").every(
      ({ chain, index }) => chains[chain][index].eu !== undefined,
    ),
  ).toBe(true);
  const insertion = searchResidues("IMGT 111A");
  expect(
    insertion.map(({ chain, index }) => chains[chain][index].imgt),
  ).toEqual(["111A"]);
});

test("locates domains and the first modeled residue in a chain-specific CDR", () => {
  const [cdr] = searchResidues("cdr–h3");
  expect(cdr).toMatchObject({ kind: "cdr", cdr: "CDR3", chain: "H" });
  expect(cdrName("H", "CDR3")).toBe("CDR-H3");
  expect(chains.H[cdr.index].imgt).toBe("105");
  expect(searchResidues("铰链")).toMatchObject([
    { kind: "domain", domain: "hinge", chain: "H" },
  ]);
  expect(searchResidues("CDR3").map(({ chain }) => chain)).toEqual(["H", "L"]);
});

test("returns the curated site representatives and each disulfide connection once", () => {
  for (const [query, site, eu] of [
    ["FcRn", "fcrn", 310],
    ["FcγRIIIa", "fcgr", 234],
    ["Fc gamma receptor", "fcgr", 234],
    ["C1q", "c1q", 322],
  ] as const) {
    const hits = searchResidues(query);
    expect(hits).toMatchObject([{ kind: "site", site, chain: "H" }]);
    expect(chains.H[hits[0].index].eu).toBe(eu);
  }
  const bonds = searchResidues("二硫键");
  expect(bonds).toHaveLength(9);
  expect(
    bonds.filter(
      ({ chain, index }) =>
        chains[chain][index].bond?.chain === "L" && chain === "H",
    ),
  ).toHaveLength(1);
  const c226 = searchResidues("C226");
  expect(c226.map(({ kind }) => kind)).toEqual(["bond", "residue"]);
});

test("shows suggestions on empty input, caps partial matches and handles no result", () => {
  expect(searchResidues("").map(({ kind }) => kind)).toEqual([
    "site",
    "residue",
    "cdr",
    "site",
  ]);
  expect(searchResidues("EU")).toHaveLength(10);
  expect(searchResidues("unmatched")).toEqual([]);
});

test("reuses the select and pick actions and restores the same focused result", () => {
  const start = createWalkState("?sub=IgG3", false);
  const playing = walkReducer(start, { type: "play" });
  for (const [query, sel, depth] of [
    ["N297", "glycan", 45],
    ["CH2", "CH2", 60],
    ["IMGT 104", "jump-residue", 45],
    ["CDR-L3", "jump-cdr", 45],
    ["C226", "jump-ss", 45],
    ["FcRn", "jump-fcrn", 45],
  ] as const) {
    const [hit] = searchResidues(query);
    const next = walkReducer(playing, searchAction(hit, playing.sub));
    expect(next).toMatchObject({ sub: "IgG3", playing: false, sel, depth });
    expect(next.pos).toBe(hit.index);
    expect(createWalkState(encodeView(next).toString(), false)).toEqual(next);
  }
});

test("Kabat numbers are found with the scheme name or a chain prefix, keeping insertion labels", () => {
  for (const query of ["ＫＡＢＡＴ 100a", "H100A", "h 100a"]) {
    const [hit] = searchResidues(query);
    expect(hit).toMatchObject({ chain: "H", kind: "residue" });
    expect(chains.H[hit.index]).toMatchObject({ imgt: "111B", kabat: "100A" });
    expect(searchAction(hit, "IgG1")).toMatchObject({
      type: "pick",
      selection: "jump-residue",
    });
  }
  const [light] = searchResidues("L27");
  expect(light).toMatchObject({ chain: "L", kind: "residue" });
  expect(chains.L[light.index].kabat).toBe("27");
});
