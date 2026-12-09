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
  const noop = () => {};
  const ctx: TraceCanvas = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "round",
    globalAlpha: 1,
    fillRect: noop,
    beginPath: noop,
    moveTo(x) {
      start = x;
    },
    lineTo(x) {
      end = x;
    },
    setLineDash(d) {
      dash = Array.from(d);
    },
    stroke() {
      strokes.push({
        start,
        end,
        dash,
        style: String(this.strokeStyle),
        alpha: this.globalAlpha,
      });
    },
  };
  return { ctx, strokes };
}
