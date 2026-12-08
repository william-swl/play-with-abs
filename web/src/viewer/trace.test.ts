import type { Domain, Point, Residue } from "../data/types";
import assert from "node:assert/strict";
import { test } from "vitest";
import { drawTrace, nearest } from "./trace";

const at = (n: number, x: number, z = 0, d: Domain = "VH"): Residue => ({
  n,
  d,
  xyz: [x, 0, z],
});
const chains = {
  H: [at(1, 0), at(2, 40), at(4, 80, 0, "CH1")],
  K: [at(1, 0, 1)],
};
const project = ([x, y, z]: Point): Point => [x, y, z]; // z is the nearness

test("pick takes the closest residue, the front one when they overlap", () => {
  assert.deepEqual(nearest(chains, project, 41, 3), { chain: "H", i: 1 });
  assert.deepEqual(nearest(chains, project, 0, 0), { chain: "K", i: 0 });
  assert.equal(nearest(chains, project, 40, 30), null);
});

test("walked segments are solid, unwalked faded, gaps dashed", () => {
  const strokes: {
    alpha: number;
    style: string | CanvasGradient | CanvasPattern;
    dash: number[];
  }[] = [];
  let dash: number[] = [];
  const ctx = traceContext((ctx) => {
    strokes.push({ alpha: ctx.globalAlpha, style: ctx.strokeStyle, dash });
  });
  ctx.setLineDash = (d) => {
    dash = [...d];
  };
  const colours = { paper: "paper", n: "n", c: "c", context: "context" };
  drawTrace(ctx, chains, { chain: "H", pos: 1, domain: null }, project, {
    colours,
    scale: 1,
    width: 1,
    height: 1,
  });
  const ramp = strokes.filter((s) => s.style !== "paper");
  assert.deepEqual(
    ramp.map((s) => s.alpha),
    [1, 0.28],
  );
  assert.deepEqual(
    ramp.map((s) => s.dash.length),
    [0, 2],
  );
});

test("zoomed in, the other chains are drawn see-through", () => {
  const alphas = (faded: boolean) => {
    const out: number[] = [];
    const ctx = traceContext((ctx) => {
      if (ctx.strokeStyle === "context") out.push(ctx.globalAlpha);
    });
    const colours = { paper: "paper", n: "n", c: "c", context: "context" };
    const two = { H: chains.H, K: [at(1, 0), at(2, 40)] };
    drawTrace(ctx, two, { chain: "H", pos: 1, domain: null }, project, {
      colours,
      scale: 1,
      width: 1,
      height: 1,
      faded,
    });
    return out[0];
  };
  assert.ok(Math.abs(alphas(true) - 0.35 * alphas(false)) < 1e-9);
});

type TraceCanvas = Parameters<typeof drawTrace>[0];
function traceContext(onStroke: (canvas: TraceCanvas) => void): TraceCanvas {
  const noop = () => {};
  return {
    fillStyle: "",
    fillRect: noop,
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "round",
    globalAlpha: 1,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    setLineDash: noop,
    stroke() {
      onStroke(this);
    },
  };
}
