import { expect, test } from "vitest";
import { chains } from "../data/types";
import { comparisonWindow, readoutNumber } from "./numbering";

test("variable readout shows IMGT and Kabat while constant domains use EU", () => {
  const trp = chains.H.find((r) => r.imgt === "41")!;
  expect(readoutNumber(trp)).toBe("IMGT 41 · Kabat 36");
  expect(readoutNumber(chains.H.find((r) => r.kabat === "100A")!)).toBe(
    "IMGT 111B · Kabat 100A",
  );
  expect(readoutNumber(chains.H.find((r) => r.eu === 297)!)).toBe("EU 297");
});

test("the comparison uses the union of the two boundaries, with two flanking residues", () => {
  const vh = chains.H.filter((r) => r.d === "VH");
  const window = comparisonWindow(vh, "CDR2");
  expect(window[0].kabat).toBe("48");
  expect(window.at(-1)?.kabat).toBe("67");
  expect(window.find((r) => r.imgt === "66")).toMatchObject({
    kabat: "58",
    kabatCdr: "CDR2",
  });
  expect(window.filter((r) => r.cdr === "CDR2")).not.toEqual(
    window.filter((r) => r.kabatCdr === "CDR2"),
  );
});
