import type { Residue } from "../data/types";
import assert from "node:assert/strict";
import { test } from "vitest";
import { domainSphere, residueSphere, slabRadius } from "./focus";

const list: Pick<Residue, "d" | "xyz">[] = [
  { d: "VH", xyz: [0, 0, 0] },
  { d: "VH", xyz: [60, 0, 0] },
  { d: "hinge", xyz: [100, 2, 0] },
];

test("frames the residues of one domain", () => {
  assert.deepEqual(domainSphere(list, "VH"), {
    center: [30, 0, 0],
    radius: 34,
  });
});

test("a short segment keeps the minimum radius", () => {
  assert.deepEqual(domainSphere(list, "hinge"), {
    center: [100, 2, 0],
    radius: 28,
  });
});

test("centers a residue slab on the selected alpha carbon", () => {
  assert.deepEqual(residueSphere(list, 1), { center: [60, 0, 0], radius: 16 });
});

test("depth opens a symmetric slice up to the full scene extent", () => {
  assert.equal(slabRadius(100, 16, 15), 4);
  assert.equal(slabRadius(100, 16, 100), 100);
  const automatic = slabRadius(100, 16, 45);
  assert.ok(Math.abs(automatic - 15.9585) < 0.001);
  assert.ok(automatic < slabRadius(100, 28, 60));
});
