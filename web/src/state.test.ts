import { expect, test } from "vitest";
import { chains } from "./data/types";
import {
  createWalkState,
  walkReducer as reduce,
  type WalkState,
} from "./state";

const initial = createWalkState("", true);
const play = (state: WalkState) => reduce(state, { type: "play" });

test("switching chains goes to the end; play restarts from N and stops at C", () => {
  const light = reduce(initial, { type: "chain", chain: "L" });
  expect(light.pos).toBe(chains.L.length - 1);
  expect(play(light)).toMatchObject({ pos: 0, playing: true, zoomed: true });
  const nearEnd = { ...play(light), pos: light.pos - 1 };
  expect(reduce(nearEnd, { type: "step" })).toMatchObject({
    pos: light.pos,
    playing: false,
    zoomed: false,
  });
});

test("scrubbing and picking stop playback; K and M map by residue number", () => {
  const walking = play(initial);
  expect(reduce(walking, { type: "scrub", pos: 20 })).toMatchObject({
    pos: 20,
    playing: false,
    zoomed: true,
  });
  for (const [chain, canonical] of [
    ["K", "H"],
    ["M", "L"],
  ] as const) {
    const pos = reduce(walking, { type: "pick", chain, index: 200 });
    const source = chains[chain][200];
    expect(pos).toMatchObject({
      chain: canonical,
      pos: chains[canonical].findIndex((r) => r.n === source.n),
      playing: false,
      zoomed: true,
    });
  }
});

test("disabling follow and resetting exit the zoom without interrupting playback", () => {
  const walking = play(initial);
  expect(reduce(walking, { type: "follow" })).toMatchObject({
    follow: false,
    zoomed: false,
    playing: true,
  });
  expect(reduce(walking, { type: "reset" })).toMatchObject({
    follow: true,
    zoomed: false,
    playing: true,
  });
});

test("selecting a domain moves to the end of that domain", () => {
  const selection = reduce(play(initial), { type: "select", domain: "CL" });
  expect(selection).toMatchObject({
    chain: "L",
    pos: chains.L.length - 1,
    sel: "CL",
    playing: false,
  });
  expect(chains.L[selection.pos].eu).toBe(214);
});

test("subclass, diagram, ruler, structure and playback selections share one state", () => {
  const domain = reduce(play(initial), {
    type: "select",
    part: "CH2",
    sub: "IgG2",
  });
  expect(domain).toMatchObject({
    sub: "IgG2",
    sel: "CH2",
    chain: "H",
    playing: false,
  });
  expect(chains.H[domain.pos].eu).toBe(340);
  expect(reduce(domain, { type: "select", domain: "CL" })).toMatchObject({
    sub: "IgG2",
    sel: "CL",
    chain: "L",
  });
  expect(reduce(domain, { type: "pick", chain: "M", index: 0 })).toMatchObject({
    sub: "IgG2",
    sel: "IgG2",
    chain: "L",
  });
  expect(play(domain)).toMatchObject({
    sub: "IgG2",
    sel: "IgG2",
    playing: true,
  });
  expect(reduce(domain, { type: "select", sub: "IgG3" })).toMatchObject({
    sub: "IgG3",
    sel: "IgG3",
  });
});

test("variants select the relevant card and preserve the other variant preference", () => {
  const ab = reduce(initial, { type: "iso", iso: "AB" });
  expect(ab).toMatchObject({
    sub: "IgG2",
    iso: "AB",
    sel: "ssB",
    playing: false,
  });
  expect(reduce(ab, { type: "iso", iso: "A" })).toMatchObject({
    sub: "IgG2",
    iso: "A",
    sel: "IgG2",
  });
  expect(reduce(ab, { type: "arms", arms: "half" })).toMatchObject({
    sub: "IgG4",
    arms: "half",
    iso: "AB",
    sel: "IgG4",
  });
});

test("choosing a schematic bond locates its corresponding IgG1 position", () => {
  const selected = reduce(initial, {
    type: "select",
    part: "ssHL",
    sub: "IgG2",
  });
  expect(selected).toMatchObject({ sub: "IgG2", sel: "ssHL", chain: "H" });
  expect(chains.H[selected.pos].eu).toBe(131);
  const igg1 = reduce(initial, { type: "select", part: "ssHL", sub: "IgG1" });
  expect(chains.H[igg1.pos].eu).toBe(220);
});

test("selecting a difference site stops playback and locates the EU coordinate on IgG1", () => {
  const walking = play(reduce(initial, { type: "select", sub: "IgG4" }));
  const site = reduce(walking, { type: "select", eu: 409 });
  expect(site).toMatchObject({
    sub: "IgG4",
    chain: "H",
    pos: 418,
    sel: "eu409",
    playing: false,
  });
  expect(chains.H[site.pos].eu).toBe(409);
  expect(reduce(site, { type: "select", eu: 100 })).toEqual(site);
});
