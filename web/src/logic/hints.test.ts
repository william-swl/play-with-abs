import { expect, test } from "vitest";
import { chains } from "../data/types";
import { hints, kinds } from "./hints";

test("uses IMGT ranges for CDRs and identifies N297 glycosylation", () => {
  expect(
    hints(
      chains.H.find((r) => r.cdr === "CDR1")!,
      "H",
    )[0],
  ).toMatchObject({
    source: "cdr",
    title: "H-CDR1",
    params: { range: "27–38" },
  });
  const n297 = chains.H.find((r) => r.n === 307)!;
  expect(n297.eu).toBe(297);
  expect(kinds(n297)).toEqual(["fx"]);
  expect(hints(n297, "H")[0]).toMatchObject({ kind: "fx", source: "glycan" });
});

test("reports both cysteines, connection type and unrecorded C229", () => {
  const find = (chain: "H" | "L", eu: number) =>
    hints(
      chains[chain].find((r) => r.eu === eu)!,
      chain,
    ).find((hint) => hint.kind === "ss");
  expect(find("H", 229)).toMatchObject({
    key: "hint.unrecorded",
    params: { from: "EU 229", to: "EU 229", partner: "toHeavy" },
  });
  expect(find("H", 220)?.params).toMatchObject({
    to: "EU 214",
    partner: "toLight",
  });
  expect(find("L", 214)?.params).toMatchObject({
    to: "EU 220",
    partner: "toPartnerHeavy",
  });
  expect(find("L", 134)?.params).toMatchObject({
    to: "EU 194",
    partner: "intra",
  });
});

test("subclass comparisons show substitutions and absent residues on the heavy chain", () => {
  const eu409 = chains.H.find((r) => r.eu === 409)!;
  const eu236 = chains.H.find((r) => r.eu === 236)!;
  expect(hints(eu409, "H", "IgG4")).toContainEqual({
    kind: "diff",
    source: "diff",
    key: "hint.difference",
    params: { reference: "K", sub: "IgG4", residue: "R" },
  });
  expect(hints(eu236, "H", "IgG2").at(-1)).toMatchObject({
    kind: "diff",
    params: { residue: null },
  });
  expect(hints(eu409, "H", "IgG1").some((hint) => hint.kind === "diff")).toBe(
    false,
  );
  expect(hints(eu409, "L", "IgG4").some((hint) => hint.kind === "diff")).toBe(
    false,
  );
});

test("adds the reference motif and source without masking a disulfide or revealing a CDR letter", () => {
  for (const [chain, j, nearCdr2] of [
    ["H", "vhJ", "vhCdr2"],
    ["L", "vlJ", "vlCdr2"],
  ] as const) {
    const at = (imgt: string) => chains[chain].find((r) => r.imgt === imgt)!;
    expect(hints(at("23"), chain).map((hint) => hint.kind)).toEqual([
      "ss",
      "fr",
    ]);
    expect(hints(at("52"), chain)[0]).toMatchObject({
      source: "fr",
      motif: nearCdr2,
    });
    expect(hints(at("89"), chain)[0]).toMatchObject({ motif: "hydrophobic89" });
    expect(hints(at("120"), chain)[0]).toMatchObject({ motif: j });
    expect(at("120").fr).toBeUndefined();
    expect(hints(at("56"), chain).map((hint) => hint.kind)).not.toContain("fr");
  }
});
