import { expect, test } from "vitest";
import { chains } from "../data/types";
import { comparisonWindow, readoutNumber } from "./numbering";

test("variable readout switches scheme while constant domains use EU", () => {
  const trp = chains.H.find((r) => r.imgt === "41")!;
  expect(readoutNumber(trp, "imgt")).toBe("IMGT 41");
  expect(readoutNumber(trp, "kabat")).toBe("Kabat 36");
  expect(readoutNumber(trp, "both")).toBe("IMGT 41 · Kabat 36");
  expect(
    readoutNumber(
      chains.H.find((r) => r.eu === 297)!,
      "both",
    ),
  ).toBe("EU 297");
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
