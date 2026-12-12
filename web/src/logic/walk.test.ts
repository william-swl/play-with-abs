import { expect, test } from "vitest";
import { chains } from "../data/types";
import {
  advance,
  atEnd,
  domainStart,
  speeds,
  washFeather,
  washWeight,
} from "./walk";

test.each(speeds)(
  "advances uniformly at %sx across a domain boundary and caps at C",
  (speed) => {
    const residues = chains.H;
    const boundary = domainStart(residues, "CH1") - 1;
    const end = residues.length - 1;
    expect(advance(boundary, 125, speed, end)).toBe(boundary + 2.5 * speed);
    expect(advance(0, 500, speed, end)).toBe(10 * speed);
    expect(advance(end - 1, 1000, speed, end)).toBe(end);
    expect(atEnd(residues, boundary)).toBe(false);
    expect(atEnd(residues, end)).toBe(true);
  },
);

test("domainStart finds the first residue of a domain", () => {
  expect(domainStart(chains.H, "VH")).toBe(0);
  expect(domainStart(chains.H, "CH1")).toBe(127);
  expect(domainStart(chains.L, "CL")).toBe(108);
});

test("the wash front stays at the cursor and never runs ahead of it", () => {
  for (const p of [4, 4.25, 4.5, 4.99]) {
    expect(washWeight(Math.floor(p), p, washFeather)).toBe(1);
    // nothing past the residue the cursor is moving towards is coloured
    for (let i = Math.floor(p) + 2; i < 30; i++)
      expect(washWeight(i, p, washFeather)).toBe(0);
  }
  // the next residue fills in as the cursor travels towards it
  expect(washWeight(5, 4, washFeather)).toBe(0);
  expect(washWeight(5, 4.5, washFeather)).toBe(0.5);
  expect(washWeight(5, 4.75, washFeather)).toBeGreaterThan(0.5);
  expect(washWeight(5, 4.9, 0)).toBe(0);
  expect(washWeight(5, 5, 0)).toBe(1);
});
