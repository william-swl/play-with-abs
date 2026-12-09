import { expect, test } from "vitest";
import { chains } from "../data/types";
import { advance, atEnd, domainEnd, speeds, washWeight } from "./walk";

test.each(speeds)(
  "advances uniformly at %sx across a domain boundary and caps at C",
  (speed) => {
    const residues = chains.H;
    const boundary = domainEnd(residues, "VH");
    const end = residues.length - 1;
    expect(advance(boundary, 125, speed, end)).toBe(boundary + 2.5 * speed);
    expect(advance(0, 500, speed, end)).toBe(10 * speed);
    expect(advance(end - 1, 1000, speed, end)).toBe(end);
    expect(atEnd(residues, boundary)).toBe(false);
    expect(atEnd(residues, end)).toBe(true);
  },
);

test("the wash front moves smoothly and reduced motion has a hard edge", () => {
  expect(washWeight(4, 4, 12)).toBe(1);
  expect(washWeight(10, 4, 12)).toBe(0.5);
  expect(washWeight(10, 4.5, 12)).toBeGreaterThan(0.5);
  expect(washWeight(16, 4, 12)).toBe(0);
  expect(washWeight(5, 4.9, 0)).toBe(0);
  expect(washWeight(5, 5, 0)).toBe(1);
});
