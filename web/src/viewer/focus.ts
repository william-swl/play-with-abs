import type { Domain, Point, Residue } from "../data/types";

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
