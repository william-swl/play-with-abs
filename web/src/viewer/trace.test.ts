import type { Point, Residue } from "../data/types";
import { expect, test } from "vitest";
import { drawTrace, nearest } from "./trace";

const at = (n: number, x: number, z = 0): Residue => ({
  n,
  d: "VH",
  xyz: [x, 0, z],
});
const chains = {
  H: [at(1, 0), at(2, 40), at(4, 80)],
  K: [at(1, 0, 1)],
};
const project = ([x, y, z]: Point): Point => [x, y, z];
const full = { back: -5, front: 5 };

test("picks the closest visible residue and uses depth to break ties", () => {
  expect(nearest(chains, project, 41, 3, full)).toEqual({ chain: "H", i: 1 });
  expect(nearest(chains, project, 0, 0, full)).toEqual({ chain: "K", i: 0 });
  expect(nearest(chains, project, 0, 0, { ...full, front: 0.5 })).toEqual({
    chain: "H",
    i: 0,
  });
  expect(nearest(chains, project, 40, 30, full)).toBeNull();
});

const options = {
  paper: "paper",
  context: "context",
  cursor: "cursor",
  colour: (_index: number, weight: number) => String(weight),
  scale: 1,
  width: 100,
  height: 100,
  slice: full,
  ghost: null,
};
const state = { chain: "H", progress: 0.5, feather: 1, domain: null } as const;

test("the trace uses a fractional wash and leaves structural gaps dashed", () => {
  const { ctx, strokes } = record();
  drawTrace(ctx, chains, state, project, options);
  expect(
    strokes
      .filter((s) => s.style !== "paper")
      .map(({ style, dash }) => [style, dash]),
  ).toEqual([
    ["0.5", []],
    ["0", [2, 5]],
  ]);
});

test("clips both ends of a crossing segment and removes segments outside the slice", () => {
  const { ctx, strokes } = record();
  drawTrace(
    ctx,
    { H: [at(1, 0, -10), at(2, 40, 10), at(3, 80, 12)] },
    state,
    project,
    options,
  );
  expect(
    strokes
      .filter((s) => s.style !== "paper")
      .map(({ start, end }) => [start, end]),
  ).toEqual([[10, 30]]);
});

test("context lines are dimmer in the distance and become translucent during focus", () => {
  const { ctx, strokes } = record();
  const context = {
    K: [at(1, 0, -4), at(2, 40, -4)],
    M: [at(1, 0, 4), at(2, 40, 4)],
  };
  drawTrace(ctx, context, state, project, options);
  expect(strokes[0].alpha).toBeLessThan(strokes[1].alpha);
  drawTrace(ctx, context, state, project, { ...options, ghost: "H" });
  expect(strokes[2].alpha).toBeCloseTo(strokes[0].alpha * 0.35, 8);
});

test("a partner overlay emphasizes both Fc chains and keeps the surface canvas visible", () => {
  const { ctx, strokes } = record();
  let cleared = false;
  ctx.clearRect = () => {
    cleared = true;
  };
  const fc = (n: number, x: number): Residue => ({ ...at(n, x), d: "CH2" });
  drawTrace(
    ctx,
    {
      H: [at(1, 0), at(2, 20), fc(3, 40), fc(4, 60)],
      K: [fc(3, 10), fc(4, 30)],
    },
    state,
    project,
    { ...options, interfaceColor: "fc" },
  );
  expect(cleared).toBe(true);
  expect(strokes.filter(({ style }) => style === "fc")).toHaveLength(3);
  expect(strokes.find(({ style }) => style === "context")?.alpha).toBeLessThan(
    0.25,
  );
});

test("draws a solid outlined cursor at the interpolated 3D point", () => {
  const { ctx, dots } = record();
  const perspective = ([x, y, z]: Point): Point => [x / (5 - z), y, z];
  drawTrace(
    ctx,
    { H: [at(1, 0, -2), at(2, 40, 2)] },
    { ...state, domain: "VH" },
    perspective,
    options,
  );
  expect(dots).toHaveLength(1);
  expect(dots[0]).toMatchObject({
    x: 4,
    y: 0,
    fill: "cursor",
    outline: "paper",
    alpha: 1,
  });
  expect(dots[0].radius).toBeCloseTo(2.88, 8);
  expect(dots[0].outlineWidth).toBeCloseTo(2.5, 8);
});

test.each([
  { progress: 0.9, feather: 0, x: 0 },
  { progress: 1.25, feather: 0, x: 40 },
  { progress: 2, feather: 1, x: 80 },
])(
  "lands on residue x=$x at progress=$progress, feather=$feather",
  ({ progress, feather, x }) => {
    const { ctx, dots } = record();
    drawTrace(ctx, chains, { ...state, progress, feather }, project, options);
    expect(dots.map((dot) => dot.x)).toEqual([x]);
  },
);

test("clips the interpolated cursor independently of its visible segment", () => {
  const { ctx, dots, strokes } = record();
  const crossing = { H: [at(1, 0, -10), at(2, 40, 10)] };
  drawTrace(ctx, crossing, { ...state, progress: 0.875 }, project, options);
  expect(strokes).toHaveLength(2);
  expect(dots).toHaveLength(0);
  drawTrace(ctx, crossing, { ...state, progress: 0.75 }, project, options);
  expect(dots.map((dot) => dot.x)).toEqual([30]);
});

type TraceCanvas = Parameters<typeof drawTrace>[0];
function record() {
  let start = 0;
  let end = 0;
  let dash: number[] = [];
  const strokes: {
    start: number;
    end: number;
    dash: number[];
    style: string;
    alpha: number;
  }[] = [];
  const dots: {
    x: number;
    y: number;
    radius: number;
    fill: string;
    outline: string;
    outlineWidth: number;
    alpha: number;
  }[] = [];
  let dot: (typeof dots)[number] | undefined;
  const noop = () => {};
  const ctx: TraceCanvas = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "round",
    globalAlpha: 1,
    fillRect: noop,
    clearRect: noop,
    beginPath() {
      dot = undefined;
    },
    moveTo(x) {
      start = x;
    },
    lineTo(x) {
      end = x;
    },
    setLineDash(d) {
      dash = Array.from(d);
    },
    arc(x: number, y: number, radius: number) {
      dot = { x, y, radius, fill: "", outline: "", outlineWidth: 0, alpha: 0 };
    },
    fill() {
      if (!dot) throw new Error("Expected a circular path");
      dots.push({
        ...dot,
        fill: String(this.fillStyle),
        alpha: this.globalAlpha,
      });
    },
    stroke() {
      if (dot) {
        dot.outline = String(this.strokeStyle);
        dot.outlineWidth = this.lineWidth;
        return;
      }
      strokes.push({
        start,
        end,
        dash,
        style: String(this.strokeStyle),
        alpha: this.globalAlpha,
      });
    },
  };
  return { ctx, strokes, dots };
}
