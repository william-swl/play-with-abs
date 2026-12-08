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
