import { clampRgb, converter, type Oklab } from "culori";
import type { FoldModel, Point } from "../data/types";

const toOklab = converter("oklab");
const toRgb = converter("rgb");

export function cssToOklab(css: string): Oklab {
  const parsed = toOklab(css);
  if (!parsed) throw new Error(`Invalid viewer color: ${css}`);
  return parsed;
}

export function oklabToRgb(color: Oklab): Point {
  const { r, g, b } = clampRgb(toRgb(color));
  return [r, g, b].map((channel) => Math.round(channel * 255)) as Point;
}

export function mixOklab(from: Oklab, to: Oklab, weight: number): Oklab {
  return {
    mode: "oklab",
    l: from.l + (to.l - from.l) * weight,
    a: from.a + (to.a - from.a) * weight,
    b: from.b + (to.b - from.b) * weight,
  };
}

export function washColor(unlit: Oklab, ramp: Oklab, weight: number): Point {
  return oklabToRgb(mixOklab(unlit, ramp, weight));
}

export function foldFace(model: FoldModel, position: number) {
  const contains = (face: FoldModel["sheets"][number]) =>
    face.some(([start, end]) => start <= position && position <= end);
  if (contains(model.sheets[0])) return "first";
  if (contains(model.sheets[1])) return "second";
  return "loop";
}

export function foldColor(model: FoldModel, position: number) {
  if (model.bond.includes(position)) return "cys";
  if (model.trp === position) return "trp";
  return foldFace(model, position);
}
