import { expect, test } from "vitest";
import { folds } from "../data/types";
import {
  cssToOklab,
  foldColor,
  foldFace,
  mixOklab,
  oklabToRgb,
  washColor,
} from "./color";

test("interpolates an OKLab midpoint before converting to sRGB", () => {
  const dark = cssToOklab("#000");
  const light = cssToOklab("#fff");
  const midpoint = mixOklab(dark, light, 0.5);
  expect(midpoint.l).toBeCloseTo(0.5, 7);
  expect(oklabToRgb(midpoint)).toEqual([99, 99, 99]);
  expect(oklabToRgb(cssToOklab("oklch(76% 0.14 248)"))).toEqual([98, 183, 255]);
});

test("the wash uses the unwalked and ramp colors as its endpoints", () => {
  const unlit = cssToOklab("#ddd");
  const ramp = cssToOklab("#ffa300");
  expect(washColor(unlit, ramp, 0)).toEqual([221, 221, 221]);
  expect(washColor(unlit, ramp, 1)).toEqual([255, 163, 0]);
  expect(washColor(unlit, ramp, 0.4)).not.toEqual(washColor(unlit, ramp, 0.45));
});
test("the fold palette distinguishes deposited faces, loops and invariant anchors", () => {
  const model = folds.VH;
  expect(foldFace(model, 3)).toBe("first");
  expect(foldFace(model, 39)).toBe("second");
  expect(foldFace(model, 26)).toBe("loop");
  expect(model.bond.map((n) => foldColor(model, n))).toEqual(["cys", "cys"]);
  expect(foldColor(model, model.trp)).toBe("trp");
});
