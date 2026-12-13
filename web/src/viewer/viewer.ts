// Three displays share the Mol* camera. Cartoon and surface geometry are built once.
import { PluginContext } from "molstar/lib/mol-plugin/context";
import { DefaultPluginSpec } from "molstar/lib/mol-plugin/spec";
import { setSubtreeVisibility } from "molstar/lib/mol-plugin/behavior/static/state";
import {
  StructureElement,
  StructureProperties as P,
  StructureSelection,
} from "molstar/lib/mol-model/structure";
import {
  clearStructureTransparency,
  setStructureTransparency,
} from "molstar/lib/mol-plugin-state/helpers/structure-transparency";
import { MolScriptBuilder as MS } from "molstar/lib/mol-script/language/builder";
import { Script } from "molstar/lib/mol-script/script";
import { ColorThemeCategory } from "molstar/lib/mol-theme/color/categories";
import { ParamDefinition as PD } from "molstar/lib/mol-util/param-definition";
import { Color } from "molstar/lib/mol-util/color";
import { Vec3, Vec4 } from "molstar/lib/mol-math/linear-algebra";
import type { ColorTheme } from "molstar/lib/mol-theme/color";
import { SyncRuntimeContext } from "molstar/lib/mol-task/execution/synchronous";
import { SsaoParams } from "molstar/lib/mol-canvas3d/passes/ssao";
import { FxaaParams } from "molstar/lib/mol-canvas3d/passes/fxaa";
import type { StructureRepresentationProps } from "molstar/lib/mol-plugin-state/helpers/structure-representation-params";
import {
  chains,
  engineering,
  folds,
  partners,
  type ActiveChain,
  type Chain,
  type Display,
  type Domain,
  type EngineeringId,
  type FoldDomain,
  type Point,
  type PartnerId,
  type Residue,
} from "../data/types";
import { siteLabel } from "../logic/engineering";
import type { ImageSource } from "../logic/export";
import { partnerLandmarks } from "../logic/partners";
import { washFeather, washWeight } from "../logic/walk";
import {
  cssToOklab,
  foldColor,
  foldFace,
  mixOklab,
  oklabToRgb,
  washColor,
} from "./color";
import {
  domainSphere,
  fullDepth,
  residueSphere,
  slabRadius,
  type FocusTarget,
} from "./focus";
import { drawTrace, inSlice, nearest, type Project } from "./trace";
import { createPartnerLayer } from "./partners";

export interface ViewerState {
  chain: ActiveChain;
  pos: number;
  domain: Domain | null;
  rep: Display;
  mode: "light" | "dark";
  focus: FocusTarget | null;
  eng: EngineeringId | null;
  fold: FoldDomain | null;
  partner: PartnerId | null;
}
type OnPick = (chain: Chain, index: number) => void;

const color = (c: Point) => Color.fromRgb(...c);
const cssRgb = (c: Point) => `rgb(${c.join(" ")})`;
const cameraHelper = { axes: { name: "off" as const, params: {} } };
// Keep the selected chain and its attached glycan opaque during focus.
const OPAQUE = { H: ["H", "A"], K: ["K", "B"], L: ["L"], M: ["M"] };

export async function createViewer(
  host: HTMLDivElement,
  cif: string,
  onPick: OnPick,
  onGlycan: () => void,
) {
  const spec = DefaultPluginSpec();
  spec.behaviors = []; // no click-to-focus: it would draw side chains and move the camera
  const plugin = new PluginContext(spec);
  const listeners = new AbortController();
  const resize = new ResizeObserver(() => plugin.handleResize());
  function dispose() {
    if (listeners.signal.aborted) return;
    resize.disconnect();
    listeners.abort();
    plugin.dispose();
  }

  try {
    return await initViewer(
      host,
      cif,
      onPick,
      onGlycan,
      plugin,
      listeners.signal,
      resize,
      dispose,
    );
  } catch (error) {
    dispose();
    throw error;
  }
}

