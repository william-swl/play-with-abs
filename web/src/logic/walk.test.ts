import { expect, test } from "vitest";
import { chains } from "../data/types";
import { atEnd, delay, domainEnd, dwell } from "./walk";

test("walk dwells on IgG1 binding and disulfide sites, then on CDRs", () => {
  expect(dwell(chains.H.find((r) => r.eu === 297)!)).toBe(900);
  expect(dwell(chains.H.find((r) => r.eu === 220)!)).toBe(900);
  expect(dwell(chains.H.find((r) => r.cdr && !r.bond)!)).toBe(160);
  expect(dwell(chains.H[0])).toBe(50);
});

test("waits for a moving camera without cutting a longer site dwell short", () => {
  const residues = chains.H;
  const next = domainEnd(residues, "VH") + 1;
  expect(delay(residues[next - 1], residues[next], true)).toBe(800);
  expect(delay(residues[next - 1], residues[next], false)).toBe(50);
  expect(
    delay(
      undefined,
      residues.find((r) => r.eu === 297)!,
      true,
    ),
  ).toBe(900);
  expect(atEnd(residues, residues.length - 1)).toBe(true);
  expect(atEnd(residues, next)).toBe(false);
});
