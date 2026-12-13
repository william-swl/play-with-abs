import { expect, test } from "vitest";
import { chains } from "../data/types";
import { createWalkState, walkReducer } from "../state";
import {
  cdrName,
  searchAction,
  searchResidues,
  type SearchHit,
} from "./search";
import { encodeView } from "./url";

// Residue-backed hits carry a location; presets and partner complexes do not.
function location(hit: SearchHit | undefined) {
  if (!hit || !("index" in hit)) throw new Error("hit has no residue");
  return { chain: hit.chain, index: hit.index };
}
const residueAt = (hit: SearchHit | undefined) => {
  const { chain, index } = location(hit);
  return chains[chain][index];
};

test("accepts amino-acid, EU and IMGT queries without exposing model variable-region letters", () => {
  const [glycan] = searchResidues("  n297 ");
  expect(glycan).toMatchObject({ kind: "site", site: "glycan", chain: "H" });
  expect(searchResidues("ＥＵ 297")).toMatchObject([
    { kind: "residue", ...location(glycan) },
  ]);
  const conserved = searchResidues("IMGT 104");
  expect(
    conserved.map((hit) => [location(hit).chain, residueAt(hit).imgt]),
  ).toEqual([
    ["H", "104"],
    ["L", "104"],
  ]);
  expect(searchResidues("IMGT W41")).toEqual([]);
  expect(
    searchResidues("W41").every((hit) => residueAt(hit).eu !== undefined),
  ).toBe(true);
  const insertion = searchResidues("IMGT 111A");
  expect(insertion.map((hit) => residueAt(hit).imgt)).toEqual(["111A"]);
});

test("locates domains and the first modeled residue in a chain-specific CDR", () => {
  const [cdr] = searchResidues("cdr–h3");
  expect(cdr).toMatchObject({ kind: "cdr", cdr: "CDR3", chain: "H" });
  expect(cdrName("H", "CDR3")).toBe("CDR-H3");
  expect(residueAt(cdr).imgt).toBe("105");
  expect(searchResidues("铰链")).toMatchObject([
    { kind: "domain", domain: "hinge", chain: "H" },
  ]);
  expect(searchResidues("CDR3").map((hit) => location(hit).chain)).toEqual([
    "H",
    "L",
  ]);
});

test("offers the partner complex and the curated site for a receptor name", () => {
  for (const [query, id, site, eu] of [
    ["FcRn", "fcrn", "fcrn", 310],
    ["FcγRIIIa", "fcgr3a", "fcgr", 234],
    ["C1q", "c1q", "c1q", 322],
  ] as const) {
    const hits = searchResidues(query);
    expect(hits[0]).toMatchObject({ kind: "partner", id });
    const hit = hits.find((item) => item.kind === "site");
    expect(hit).toMatchObject({ kind: "site", site, chain: "H" });
    expect(residueAt(hit).eu).toBe(eu);
  }
  const [receptor] = searchResidues("Fc gamma receptor");
  expect(receptor).toMatchObject({ kind: "site", site: "fcgr", chain: "H" });
});

test("finds engineering presets by name and by their substitutions", () => {
  expect(searchResidues("LALA")[0]).toMatchObject({
    kind: "engineering",
    id: "lala",
  });
  expect(searchResidues("P329G")[0]).toMatchObject({
    kind: "engineering",
    id: "lala-pg",
  });
  expect(searchResidues("去岩藻糖基化")[0]).toMatchObject({
    kind: "engineering",
    id: "afucosylation",
  });
  expect(searchAction({ kind: "engineering", id: "yte" }, "IgG1")).toEqual({
    type: "engineering",
    eng: "yte",
  });
  expect(searchAction({ kind: "partner", id: "fcrn" }, "IgG1")).toEqual({
    type: "partner",
    partner: "fcrn",
  });
});

test("returns each disulfide connection once", () => {
  const bonds = searchResidues("二硫键");
  expect(bonds).toHaveLength(9);
  expect(
    bonds.filter(
      (hit) =>
        hit.kind === "bond" &&
        hit.chain === "H" &&
        residueAt(hit).bond?.chain === "L",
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
    const hit = searchResidues(query).find((item) => item.kind !== "partner");
    const next = walkReducer(playing, searchAction(hit!, playing.sub));
    expect(next).toMatchObject({ sub: "IgG3", playing: false, sel, depth });
    expect(next.pos).toBe(location(hit).index);
    expect(createWalkState(encodeView(next).toString(), false)).toEqual(next);
  }
});

test("Kabat numbers are found with the scheme name or a chain prefix, keeping insertion labels", () => {
  for (const query of ["ＫＡＢＡＴ 100a", "H100A", "h 100a"]) {
    const [hit] = searchResidues(query);
    expect(hit).toMatchObject({ chain: "H", kind: "residue" });
    expect(residueAt(hit)).toMatchObject({ imgt: "111B", kabat: "100A" });
    expect(searchAction(hit, "IgG1")).toMatchObject({
      type: "pick",
      selection: "jump-residue",
    });
  }
  const [light] = searchResidues("L27");
  expect(light).toMatchObject({ chain: "L", kind: "residue" });
  expect(residueAt(light).kabat).toBe("27");
});
