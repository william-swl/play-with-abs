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
  expect(play(light)).toMatchObject({
    pos: 0,
    playing: true,
    focus: { domain: "VL" },
    depth: 60,
  });
  const nearEnd = { ...play(light), pos: light.pos - 1 };
  expect(reduce(nearEnd, { type: "step", pos: light.pos })).toMatchObject({
    pos: light.pos,
    playing: false,
    focus: null,
    depth: 100,
  });
});

test("scrubbing and picking stop playback; K and M map by residue number", () => {
  const walking = play(initial);
  expect(reduce(walking, { type: "scrub", pos: 20 })).toMatchObject({
    pos: 20,
    playing: false,
    focus: { domain: "VH" },
    depth: 60,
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
      focus: { chain, focusPos: 200 },
      depth: 45,
    });
  }
});

test("disabling follow and resetting exit the zoom without interrupting playback", () => {
  const walking = play(initial);
  expect(reduce(walking, { type: "follow" })).toMatchObject({
    follow: false,
    focus: null,
    depth: 100,
    playing: true,
  });
  expect(reduce(walking, { type: "reset" })).toMatchObject({
    follow: true,
    focus: null,
    depth: 100,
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
    focus: { domain: "CL" },
    depth: 60,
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
    focus: { chain: "H", focusPos: 418 },
    depth: 45,
  });
  expect(chains.H[site.pos].eu).toBe(409);
  expect(reduce(site, { type: "select", eu: 100 })).toEqual(site);
});

test("manual depth is clamped and survives playback domain transitions", () => {
  const walking = play(createWalkState("", true, 2));
  const narrowed = reduce(walking, { type: "depth", depth: 5 });
  const next = reduce(narrowed, { type: "step", pos: 128 });
  expect(next).toMatchObject({
    pos: 128,
    depth: 15,
    speed: 2,
    focus: { domain: "CH1" },
  });
  expect(reduce(next, { type: "speed", speed: 4 })).toMatchObject({
    speed: 4,
    playing: true,
  });
});

test("explicit selection focuses even when follow is disabled", () => {
  const start = createWalkState("", false);
  const focused = reduce(start, { type: "pick", chain: "K", index: 4 });
  expect(focused).toMatchObject({
    depth: 45,
    focus: { chain: "K", focusPos: 4 },
  });
  expect(reduce(focused, { type: "reset" })).toMatchObject({
    depth: 100,
    focus: null,
  });
});

test("moving the cursor clears a referenced search annotation", () => {
  const selected = createWalkState("?chain=H&pos=320&sel=jump-fcrn", true);
  expect(selected.sel).toBe("jump-fcrn");
  const next = reduce(selected, { type: "scrub", pos: selected.pos + 1 });
  expect(next.sel).toBe("IgG1");
  expect(next.focus).toEqual({ chain: "H", focusPos: next.pos });
});

test("engineering selects a focus and prevents exchange only while S228P is active", () => {
  const half = reduce(initial, { type: "arms", arms: "half" });
  const locked = reduce(play(half), { type: "engineering", eng: "s228p" });
  expect(locked).toMatchObject({
    eng: "s228p",
    sub: "IgG4",
    arms: "own",
    playing: false,
    focus: { domain: "hinge" },
    depth: 60,
  });
  expect(chains.H[locked.pos].eu).toBe(228);
  expect(reduce(locked, { type: "arms", arms: "half" })).toBe(locked);
  const natural = reduce(locked, { type: "engineering", eng: null });
  expect(natural).toMatchObject({
    sub: "IgG4",
    eng: null,
    depth: 100,
    focus: null,
  });
  expect(reduce(natural, { type: "arms", arms: "half" }).arms).toBe("half");
});

test("presets clear on incompatible subclass changes and the glycan focuses EU N297", () => {
  const lowFucose = reduce(initial, {
    type: "engineering",
    eng: "afucosylation",
  });
  expect(lowFucose).toMatchObject({
    sub: "IgG1",
    eng: "afucosylation",
    chain: "H",
    sel: "glycan",
    focus: { chain: "H", focusPos: lowFucose.pos },
    depth: 45,
  });
  expect(chains.H[lowFucose.pos].eu).toBe(297);
  expect(reduce(lowFucose, { type: "select", domain: "VH" }).eng).toBe(
    "afucosylation",
  );
  expect(reduce(lowFucose, { type: "select", sub: "IgG3" }).eng).toBeNull();
  expect(
    reduce(lowFucose, { type: "select", part: "CH2", sub: "IgG2" }).eng,
  ).toBeNull();
  expect(reduce(lowFucose, { type: "iso", iso: "B" }).eng).toBeNull();
});

test("fold focus stays on its domain when a matching residue is picked", () => {
  const inspected = reduce(play(initial), { type: "fold", domain: "VH" });
  expect(inspected).toMatchObject({
    fold: "VH",
    sel: "VH",
    chain: "H",
    depth: 60,
    playing: false,
    focus: { domain: "VH" },
  });
  expect(chains.H[inspected.pos].imgt).toBe("41");
  const index = chains.H.findIndex((r) => r.imgt === "104");
  const picked = reduce(inspected, {
    type: "pick",
    chain: "H",
    index,
    selection: "jump-residue",
    num: "both",
  });
  expect(picked).toMatchObject({
    fold: "VH",
    pos: index,
    depth: 60,
    num: "both",
    focus: { domain: "VH" },
  });
  expect(reduce(picked, { type: "select", domain: "CH2" }).fold).toBe("CH2");
  expect(reduce(picked, { type: "display", rep: "surface" }).fold).toBeNull();
  expect(reduce(picked, { type: "engineering", eng: "yte" }).fold).toBeNull();
  expect(
    reduce(picked, { type: "pick", chain: "L", index: 0 }).fold,
  ).toBeNull();
});

test("a partner selects the IgG1 Fc, keeps its landmarks in view and stacks with an IgG1 preset", () => {
  const initial = createWalkState("?eng=s228p", true);
  const overlay = reduce(initial, { type: "partner", partner: "fcgr3a" });
  expect(overlay).toMatchObject({
    sub: "IgG1",
    partner: "fcgr3a",
    eng: null,
    fold: null,
    chain: "H",
    focus: null,
    depth: 100,
  });
  expect(chains.H[overlay.pos].eu).toBe(234);
  const marked = reduce(overlay, { type: "partner-site", eu: 297 });
  expect(chains.H[marked.pos].eu).toBe(297);
  const engineered = reduce(marked, { type: "engineering", eng: "lala" });
  expect(engineered).toMatchObject({
    eng: "lala",
    partner: "fcgr3a",
    pos: marked.pos,
  });
  expect(
    reduce(engineered, { type: "fold", domain: "CH2" }).partner,
  ).toBeNull();
  expect(
    reduce(engineered, { type: "select", sub: "IgG2" }).partner,
  ).toBeNull();
});
