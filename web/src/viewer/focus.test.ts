import type { Residue } from "../data/types";
import assert from "node:assert/strict";
import { test } from "vitest";
import { domainSphere } from "./focus";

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
