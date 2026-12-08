// 3D view on Mol*, without its UI, in three displays that share one camera: line (trace.js, drawn
// over Mol*), cartoon and surface. Cartoon and surface are built once and only toggle visibility.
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
import { drawTrace, nearest } from "./trace.js";
import { domainSphere } from "./focus.js";

// any CSS colour (the tokens are oklch) to RGB
const probe = document
  .createElement("canvas")
  .getContext("2d", { willReadFrequently: true });
function rgb(css) {
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  return [...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const color = (c) => Color.fromRgb(...c);
// what stays opaque with each walked chain while zoomed in: the chain and its own glycan
const OPAQUE = { H: ["H", "A"], L: ["L"] };

async function createViewer(host, chains, cif, onPick) {
  const spec = DefaultPluginSpec();
  spec.behaviors = []; // no click-to-focus: it would draw side chains and move the camera
  const plugin = new PluginContext(spec);
  const listeners = new AbortController();
  const resize = new ResizeObserver(() => plugin.handleResize());
  function dispose() {
    resize.disconnect();
    listeners.abort();
    plugin.dispose();
  }

  try {
    return await initViewer(
      host,
      chains,
      cif,
      onPick,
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
  host,
  chains,
  cif,
  onPick,
  plugin,
  signal,
  resize,
  dispose,
) {
  const canvas = host.querySelector("canvas");
  const layer = host.querySelector(".marks");
  const trace = host.querySelector(".trace");
  const ink = trace.getContext("2d");
  await plugin.init();
  await Promise.all([
    plugin.initViewerAsync(canvas, host),
    plugin.canvas3dInitialized,
  ]);

  const index = {}; // chain -> label_seq -> position in the chain
  for (const [c, list] of Object.entries(chains))
    index[c] = new Map(list.map((r, i) => [r.n, i]));

  let state = null;
  let paint = () => Color(0x888888);
  let colours = null;
  function palette() {
    const css = getComputedStyle(document.documentElement);
    const get = (name) => rgb(css.getPropertyValue(name).trim());
    const [n, c, context, paper, sugar] = [
      "--color-n",
      "--color-c",
      "--color-context",
      "--color-paper",
      "--color-sugar",
    ].map(get);
    const faded = mix(context, paper, 0.1);
    const token = (name) => css.getPropertyValue(name).trim();
    colours = {
      n: token("--color-n"),
      c: token("--color-c"),
      context: token("--color-context"),
      paper: token("--color-paper"),
    };
    plugin.canvas3d.setProps({
      renderer: { backgroundColor: color(paper), ambientIntensity: 0.55 },
    });
    paint = (chain, i) => {
      if (chain === null) return color(sugar);
      if (chain !== state.chain) return color(faded);
      const list = chains[chain];
      const ramp = mix(n, c, i / (list.length - 1));
      const lit = state.domain ? list[i].d === state.domain : i <= state.pos;
      return color(lit ? ramp : mix(ramp, paper, 0.45));
    };
  }

  const theme = {
    name: "walk",
    label: "Walk",
    category: ColorThemeCategory.Misc,
    getParams: () => ({ rev: PD.Numeric(0) }),
    defaultValues: { rev: 0 },
    isApplicable: () => true,
    factory: (_, props) => ({
      factory: theme.factory,
      granularity: "groupInstance",
      props,
      description: "",
      color: (location) => {
        if (!StructureElement.Location.is(location)) return paint(null);
        const chain = P.chain.auth_asym_id(location);
        const i =
          P.entity.type(location) === "polymer"
            ? index[chain]?.get(P.residue.label_seq_id(location))
            : undefined;
        return i === undefined ? paint(null) : paint(chain, i);
      },
    }),
  };
  plugin.representation.structure.themes.colorThemeRegistry.add(theme);

  const { builders } = plugin;
  const data = await builders.data.rawData({ data: cif });
  const trajectory = await builders.structure.parseTrajectory(data, "mmcif");
  const structure = await builders.structure.createStructure(
    await builders.structure.createModel(trajectory),
  );
  const part = (name) =>
    builders.structure.tryCreateComponentStatic(structure, name);
  const add = async (component, type, typeParams) =>
    component &&
    (await builders.structure.representation.addRepresentation(component, {
      type,
      typeParams,
      color: "walk",
    }));

  // the Mol* representation under the line display is the cartoon
  state = {
    chain: "H",
    pos: chains.H.length - 1,
    domain: null,
    rep: "cartoon",
  };
  let shown = "cartoon";
  palette();
  const reps = {
    cartoon: [
      await add(await part("polymer"), "cartoon", { sizeFactor: 0.32 }),
      await add(await part("branched"), "ball-and-stick"),
    ].filter(Boolean),
    surface: [
      await add(await part("all"), "molecular-surface", { quality: "medium" }),
    ].filter(Boolean),
  };
  for (const r of reps.surface)
    setSubtreeVisibility(plugin.state.data, r.ref, true);
  plugin.canvas3d.setProps({
    camera: { helper: { axes: { name: "off", params: {} } } },
  });

  // recolour only what is visible; collapse requests that arrive while Mol* is still busy
  let rev = 0;
  let busy = false;
  let dirty = false;
  async function recolour() {
    if (busy) return void (dirty = true);
    busy = true;
    do {
      dirty = false;
      rev += 1;
      const update = plugin.build();
      for (const r of reps[shown])
        update.to(r.ref).update((old) => {
          old.colorTheme = { name: "walk", params: { rev } };
        });
      await update.commit();
    } while (dirty);
    busy = false;
    trace.hidden = state.rep !== "line"; // uncover Mol* only once its colours are current
  }

  // HTML labels pinned to alpha carbons
  const point = Vec4();
  let home = null; // camera as first framed; line widths grow when zooming in past its distance
  function projector() {
    const camera = plugin.canvas3d.camera;
    const { position, target } = camera.state;
    const toTarget = Vec3.sub(Vec3(), target, position);
    const distance = Vec3.magnitude(toTarget);
    const forward = Vec3.normalize(Vec3(), toTarget);
    const radius = plugin.canvas3d.boundingSphere.radius || 1;
    const project = (xyz) => {
      const v = Vec3.create(...xyz);
      camera.project(point, v);
      const depth = Vec3.dot(Vec3.sub(v, v, position), forward) - distance;
      return [
        (point[0] / camera.viewport.width) * canvas.clientWidth,
        (1 - point[1] / camera.viewport.height) * canvas.clientHeight,
        Math.max(0, Math.min(1, 0.5 - depth / (2 * radius))),
      ];
    };
    return {
      project,
      scale: home ? Vec3.distance(home.position, home.target) / distance : 1,
    };
  }
  function place() {
    const { project, scale } = projector();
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
      ink.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawTrace(ink, chains, state, project, {
        colours,
        scale,
        width,
        height,
        faded: ghost !== null,
      });
    }
    for (const el of layer.children) {
      const [x, y] = project(JSON.parse(el.dataset.at));
      el.style.transform = `translate(${x}px, ${y}px)`;
    }
  }
  plugin.canvas3d.didDraw.subscribe(place);

  function labels() {
    const list = chains[state.chain];
    const text = (r) => (r.eu !== undefined ? `EU ${r.eu}` : `IMGT ${r.imgt}`);
    const mark = (r, label, kind) =>
      `<div class="mark ${kind}" data-at="[${r.xyz}]"><i></i><span>${label}</span></div>`;
    const every = list.filter((r) => {
      const v = r.eu ?? Number(r.imgt);
      return v && v % 50 === 0;
    });
    const cur = list[state.pos];
    const partner =
      cur.bond && chains[cur.bond.chain].find((r) => r.n === cur.bond.n);
    layer.innerHTML = [
      ...every.map((r) => mark(r, text(r), "is-tick")),
      mark(list[0], "N", "is-end"),
      mark(list.at(-1), "C", "is-end"),
      partner ? mark(partner, `↔ ${cur.bond.label}`, "is-partner") : "",
      mark(cur, text(cur), "is-cursor"),
    ].join("");
    place();
  }

  plugin.behaviors.interaction.click.subscribe(({ current }) => {
    if (state.rep === "line" || !StructureElement.Loci.is(current.loci)) return;
    const location = StructureElement.Loci.getFirstLocation(current.loci);
    if (!location || P.entity.type(location) !== "polymer") return;
    const chain = P.chain.auth_asym_id(location);
    const i = index[chain]?.get(P.residue.label_seq_id(location));
    if (i !== undefined) onPick(chain, i);
  });

  // in the line display, pick what is drawn rather than the hidden Mol* geometry
  let down = null;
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
      const hit = nearest(
        pickable,
        projector().project,
        e.clientX - box.left,
        e.clientY - box.top,
      );
      if (hit) onPick(hit.chain, hit.i);
    },
    { signal },
  );

  const camera = () => plugin.canvas3d.camera.getSnapshot();
  const aim = (offset, up) => {
    const s = camera();
    plugin.canvas3d.requestCameraReset({
      durationMs: 0,
      snapshot: {
        ...s,
        position: Vec3.add(Vec3(), s.target, offset),
        up: up ?? s.up,
      },
    });
  };
  function zoom(factor) {
    const s = camera();
    aim(Vec3.scale(Vec3(), Vec3.sub(Vec3(), s.position, s.target), 1 / factor));
  }
  function turn(yaw, pitch) {
    const s = camera();
    const offset = Vec3.sub(Vec3(), s.position, s.target);
    const right = Vec3.normalize(Vec3(), Vec3.cross(Vec3(), s.up, offset));
    const spin = (v, axis, angle) => {
      const c = Math.cos(angle);
      const w = Vec3.cross(Vec3(), axis, v);
      const k = Vec3.dot(axis, v) * (1 - c);
      return Vec3.create(
        ...[0, 1, 2].map(
          (i) => v[i] * c + w[i] * Math.sin(angle) + axis[i] * k,
        ),
      );
    };
    const up = Vec3.normalize(Vec3(), s.up);
    aim(spin(spin(offset, up, yaw), right, pitch), spin(up, right, pitch));
  }
  canvas.addEventListener(
    "keydown",
    (e) => {
      const step = {
        ArrowLeft: [-0.1, 0],
        ArrowRight: [0.1, 0],
        ArrowUp: [0, -0.1],
        ArrowDown: [0, 0.1],
      }[e.key];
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
    const { center, radius } = plugin.canvas3d.boundingSphere;
    plugin.managers.camera.focusSphere(
      { center, radius: radius * 0.84 },
      { durationMs: 0, extraRadius: 0, minRadius: 0 },
    );
    requestAnimationFrame(() => (home ??= camera()));
  };
  await new Promise((done) =>
    requestAnimationFrame(() => requestAnimationFrame(done)),
  );
  plugin.canvas3d.commit(true);
  frame();
  resize.observe(host);

  // while zoomed in, the other chains turn see-through so they do not hide the domain
  let ghost = null; // the walked chain the others are faded around, or null
  let fading = Promise.resolve();
  function fade(chain) {
    if (chain === ghost) return;
    ghost = chain;
    fading = fading.then(async () => {
      const { components } =
        plugin.managers.structure.hierarchy.current.structures[0];
      await clearStructureTransparency(plugin, components);
      if (!chain) return;
      const id = MS.struct.atomProperty.macromolecular.auth_asym_id();
      const others = MS.struct.generator.atomGroups({
        "chain-test": MS.core.logic.and(
          OPAQUE[chain].map((c) => MS.core.rel.neq([id, c])),
        ),
      });
      await setStructureTransparency(plugin, components, 0.8, async (s) =>
        StructureSelection.toLociWithSourceUnits(
          Script.getStructureSelection(others, s),
        ),
      );
    });
  }

  // zoom on one domain, or back out (domain null), keeping the viewing direction the user chose
  let focused = null;
  function focus(chain, domain) {
    const key = domain && `${chain}:${domain}`;
    if (key === focused) return false;
    focused = key;
    fade(domain && chain);
    const now = camera();
    const scene = plugin.canvas3d.boundingSphere;
    const sphere = domain && domainSphere(chains[chain], domain);
    const target = sphere
      ? Vec3.create(...sphere.center)
      : Vec3.clone(home.target);
    const full = Vec3.distance(home.position, home.target);
    const distance = sphere
      ? full * Math.min(1, sphere.radius / (scene.radius * 0.84))
      : full;
    const offset = Vec3.setMagnitude(
      Vec3(),
      Vec3.sub(Vec3(), now.position, now.target),
      distance,
    );
    // clipping planes follow `radius`: keep the whole antibody inside them although the target moved
    const radius = sphere
      ? scene.radius + Vec3.distance(target, scene.center)
      : home.radius;
    plugin.canvas3d.requestCameraReset({
      durationMs: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 600,
      snapshot: {
        ...now,
        target,
        position: Vec3.add(Vec3(), target, offset),
        radius,
        radiusMax: Math.max(radius, home.radiusMax),
      },
    });
    return true;
  }

  return {
    dispose,
    focus,
    focused: () => focused !== null,
    show(next) {
      const mesh = next.rep === "line" ? shown : next.rep;
      if (mesh !== shown) {
        shown = mesh;
        for (const [name, list] of Object.entries(reps))
          for (const r of list)
            setSubtreeVisibility(plugin.state.data, r.ref, name !== shown);
      }
      state = { ...next };
      palette();
      if (state.rep === "line") trace.hidden = false;
      labels();
      if (state.rep !== "line") recolour();
    },
    zoom,
    reset: () => {
      focused = null;
      fade(null);
      place();
      plugin.canvas3d.requestCameraReset({ durationMs: 0, snapshot: home });
    },
  };
}

window.createViewer = createViewer;
export { createViewer };
