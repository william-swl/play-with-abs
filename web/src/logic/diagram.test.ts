import { expect, test } from "vitest";
import { subclasses } from "../data/types";
import { armDetail, diagram, type Bond, type Diagram } from "./diagram";

const parts = (drawing: Diagram) =>
  drawing.groups.flatMap((group) => group.parts);
const bonds = (drawing: Diagram, id: "ssHH" | "ssHL" | "ssB") =>
  parts(drawing)
    .filter((part) => part.id === id)
    .flatMap((part) => part.shapes)
    .filter((shape): shape is Bond => shape.type === "bond");

test("compression preserves the four hinge lengths in order and retains cysteine rows", () => {
  const [one, two, three, four] = subclasses.map((sub) =>
    diagram(sub, "A", "own"),
  );
  expect(three.hingeExtent).toBeGreaterThan(one.hingeExtent);
  expect(one.hingeExtent).toBeGreaterThan(two.hingeExtent);
  expect(two.hingeExtent).toBeCloseTo(four.hingeExtent, 8);
  expect(three.hingeExtent / one.hingeExtent).toBeLessThan(62 / 15);
  expect([one.hhCount, two.hhCount, three.hhCount, four.hhCount]).toEqual([
    2, 4, 11, 2,
  ]);
  expect(bonds(one, "ssHL")[0].to).toEqual([140, one.cysteineRows[0]]);
  expect(bonds(one, "ssHH").map(({ to }) => to[1])).toEqual(
    one.cysteineRows.slice(1),
  );
  expect(bonds(two, "ssHL")[0].to[1]).toBeLessThan(two.cysteineRows[0]);
});

test("IgG2 A/B and B replace one or two direct arms and upper H–H connections", () => {
  for (const [iso, sides] of [
    ["A", 0],
    ["AB", 1],
    ["B", 2],
  ] as const) {
    const image = diagram("IgG2", iso, "own");
    expect(image.hhCount).toBe(4 - sides);
    expect(bonds(image, "ssHL")).toHaveLength(2 - sides);
    expect(bonds(image, "ssB")).toHaveLength(sides * 2);
    expect(bonds(image, "ssHH").map(({ to }) => to[1])).toEqual(
      image.cysteineRows.slice(sides),
    );
    for (const { to } of bonds(image, "ssB"))
      expect(image.cysteineRows.slice(0, sides)).toContain(to[1]);
  }
});

test("both arms of isoform B use the same hinge rows and mirror each other", () => {
  const image = diagram("IgG2", "B", "own");
  const arms = image.groups.map((group) =>
    group.parts
      .filter((part) => part.id === "ssB")
      .flatMap((part) => part.shapes)
      .filter((shape): shape is Bond => shape.type === "bond"),
  );
  const [left, right] = arms;
  // Each arm: light chain to its own chain at the first row, CH1 to the other chain at the second.
  expect(left.map(({ to }) => to)).toEqual([
    [160, image.cysteineRows[1]],
    [140, image.cysteineRows[0]],
  ]);
  expect(right.map(({ to }) => to)).toEqual([
    [140, image.cysteineRows[1]],
    [160, image.cysteineRows[0]],
  ]);
  // Every upper-hinge cysteine is used exactly once across the two arms.
  const used = [...left, ...right].map(({ to }) => to[1]).sort();
  expect(used).toEqual(
    [image.cysteineRows[0], image.cysteineRows[1]].flatMap((row) => [row, row]),
  );
});

test("IgG4 separates the halves and shows one intrachain loop per half", () => {
  const half = diagram("IgG4", "A", "half");
  expect(half.groups.map((group) => group.offset)).toEqual([-20, 20]);
  expect(half.hhCount).toBe(0);
  expect(bonds(half, "ssHH")).toHaveLength(0);
  expect(
    parts(half)
      .filter((part) => part.id === "ssHH")
      .map((part) => part.shapes[0].type),
  ).toEqual(["loop", "loop"]);
  const exchanged = diagram("IgG4", "A", "swapped");
  expect(exchanged.hhCount).toBe(2);
  expect(
    exchanged.groups[1].parts.some((part) =>
      part.className?.includes("is-other"),
    ),
  ).toBe(true);
  expect(armDetail("half").bonds.map((bond) => bond.type)).toEqual([
    "loop",
    "loop",
  ]);
  expect(armDetail("swapped").bonds.map((bond) => bond.type)).toEqual([
    "bond",
    "bond",
  ]);
});

test("S228P depicts two inter-heavy bonds and marks P228 even from a half-molecule view", () => {
  const stabilized = armDetail("half", true);
  expect(stabilized).toMatchObject({
    xs: [96, 152],
    markY: 65,
    exchanged: false,
  });
  expect(stabilized.labels).toContainEqual(["P228", 65]);
  expect(stabilized.bonds).toHaveLength(2);
  expect(stabilized.bonds.every(({ type }) => type === "bond")).toBe(true);
  expect(armDetail("swapped").labels).toContainEqual(["S228", 65]);
});

test("the afucosylation schematic shows two glycans and marks each core branch", () => {
  const glycans = (drawing: Diagram) =>
    parts(drawing).filter(({ id }) => id === "glycan");
  expect(
    glycans(diagram("IgG1", "A", "own")).map(({ shapes }) =>
      shapes.map(({ type }) => type),
    ),
  ).toEqual([["glycan"], ["glycan"]]);
  expect(
    glycans(diagram("IgG1", "A", "own", true)).map(({ shapes }) =>
      shapes.map(({ type }) => type),
    ),
  ).toEqual([
    ["glycan", "fucose-cut"],
    ["glycan", "fucose-cut"],
  ]);
});
