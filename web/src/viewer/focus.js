// What the camera frames when it zooms in on a domain. The minimum radius keeps some context
// around short segments such as the hinge.
export function domainSphere(list, domain, minimum = 28) {
  const points = list.filter((r) => r.d === domain).map((r) => r.xyz);
  const center = [0, 1, 2].map(
    (k) => points.reduce((sum, p) => sum + p[k], 0) / points.length,
  );
  const reach = Math.max(
    ...points.map((p) => Math.hypot(...p.map((v, k) => v - center[k]))),
  );
  return { center, radius: Math.max(minimum, reach + 4) };
}
