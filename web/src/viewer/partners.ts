import { setSubtreeVisibility } from "molstar/lib/mol-plugin/behavior/static/state";
import type { PluginContext } from "molstar/lib/mol-plugin/context";
import { SyncRuntimeContext } from "molstar/lib/mol-task/execution/synchronous";
import { UniformColorTheme } from "molstar/lib/mol-theme/color/uniform";
import type { Color } from "molstar/lib/mol-util/color";
import type { PartnerId } from "../data/types";

export function createPartnerLayer(
  plugin: PluginContext,
  signal: AbortSignal,
  color: () => Color,
) {
  const { builders } = plugin;
  const state = plugin.state.data;
  type Representation = Awaited<
    ReturnType<typeof builders.structure.representation.addRepresentation>
  >;
  const cache = new Map<PartnerId, Representation>();
  let request: AbortController | undefined;
  let updates = Promise.resolve();

  signal.addEventListener("abort", () => request?.abort(), { once: true });

  function enqueue(operation: () => Promise<void>) {
    const result = updates.then(operation);
    updates = result.catch(() => undefined);
    return result;
  }

  async function build(cif: string) {
    const data = await builders.data.rawData({ data: cif });
    try {
      const trajectory = await builders.structure.parseTrajectory(
        data,
        "mmcif",
      );
      if (signal.aborted) return;
      const model = await builders.structure.createModel(trajectory);
      const structure = await builders.structure.createStructure(model);
      if (signal.aborted) return;
      const rep = await builders.structure.representation.addRepresentation(
        structure,
        {
          type: "molecular-surface",
          typeParams: { quality: "low", alpha: 0.52, ignoreHydrogens: true },
          color: "uniform",
          colorParams: { value: color() },
        },
        { initialState: { isHidden: true } },
      );
      if (!rep.obj) throw new Error("No partner representation");
      rep.obj.data.repr.setState({ pickable: false });
      return rep;
    } catch (error) {
      if (!signal.aborted) await state.build().delete(data).commit();
      throw error;
    }
  }

  async function applyColor(rep: Representation) {
    const repr = rep.obj?.data.repr;
    if (!repr || signal.aborted) return;
    const value = color();
    if (repr.theme.color.props.value === value) return;
    repr.setTheme({
      ...repr.theme,
      color: UniformColorTheme({}, { value, saturation: 0, lightness: 0 }),
    });
    await repr.createOrUpdate().runInContext(SyncRuntimeContext);
    if (!signal.aborted) plugin.canvas3d?.update(repr, true);
  }

  return {
    async select(id: PartnerId | null) {
      request?.abort();
      if (signal.aborted) return;
      const controller = new AbortController();
      request = controller;
      for (const rep of cache.values())
        setSubtreeVisibility(state, rep.ref, true);
      if (!id) return;
      const { signal: requestSignal } = controller;
      const current = () => !signal.aborted && !requestSignal.aborted;

      let cif: string | undefined;
      if (!cache.has(id)) {
        const response = await fetch(
          import.meta.env.BASE_URL + `partners/${id}.cif`,
          { signal: requestSignal },
        );
        if (!response.ok)
          throw new Error(`Partner request failed (${response.status})`);
        cif = await response.text();
      }
      await enqueue(async () => {
        if (!current()) return;
        let rep = cache.get(id);
        if (!rep && cif) {
          rep = await build(cif);
          if (rep && !signal.aborted) cache.set(id, rep);
        }
        if (!current()) return;
        if (!rep) throw new Error("Missing partner coordinates");
        await applyColor(rep);
        if (current()) setSubtreeVisibility(state, rep.ref, false);
      });
    },
    recolor(id: PartnerId) {
      return enqueue(async () => {
        const rep = cache.get(id);
        if (rep) await applyColor(rep);
      });
    },
  };
}
