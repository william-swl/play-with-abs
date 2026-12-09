// An alpha-carbon trace drawn back to front with the same camera and slice as the meshes.
import type { Chain, Domain, Point, Residue } from "../data/types";
import { washWeight } from "../logic/walk";

export type Project = (point: Point) => Point; // screen x, screen y, Å toward camera from target
type TraceCanvas = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "fillRect"
  | "strokeStyle"
  | "lineWidth"
  | "lineCap"
  | "globalAlpha"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "stroke"
  | "setLineDash"
>;
type TraceState = {
  chain: Chain;
  progress: number;
  feather: number;
  domain: Domain | null;
};
type TraceOptions = {
  paper: string;
  context: string;
  colour: (index: number, weight: number) => string;
  width: number;
  height: number;
  scale: number;
  slice: Slice;
  ghost: Chain | null;
};
type TraceChains = Partial<Record<Chain, Residue[]>>;
export type Slice = { back: number; front: number };

export function inSlice(z: number, { back, front }: Slice) {
  return z >= back && z <= front;
}

function clip(
  a: Point,
  b: Point,
  from: Point,
  to: Point,
  slice: Slice,
  project: Project,
) {
  if (Math.max(a[2], b[2]) < slice.back || Math.min(a[2], b[2]) > slice.front)
    return;
  const endpoint = (p: Point) => {
    if (inSlice(p[2], slice)) return p;
    const plane = p[2] < slice.back ? slice.back : slice.front;
    const t = (plane - a[2]) / (b[2] - a[2]);
    return project([
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t,
      from[2] + (to[2] - from[2]) * t,
    ]);
  };
  return [endpoint(a), endpoint(b)];
}

export function drawTrace(
  ctx: TraceCanvas,
  chains: TraceChains,
  state: TraceState,
  project: Project,
  { paper, context, colour, scale, width, height, slice, ghost }: TraceOptions,
) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  const segments = [];
  for (const [id, list] of Object.entries(chains)) {
    const points = list.map((r) => project(r.xyz));
    for (let i = 1; i < list.length; i++) {
      const segment = clip(
        points[i - 1],
        points[i],
        list[i - 1].xyz,
        list[i].xyz,
        slice,
        project,
      );
      if (!segment) continue;
      const [a, b] = segment;
      segments.push({
        id,
        i,
        a,
        b,
        z: (a[2] + b[2]) / 2,
        domain: list[i].d,
        gap: list[i].n !== list[i - 1].n + 1,
      });
    }
  }
  segments.sort((p, q) => p.z - q.z);
  ctx.lineCap = "round";
  for (const s of segments) {
    const active = s.id === state.chain;
    const near = Math.max(
      0,
      Math.min(1, (s.z - slice.back) / (slice.front - slice.back)),
    );
    const w = (active ? 3.6 : 2) * (0.7 + 0.6 * near) * Math.sqrt(scale);
    const line = (style: string, lineWidth: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = style;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(s.a[0], s.a[1]);
      ctx.lineTo(s.b[0], s.b[1]);
      ctx.stroke();
    };
    ctx.setLineDash(s.gap ? [2, 5] : []);
    if (active) {
      const weight = state.domain
        ? Number(s.domain === state.domain)
        : washWeight(s.i, state.progress, state.feather);
      ctx.lineCap = "butt";
      line(paper, w + 3, 1); // The halo keeps overlapping strands readable.
      ctx.lineCap = "round";
      line(colour(s.i, weight), w, 0.78 + 0.22 * near);
    } else {
      line(
        context,
        w,
        (0.45 + 0.35 * near) *
          (state.domain ? 0.55 : 1) *
          (ghost && s.id !== ghost ? 0.35 : 1),
      );
    }
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

// Pick the closest visible alpha carbon, with the front one winning a tie.
export function nearest(
  chains: TraceChains,
  project: Project,
  x: number,
  y: number,
  slice: Slice,
  reach = 12,
) {
  let best: { chain: Chain; i: number; d: number; near: number } | undefined;
  for (const chain of ["H", "K", "L", "M"] as const) {
    for (const [i, residue] of (chains[chain] ?? []).entries()) {
      const [px, py, near] = project(residue.xyz);
      const d = Math.hypot(px - x, py - y);
      if (
        inSlice(near, slice) &&
        d <= reach &&
        (!best || d < best.d - 2 || (d < best.d + 2 && near > best.near))
      ) {
        best = { chain, i, d, near };
      }
    }
  }
  return best ? { chain: best.chain, i: best.i } : null;
}