async function initViewer(
  host: HTMLDivElement,
  cif: string,
  onPick: OnPick,
  onGlycan: () => void,
  plugin: PluginContext,
  signal: AbortSignal,
  resize: ResizeObserver,
  dispose: () => void,
) {
  const canvas = host.querySelector<HTMLCanvasElement>("canvas.structure")!;
  const layer = host.querySelector<HTMLDivElement>(".marks")!;
  const trace = host.querySelector<HTMLCanvasElement>("canvas.trace")!;
  const context = trace.getContext("2d");
  if (!context) throw new Error("Canvas 2D unavailable");
  const ink = context;
  await plugin.init();
  await Promise.all([
    plugin.initViewerAsync(canvas, host),
    plugin.canvas3dInitialized,
  ]);

  if (!plugin.canvas3d) throw new Error("WebGL unavailable");
  const canvas3d = plugin.canvas3d;
  const index = new Map<Chain, Map<number, number>>();
  for (const chain of ["H", "K", "L", "M"] as const) {
    index.set(chain, new Map(chains[chain].map((r, i) => [r.n, i])));
  }
  let state: ViewerState = {
    chain: "H",
    pos: 0,
    domain: null,
    rep: "cartoon",
    mode: document.documentElement.dataset.mode === "light" ? "light" : "dark",
    focus: null,
    eng: null,
    fold: null,
    partner: null,
  };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const feather = () => (motion.matches ? 0 : washFeather);
  let progress = state.pos;
  let ghost: Chain | null = null;
  let isolated: FoldDomain | null = null;
  let interfaceView = false;
  let paint: (chain: Chain | null, index: number) => Color;
  let colors: ReturnType<typeof palette>;

  function palette() {
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => css.getPropertyValue(name).trim();
    const get = (name: string) => cssToOklab(token(name));
    const n = get("--color-3d-n");
    const c = get("--color-3d-c");
    const unlit = get("--color-3d-unlit");
    const context = get("--color-3d-context");
    const paper = get("--color-paper");
    const sugar = color(oklabToRgb(get("--color-3d-sugar")));
    const white = Color(0xffffff);
    canvas3d.setProps({
      cameraFog: { name: "off", params: {} },
      cameraClipping: { far: true },
      renderer: {
        backgroundColor: color(oklabToRgb(paper)),
        ambientIntensity: 0.77,
        exposure: 0.95,
        light: [
          { inclination: 143, azimuth: 315, color: white, intensity: 0.48 },
          {
            inclination: 125,
            azimuth: 100,
            color: Color(0xe7f2ff),
            intensity: 0.22,
          },
        ],
      },
      postprocessing: {
        occlusion: {
          name: "on",
          params: {
            ...PD.getDefaultValues(SsaoParams),
            color: color(
              oklabToRgb(mixOklab(paper, get("--color-muted"), 0.24)),
            ),
            samples: 12,
            radius: 3.5,
            bias: 1.1,
            resolutionScale: 0.5,
          },
        },
        // No silhouette outline: it read as a dirty grey edge on cartoon and surface.
        outline: { name: "off", params: {} },
        bloom: { name: "off", params: {} },
      },
    });
    const ramps = Object.fromEntries(
      Object.entries(chains).map(([id, residues]) => [
        id,
        residues.map((_, i) => {
          const lab = mixOklab(n, c, i / (residues.length - 1));
          return { lab, rgb: oklabToRgb(lab) };
        }),
      ]),
    );
    const unwalked = oklabToRgb(unlit);
    return {
      context: oklabToRgb(context),
      paper: token("--color-paper"),
      cursor: token("--color-3d-cursor"),
      cursorMesh: color(oklabToRgb(get("--color-3d-cursor"))),
      engineering: color(oklabToRgb(get("--color-accent"))),
      partner: color(oklabToRgb(get("--color-fcrn"))),
      partnerFc: oklabToRgb(get("--color-n")),
      fold: {
        first: oklabToRgb(get("--color-n")),
        second: oklabToRgb(get("--color-c")),
        loop: unwalked,
        cys: oklabToRgb(get("--color-ss")),
        trp: oklabToRgb(get("--color-accent")),
      },
      sugar,
      walk: (chain: Chain, i: number, weight: number) => {
        const ramp = ramps[chain][i];
        if (weight === 0) return unwalked;
        if (weight === 1) return ramp.rgb;
        return washColor(unlit, ramp.lab, weight);
      },
    };
  }

  const activeChain = () =>
    state.focus && "focusPos" in state.focus ? state.focus.chain : state.chain;
  const residueFocus = () =>
    state.focus && "focusPos" in state.focus ? state.focus.focusPos : null;
  const activePosition = () => residueFocus() ?? state.pos;
  const activeProgress = () => residueFocus() ?? progress;
  function preparePaint() {
    const active = activeChain();
    const cursor = activeProgress();
    const position = activePosition();
    const width = feather();
    const model = state.fold ? folds[state.fold] : null;
    const activeColors = chains[active].map((r, i) => {
      if (model && r.d === state.fold) {
        const role = foldColor(model, r.n);
        return i === position && role !== "trp" && role !== "cys"
          ? colors.cursorMesh
          : color(colors.fold[role]);
      }
      if (i === position) return colors.cursorMesh;
      const weight = state.domain
        ? Number(r.d === state.domain)
        : washWeight(i, cursor, width);
      return color(colors.walk(active, i, weight));
    });
    const context = color(colors.context);
    const sugar =
      state.eng === "afucosylation" ? colors.engineering : colors.sugar;
    const sites = new Set(
      state.eng ? engineering[state.eng].sites.map(({ eu }) => eu) : [],
    );
    const landmarks = state.partner
      ? new Set(
          partnerLandmarks(state.partner).map(
            ({ chain, residue }) => chain + residue.n,
          ),
        )
      : null;
    paint = (chain, i) => {
      if (chain === null) return sugar;
      const eu = chains[chain][i].eu;
      // An engineered Fc carries the substitution on both heavy chains.
      if ((chain === "H" || chain === "K") && eu !== undefined && sites.has(eu))
        return colors.engineering;
      if (landmarks) {
        if (landmarks.has(chain + chains[chain][i].n)) return colors.partner;
        return (chain === "H" || chain === "K") && (eu ?? 0) >= 231
          ? color(colors.partnerFc)
          : context;
      }
      return chain === active ? activeColors[i] : context;
    };
  }

  const theme: ColorTheme.Provider<
    { rev: PD.Numeric },
    "walk",
    "groupInstance"
  > = {
    name: "walk",
    label: "Walk",
    category: ColorThemeCategory.Misc,
    getParams: () => ({ rev: PD.Numeric(0) }),
    defaultValues: { rev: 0 },
    isApplicable: () => true,
    factory: (_, props) => {
      const lookup = paint;
      return {
        factory: theme.factory,
        granularity: "groupInstance",
        props,
        description: "",
        color: (location) => {
          if (!StructureElement.Location.is(location)) return lookup(null, 0);
          const chain = P.chain.auth_asym_id(location) as Chain;
          const i =
            P.entity.type(location) === "polymer"
              ? index.get(chain)?.get(P.residue.label_seq_id(location))
              : undefined;
          return i === undefined ? lookup(null, 0) : lookup(chain, i);
        },
      };
    },
  };
  plugin.representation.structure.themes.colorThemeRegistry.add(theme);

  const { builders } = plugin;
  const data = await builders.data.rawData({ data: cif });
  const trajectory = await builders.structure.parseTrajectory(data, "mmcif");
  const structure = await builders.structure.createStructure(
    await builders.structure.createModel(trajectory),
  );
  const part = (name: "polymer" | "branched" | "all") =>
    builders.structure.tryCreateComponentStatic(structure, name);
  const add = async (
    component: Awaited<ReturnType<typeof part>>,
    name: "cartoon" | "ball-and-stick" | "molecular-surface",
    typeParams?: StructureRepresentationProps["typeParams"],
  ) =>
    component &&
    builders.structure.representation.addRepresentation(component, {
      type: plugin.representation.structure.registry.get(name),
      typeParams: {
        material: { metalness: 0, roughness: 0.68, bumpiness: 0 },
        ...typeParams,
      },
      color: theme,
    });

  let shown: Display = "cartoon";
  colors = palette();
  preparePaint();
  const reps = {
    cartoon: [
      await add(await part("polymer"), "cartoon", { sizeFactor: 0.32 }),
      await add(await part("branched"), "ball-and-stick"),
    ].filter((representation) => representation !== undefined),
    surface: [
      await add(await part("all"), "molecular-surface", {
        quality: "medium",
        smoothColors: { name: "off", params: {} },
      }),
    ].filter((representation) => representation !== undefined),
  };
  for (const r of reps.surface)
    setSubtreeVisibility(plugin.state.data, r.ref, true);
  canvas3d.setProps({
    camera: { helper: cameraHelper },
    multiSample: { mode: "off" },
    postprocessing: {
      antialiasing: {
        name: "fxaa",
        params: { ...PD.getDefaultValues(FxaaParams), iterations: 5 },
      },
    },
  });

  const partnerLayer = createPartnerLayer(
    plugin,
    signal,
    () => colors.partner,
    () => colors.sugar,
  );

  // Refresh the visible mesh colors without updating the plugin state or rebuilding geometry.
  let rev = 0;
  let painting = false;
  let dirty = false;
  async function recolour() {
    if (painting || shown === "line") return;
    painting = true;
    try {
      do {
        dirty = false;
        preparePaint();
        const colorTheme = theme.factory({}, { rev: ++rev });
        await Promise.all(
          reps[shown].map(async (cell) => {
            const repr = cell.obj!.data.repr;
            repr.setTheme({ ...repr.theme, color: colorTheme });
            await repr.createOrUpdate().runInContext(SyncRuntimeContext);
            // Plugin-owned representations normally sync through state changes.
            if (!signal.aborted) canvas3d.update(repr, true);
          }),
        );
      } while (dirty && !signal.aborted && state.rep !== "line");
    } finally {
      painting = false;
    }
  }
  function invalidate() {
    if (signal.aborted) return;
    if (shown === "line") {
      canvas3d.requestDraw();
    } else {
      dirty = true;
      void recolour();
    }
  }
  motion.addEventListener("change", invalidate, { signal });

  // HTML labels pinned to alpha carbons
  const point = Vec4();
  function projector() {
    const camera = canvas3d.camera;
    const { position, target } = camera.state;
    const toTarget = Vec3.sub(Vec3(), target, position);
    const distance = Vec3.magnitude(toTarget);
    const forward = Vec3.normalize(Vec3(), toTarget);
    const project: Project = (xyz) => {
      const v = Vec3.create(...xyz);
      camera.project(point, v);
      const depth = -Vec3.dot(Vec3.sub(v, v, target), forward);
      return [
        (point[0] / camera.viewport.width) * canvas.clientWidth,
        (1 - point[1] / camera.viewport.height) * canvas.clientHeight,
        depth,
      ];
    };
    return {
      project,
      slice: {
        back: distance - camera.far / camera.scale,
        front: distance - camera.near / camera.scale,
      },
      scale: Vec3.distance(home.position, home.target) / distance,
    };
  }
  function paintTrace(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    density: number,
    { project, scale, slice }: ReturnType<typeof projector>,
  ) {
    const model = state.fold ? folds[state.fold] : null;
    context.setTransform(density, 0, 0, density, 0, 0);
    const chain = activeChain();
    drawTrace(
      context,
      chains,
      {
        chain,
        progress: activeProgress(),
        feather: feather(),
        domain: state.domain,
        isolated: state.fold,
      },
      project,
      {
        paper: colors.paper,
        context: cssRgb(colors.context),
        cursor: colors.cursor,
        colour: (i, weight) => {
          if (!model) return cssRgb(colors.walk(chain, i, weight));
          const face = foldFace(model, chains[chain][i].n);
          const previous = foldFace(model, chains[chain][i - 1].n);
          return cssRgb(colors.fold[face === previous ? face : "loop"]);
        },
        scale,
        width,
        height,
        slice,
        ghost,
        interfaceColor: state.partner ? cssRgb(colors.partnerFc) : undefined,
      },
    );
  }

  function place() {
    const { project, scale, slice } = projector();
    const model = state.fold ? folds[state.fold] : null;
    if (state.rep === "line") {
      const [width, height, dpr] = [
        trace.clientWidth || canvas.clientWidth,
        trace.clientHeight || canvas.clientHeight,
        devicePixelRatio || 1,
      ];
      if (
        trace.width !== Math.round(width * dpr) ||
        trace.height !== Math.round(height * dpr)
      ) {
        trace.width = Math.round(width * dpr);
        trace.height = Math.round(height * dpr);
      }
      paintTrace(ink, width, height, dpr, { project, scale, slice });
    }
    if (model) {
      const bridge = layer.querySelector<SVGSVGElement>(".fold-bridge");
      const line = bridge?.firstElementChild;
      if (bridge && line) {
        const [start, end] = model.bridge.map(project);
        bridge.toggleAttribute(
          "hidden",
          !inSlice(start[2], slice) || !inSlice(end[2], slice),
        );
        line.setAttribute("x1", String(start[0]));
        line.setAttribute("y1", String(start[1]));
        line.setAttribute("x2", String(end[0]));
        line.setAttribute("y2", String(end[1]));
      }
    }
    for (const el of layer.querySelectorAll<HTMLElement>(".mark[data-at]")) {
      const [x, y, depth] = project(JSON.parse(el.dataset.at!));
      el.hidden = !inSlice(depth, slice);
      el.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  function labels() {
    const chain = activeChain();
    const list = chains[chain];
    const mark = (r: Residue, label: string, kind: string) =>
      `<div class="mark ${kind}" data-at="[${r.xyz}]" hidden><i></i>${label ? `<span>${label}</span>` : ""}</div>`;
    if (state.fold) {
      const model = folds[state.fold];
      const anchors = [...model.bond, model.trp];
      layer.innerHTML =
        '<svg class="fold-bridge" aria-hidden="true"><line /></svg>' +
        anchors
          .map((n, i) => {
            const r = list.find((item) => item.n === n)!;
            const label = (i === 2 ? "W" : "C") + (r.eu ?? r.imgt);
            return mark(
              r,
              label,
              i === 2 ? "fold-trp" : `fold-cys${i === 1 ? " is-second" : ""}`,
            );
          })
          .join("");
      canvas3d.requestDraw();
      return;
    }
    const overlay = state.partner ? partnerLandmarks(state.partner) : [];
    const current = chains[state.chain][state.pos];
    const cur = list[activePosition()];
    const bond = cur.bond;
    const partner = bond && chains[bond.chain].find((r) => r.n === bond.n);
    const sites = state.eng ? engineering[state.eng].sites : [];
    // Label the copy the partner actually touches when there is one.
    const labelChain = (eu: number) =>
      overlay.find(({ residue }) => residue.eu === eu)?.chain ?? "H";
    layer.innerHTML = [
      state.partner ? "" : mark(list[0], "N", "is-end"),
      state.partner ? "" : mark(list[list.length - 1], "C", "is-end"),
      partner && bond ? mark(partner, `↔ ${bond.label}`, "is-partner") : "",
      state.rep === "surface" ? mark(cur, "", "surface-point") : "",
      ...overlay.map(({ residue }) =>
        mark(
          residue,
          residue.eu === current.eu ? `${residue.aa}${residue.eu}` : "",
          "partner-site",
        ),
      ),
      ...sites.flatMap((site, i) =>
        (["H", "K"] as const).map((id) => {
          const residue = chains[id].find((r) => r.eu === site.eu);
          if (!residue) return "";
          const labelled = id === labelChain(site.eu) && i === 0;
          return mark(residue, labelled ? siteLabel(site) : "", "eng-mark");
        }),
      ),
      ...(state.partner
        ? (partners[state.partner].sugars ?? []).map(
            ({ site, at }) =>
              `<div class="mark partner-sugar" data-at="[${at}]" hidden><i></i><span>${site}</span></div>`,
          )
        : []),
    ].join("");
    canvas3d.requestDraw();
  }

  plugin.behaviors.interaction.click.subscribe(({ current }) => {
    if (state.rep === "line" || !StructureElement.Loci.is(current.loci)) return;
    const location = StructureElement.Loci.getFirstLocation(current.loci);
    if (!location) return;
    if (P.entity.type(location) !== "polymer") {
      onGlycan(); // the N297 glycans are drawn as sticks, not as part of a chain
      return;
    }
    const chain = P.chain.auth_asym_id(location) as Chain;
    const i = index.get(chain)?.get(P.residue.label_seq_id(location));
    if (
      i !== undefined &&
      (!ghost || chain === ghost) &&
      (!state.fold || chains[chain][i].d === state.fold)
    )
      onPick(chain, i);
  });

  // in the line display, pick what is drawn rather than the hidden Mol* geometry
  let down: [number, number] | undefined;
  canvas.addEventListener(
    "pointerdown",
    (e) => (down = [e.clientX, e.clientY]),
    { signal },
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (
        state.rep !== "line" ||
        !down ||
        Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4
      )
        return;
      const box = canvas.getBoundingClientRect();
      const pickable = ghost ? { [ghost]: chains[ghost] } : chains; // see-through chains do not take clicks
      const { project, slice } = projector();
      const hit = nearest(
        pickable,
        project,
        e.clientX - box.left,
        e.clientY - box.top,
        slice,
        12,
        state.fold,
      );
      if (hit) onPick(hit.chain, hit.i);
    },
    { signal },
  );

  const camera = () => canvas3d.camera.getSnapshot();
  const aim = (offset: Vec3, up?: Vec3) => {
    const s = camera();
    canvas3d.camera.transition.inTransition = false;
    canvas3d.camera.setState({
      position: Vec3.add(Vec3(), s.target, offset),
      up: up ?? s.up,
    });
    canvas3d.requestDraw();
  };
  function zoom(factor: number) {
    const s = camera();
    aim(Vec3.scale(Vec3(), Vec3.sub(Vec3(), s.position, s.target), 1 / factor));
  }
  function turn(yaw: number, pitch: number) {
    const s = camera();
    const offset = Vec3.sub(Vec3(), s.position, s.target);
    const right = Vec3.normalize(Vec3(), Vec3.cross(Vec3(), s.up, offset));
    const spin = (v: Vec3, axis: Vec3, angle: number) => {
      const c = Math.cos(angle);
      const w = Vec3.cross(Vec3(), axis, v);
      const k = Vec3.dot(axis, v) * (1 - c);
      const coordinate = (i: number) =>
        v[i] * c + w[i] * Math.sin(angle) + axis[i] * k;
      return Vec3.create(coordinate(0), coordinate(1), coordinate(2));
    };
    const up = Vec3.normalize(Vec3(), s.up);
    aim(spin(spin(offset, up, yaw), right, pitch), spin(up, right, pitch));
  }
  canvas.addEventListener(
    "keydown",
    (e) => {
      const turns: Record<string, [number, number]> = {
        ArrowLeft: [-0.1, 0],
        ArrowRight: [0.1, 0],
        ArrowUp: [0, -0.1],
        ArrowDown: [0, 0.1],
      };
      const step = turns[e.key];
      if (step) turn(...step);
      else if (e.key === "+" || e.key === "=") zoom(1.2);
      else if (e.key === "-") zoom(1 / 1.2);
      else return;
      e.preventDefault();
    },
    { signal },
  );
  // Mol* frames the bounding sphere with wide margins; frame a tighter one so the antibody fills the view
  const frame = () => {
    const { center, radius } = canvas3d.boundingSphere;
    plugin.managers.camera.focusSphere(
      { center, radius: radius * 0.84 },
      { durationMs: 0, extraRadius: 0, minRadius: 0 },
    );
  };
  await new Promise((done) =>
    requestAnimationFrame(() => requestAnimationFrame(() => done(undefined))),
  );
  canvas3d.commit(true);
  frame();
  await new Promise((done) => requestAnimationFrame(() => done(undefined)));
  const home = camera();
  const baseSphere = {
    center: Vec3.clone(canvas3d.boundingSphere.center),
    radius: canvas3d.boundingSphere.radius,
  };
  home.radius = home.radiusMax = baseSphere.radius + 1;
  canvas3d.camera.setState(home);
  canvas3d.setProps({ camera: { manualReset: true } });
  canvas3d.didDraw.subscribe(place);
  resize.observe(host);

  // while zoomed in, the other chains turn see-through so they do not hide the domain
  let fading = Promise.resolve();
  function fade(
    chain: Chain | null,
    fold: FoldDomain | null = null,
    partner = false,
  ) {
    if (chain === ghost && fold === isolated && partner === interfaceView)
      return;
    ghost = chain;
    isolated = fold;
    interfaceView = partner;
    const current = () =>
      !signal.aborted &&
      chain === ghost &&
      fold === isolated &&
      partner === interfaceView;
    fading = fading.then(async () => {
      if (!current()) return;
      const base = plugin.managers.structure.hierarchy.current.structures.find(
        (item) => item.cell.transform.ref === structure.ref,
      );
      if (!base) return;
      const { components } = base;
      await clearStructureTransparency(plugin, components);
      if ((!chain && !partner) || !current()) return;
      const id = MS.struct.atomProperty.macromolecular.auth_asym_id();
      let others = MS.struct.generator.atomGroups({
        "chain-test": MS.core.logic.and(
          OPAQUE[chain ?? "H"].map((c) => MS.core.rel.neq([id, c])),
        ),
      });
      if (partner) {
        const n = MS.struct.atomProperty.macromolecular.label_seq_id();
        const visible = (["H", "K"] as const).map((key) =>
          MS.core.logic.and([
            MS.core.rel.eq([id, key]),
            MS.core.rel.gre([n, chains[key].find((r) => r.eu === 231)!.n]),
          ]),
        );
        others = MS.struct.generator.atomGroups({
          "residue-test": MS.core.logic.not([
            MS.core.logic.or([
              ...visible,
              MS.core.rel.eq([id, "A"]),
              MS.core.rel.eq([id, "B"]),
            ]),
          ]),
        });
      } else if (fold && chain) {
        const records = chains[chain].filter((r) => r.d === fold);
        const n = MS.struct.atomProperty.macromolecular.label_seq_id();
        const inDomain = MS.core.logic.and([
          MS.core.rel.eq([id, chain]),
          MS.core.rel.inRange([n, records[0].n, records.at(-1)!.n]),
        ]);
        others = MS.struct.generator.atomGroups({
          "residue-test": MS.core.logic.not([inDomain]),
        });
      }
      await setStructureTransparency(
        plugin,
        components,
        fold ? 1 : partner ? 0.88 : 0.8,
        async (s) =>
          StructureSelection.toLociWithSourceUnits(
            Script.getStructureSelection(others, s),
          ),
      );
    });
  }

  // Retain the user's viewing direction and move both clipping planes with the focus target.
  let focused: string | null = null;
  let depth = fullDepth;
  function focus(
    chain: ActiveChain,
    targetFocus: FocusTarget | null,
    nextDepth: number,
    fold: FoldDomain | null = null,
    overlay: PartnerId | null = null,
  ) {
    fade(
      !overlay && targetFocus
        ? "domain" in targetFocus
          ? chain
          : targetFocus.chain
        : null,
      fold,
      overlay !== null,
    );
    const key =
      overlay ??
      (targetFocus &&
        ("domain" in targetFocus
          ? `${chain}:${targetFocus.domain}`
          : `${targetFocus.chain}:${targetFocus.focusPos}`));
    if (key === focused && nextDepth === depth) return;
    const moved = key !== focused;
    focused = key;
    depth = nextDepth;
    const now = camera();
    const scene = baseSphere;
    const sphere = overlay
      ? partners[overlay]
      : targetFocus &&
        ("domain" in targetFocus
          ? domainSphere(chains[chain], targetFocus.domain)
          : residueSphere(chains[targetFocus.chain], targetFocus.focusPos));
    const target = sphere
      ? Vec3.create(...sphere.center)
      : Vec3.clone(home.target);
    const sceneExtent = scene.radius + Vec3.distance(target, scene.center) + 1;
    const radius = slabRadius(sceneExtent, sphere?.radius ?? 0, depth);
    const planes = { radius, radiusMax: sceneExtent, clipFar: true };
    if (moved) {
      const full = Vec3.distance(home.position, home.target);
      const distance = sphere
        ? full * Math.min(1, sphere.radius / (scene.radius * 0.84))
        : full;
      const offset = Vec3.setMagnitude(
        Vec3(),
        Vec3.sub(Vec3(), now.position, now.target),
        distance,
      );
      if (motion.matches) canvas3d.camera.transition.inTransition = false;
      canvas3d.camera.setState(
        {
          ...planes,
          target,
          position: Vec3.add(Vec3(), target, offset),
        },
        motion.matches ? 0 : 600,
      );
    } else {
      canvas3d.camera.setState(planes);
    }
    canvas3d.requestDraw();
  }

  function setProgress(next: number, force = false) {
    const changed =
      feather() === 0
        ? Math.floor(next) !== Math.floor(progress)
        : next !== progress;
    progress = next;
    if (force || (changed && (shown === "line" || !state.domain))) invalidate();
  }

  const exportScale = 2;
  const exportSize = () =>
    [host.clientWidth * exportScale, host.clientHeight * exportScale] as const;
  let imagePass: ReturnType<typeof canvas3d.getImagePass> | undefined;
  const capture: ImageSource["capture"] = async (caption) => {
    const { encodePng, paintCaption, paintMarks } =
      await import("../logic/export");
    await fading;
    if (signal.aborted || canvas3d.webgl.isContextLost)
      throw new Error("Viewer unavailable");
    canvas3d.commit(true);
    const width = host.clientWidth;
    const height = host.clientHeight;
    const output = document.createElement("canvas");
    [output.width, output.height] = exportSize();
    const ctx = output.getContext("2d");
    if (!ctx || !width || !height) throw new Error("Scene has no frame");

    const projection = projector();
    if (state.rep !== "line" || state.partner) {
      const { maxRenderbufferSize, maxTextureSize } = canvas3d.webgl;
      if (
        Math.max(output.width, output.height) >
        Math.min(maxRenderbufferSize, maxTextureSize)
      )
        throw new Error("Requested image exceeds the GPU texture size");
      const { renderer, postprocessing, multiSample, marking } = canvas3d.props;
      const props = {
        renderer,
        postprocessing,
        multiSample,
        marking,
        cameraHelper,
      };
      imagePass ??= canvas3d.getImagePass(props);
      imagePass.setProps(props);
      try {
        const pixels = await imagePass.getImageData(
          SyncRuntimeContext,
          output.width,
          output.height,
        );
        ctx.putImageData(pixels, 0, 0);
      } finally {
        imagePass.setSize(32, 32);
        canvas3d.requestDraw();
      }
    }
    if (state.rep === "line") {
      if (state.partner) {
        // Compositing a transparent trace must preserve the rendered partner beneath it.
        const overlay = document.createElement("canvas");
        overlay.width = output.width;
        overlay.height = output.height;
        const overlayContext = overlay.getContext("2d");
        if (!overlayContext) throw new Error("Overlay canvas unavailable");
        paintTrace(overlayContext, width, height, exportScale, projection);
        ctx.drawImage(overlay, 0, 0);
      } else {
        paintTrace(ctx, width, height, exportScale, projection);
      }
    }
    place();
    ctx.setTransform(exportScale, 0, 0, exportScale, 0, 0);
    paintMarks(ctx, layer);
    if (caption) {
      paintCaption(
        ctx,
        caption(state.partner),
        width,
        height,
        getComputedStyle(document.documentElement),
      );
    }
    return encodePng(output);
  };

  return {
    dispose,
    capture,
    exportSize,
    focus,
    setPartner: partnerLayer.select,
    show(next: ViewerState, nextProgress: number) {
      const previous = state;
      state = next;
      const repChanged = shown !== state.rep;
      const modeChanged = previous.mode !== state.mode;
      const targetChanged = previous.focus !== state.focus;
      const engineeringChanged = previous.eng !== next.eng;
      const foldChanged = previous.fold !== next.fold;
      const partnerChanged = previous.partner !== next.partner;
      const coloursChanged =
        repChanged ||
        modeChanged ||
        previous.chain !== next.chain ||
        previous.pos !== next.pos ||
        previous.domain !== next.domain ||
        targetChanged ||
        engineeringChanged ||
        foldChanged ||
        partnerChanged;
      if (repChanged) {
        shown = state.rep;
        canvas3d.setProps({ postprocessing: { enabled: shown !== "line" } });
        for (const [name, list] of Object.entries(reps))
          for (const r of list)
            setSubtreeVisibility(plugin.state.data, r.ref, name !== shown);
      }
      if (modeChanged) {
        colors = palette();
        if (state.partner)
          void partnerLayer.recolor(state.partner).catch(console.error);
      }
      trace.hidden = state.rep !== "line";
      setProgress(nextProgress, coloursChanged);
      if (
        previous.chain !== next.chain ||
        previous.pos !== next.pos ||
        targetChanged ||
        repChanged ||
        engineeringChanged ||
        foldChanged ||
        partnerChanged
      )
        labels();
    },
    setProgress,
    zoom,
    reset: () => {
      focused = null;
      depth = fullDepth;
      canvas3d.camera.transition.inTransition = false;
      canvas3d.camera.setState(home);
      // Reset view restores the frame only; fold isolation and the partner stay.
      fade(
        state.fold ? folds[state.fold].chain : null,
        state.fold,
        state.partner !== null,
      );
      if (state.partner)
        focus(state.chain, null, fullDepth, null, state.partner);
      canvas3d.requestDraw();
    },
  };
}
