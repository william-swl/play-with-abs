import type { Chain, Domain, Point, Residue } from "../data/types";

export type FocusTarget =
  { domain: Domain } | { chain: Chain; focusPos: number };
export const domainDepth = 60;
export const residueDepth = 45;
export const minDepth = 15;
export const fullDepth = 100;

// What the camera frames when it zooms in on a domain. The minimum radius keeps some context
// around short segments such as the hinge.
export function domainSphere(
  list: Pick<Residue, "d" | "xyz">[],
  domain: Domain,
  minimum = 28,
) {
  const points = list.filter((r) => r.d === domain).map((r) => r.xyz);
  const mean = (axis: number) =>
    points.reduce((sum, p) => sum + p[axis], 0) / points.length;
  const center: Point = [mean(0), mean(1), mean(2)];
  const reach = Math.max(
    ...points.map((p) => Math.hypot(...p.map((v, k) => v - center[k]))),
  );
  return { center, radius: Math.max(minimum, reach + 4) };
}

export function residueSphere(list: Pick<Residue, "xyz">[], pos: number) {
  return { center: list[pos].xyz, radius: 16 };
}

export function slabRadius(
  sceneRadius: number,
  focusRadius: number,
  depth: number,
) {
  const t = (depth - minDepth) / (fullDepth - minDepth);
  const minimum = Math.min(sceneRadius, Math.max(4, focusRadius * 0.25));
  // Keep the focused neighborhood intact at the automatic depth, with finer manual slicing below it.
  return minimum + (sceneRadius - minimum) * t ** 2;
}
