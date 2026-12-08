import type { Chain, Point, Residue } from "../data/types";
import type { ViewerState } from "./viewer";

export type Project = (point: Point) => Point;
export type Colours = { paper: string; n: string; c: string; context: string };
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
type TraceState = Pick<ViewerState, "chain" | "pos" | "domain">;
type TraceOptions = {
  colours: Colours;
  scale: number;
  width: number;
  height: number;
  faded?: boolean;
};
type TraceChains = Partial<Record<Chain, Residue[]>>;

// The "line" display: an alpha-carbon trace drawn on a 2D canvas over the Mol* view, projected with
// the Mol* camera. The walked part is solid with a halo so the path of the chain stays readable.

// project(xyz) -> [x, y, nearness], nearness from 0 (back) to 1 (front)
export function drawTrace(
  ctx: TraceCanvas,
  chains: TraceChains,
  state: TraceState,
  project: Project,
  { colours, scale, width, height, faded }: TraceOptions,
) {
  ctx.fillStyle = colours.paper;
  ctx.fillRect(0, 0, width, height);
  const segments = [];
  for (const [id, list] of Object.entries(chains)) {
    const points = list.map((r) => project(r.xyz));
    for (let i = 1; i < list.length; i++)
      segments.push({
        id,
        list,
        i,
        a: points[i - 1],
        b: points[i],
        gap: list[i].n !== list[i - 1].n + 1,
      });
  }
  segments.sort((p, q) => p.a[2] + p.b[2] - (q.a[2] + q.b[2])); // back to front
  ctx.lineCap = "round";
  for (const s of segments) {
    const active = s.id === state.chain;
    const { list } = s;
    const near = (s.a[2] + s.b[2]) / 2;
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
    ctx.setLineDash(s.gap ? [2, 5] : []); // residues missing from the structure
    if (active) {
      ctx.lineCap = "butt"; // a round cap would bite into the previous segment and look like a gap
      line(colours.paper, w + 3, 1); // halo shows which strand passes in front
      ctx.lineCap = "round";
    }
    const lit = state.domain ? list[s.i].d === state.domain : s.i <= state.pos;
    const ramp = `color-mix(in oklab, ${colours.c} ${((100 * s.i) / (list.length - 1)).toFixed(1)}%, ${colours.n})`;
    if (active) line(ramp, w, lit ? 1 : 0.28);
    else
      line(
        colours.context,
        w,
        (0.45 + 0.35 * near) * (state.domain ? 0.25 : 1) * (faded ? 0.35 : 1),
      );
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

// The residue under the pointer: closest alpha carbon within `reach` pixels, the front one on a tie
export function nearest(
  chains: TraceChains,
  project: Project,
  x: number,
  y: number,
  reach = 12,
) {
  let best: { chain: Chain; i: number; d: number; near: number } | undefined;
  for (const chain of ["H", "K", "L", "M"] as const) {
    const list = chains[chain] ?? [];
    for (const [i, residue] of list.entries()) {
      const [px, py, near] = project(residue.xyz);
      const d = Math.hypot(px - x, py - y);
      if (
        d <= reach &&
        (!best || d < best.d - 2 || (d < best.d + 2 && near > best.near))
      ) {
        best = { chain, i, d, near };
      }
    }
  }
  return best ? { chain: best.chain, i: best.i } : null;
}
