import { setSubtreeVisibility } from "molstar/lib/mol-plugin/behavior/static/state";
import type { PluginContext } from "molstar/lib/mol-plugin/context";
import { SyncRuntimeContext } from "molstar/lib/mol-task/execution/synchronous";
import { UniformColorTheme } from "molstar/lib/mol-theme/color/uniform";
import { MolScriptBuilder as MS } from "molstar/lib/mol-script/language/builder";
import type { Color } from "molstar/lib/mol-util/color";
import { partners, type PartnerId } from "../data/types";

type Representation = Awaited<
  ReturnType<
    PluginContext["builders"]["structure"]["representation"]["addRepresentation"]
  >
>;
type Layer = { surface: Representation; sugar?: Representation };

export function createPartnerLayer(
  plugin: PluginContext,
  signal: AbortSignal,
  color: () => Color,
  sugar: () => Color,
) {
  const { builders } = plugin;
  const state = plugin.state.data;
  const cache = new Map<PartnerId, Layer>();
  let request: AbortController | undefined;
  let updates = Promise.resolve();

  signal.addEventListener("abort", () => request?.abort(), { once: true });

  function enqueue(operation: () => Promise<void>) {
    const result = updates.then(operation);
    updates = result.catch(() => undefined);
    return result;
  }

  async function build(cif: string, id: PartnerId) {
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
      const surface = await builders.structure.representation.addRepresentation(
        structure,
        {
          type: "molecular-surface",
          typeParams: { quality: "low", alpha: 0.52, ignoreHydrogens: true },
          color: "uniform",
          colorParams: { value: color() },
        },
        { initialState: { isHidden: true } },
      );
      if (!surface.obj) throw new Error("No partner representation");
      surface.obj.data.repr.setState({ pickable: false });
      // The exported glycan chain is drawn as sticks; the file has no branch table.
      const chain = partners[id].sugars?.[0]?.chain;
      const component = chain
        ? await builders.structure.tryCreateComponentFromExpression(
            structure,
            MS.struct.generator.atomGroups({
              "chain-test": MS.core.rel.eq([
                MS.struct.atomProperty.macromolecular.auth_asym_id(),
                chain,
              ]),
            }),
            "partner-sugar",
          )
        : undefined;
      const sticks =
        component &&
        (await builders.structure.representation.addRepresentation(
          component,
          {
            type: "ball-and-stick",
            typeParams: { sizeFactor: 0.55 },
            color: "uniform",
            colorParams: { value: sugar() },
          },
          { initialState: { isHidden: true } },
        ));
      sticks?.obj?.data.repr.setState({ pickable: false });
      return { surface, sugar: sticks };
    } catch (error) {
      if (!signal.aborted) await state.build().delete(data).commit();
      throw error;
    }
  }

  async function applyColor(rep: Representation | undefined, value: Color) {
    const repr = rep?.obj?.data.repr;
    if (!repr || signal.aborted) return;
    if (repr.theme.color.props.value === value) return;
    repr.setTheme({
      ...repr.theme,
      color: UniformColorTheme({}, { value, saturation: 0, lightness: 0 }),
    });
    await repr.createOrUpdate().runInContext(SyncRuntimeContext);
    if (!signal.aborted) plugin.canvas3d?.update(repr, true);
  }

  function show(layer: Layer, visible: boolean) {
    for (const rep of [layer.surface, layer.sugar])
      if (rep) setSubtreeVisibility(state, rep.ref, !visible);
  }

  return {
    async select(id: PartnerId | null) {
      request?.abort();
      if (signal.aborted) return;
      const controller = new AbortController();
      request = controller;
      for (const layer of cache.values()) show(layer, false);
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
        let layer = cache.get(id);
        if (!layer && cif) {
          layer = await build(cif, id);
          if (layer && !signal.aborted) cache.set(id, layer);
        }
        if (!current()) return;
        if (!layer) throw new Error("Missing partner coordinates");
        await applyColor(layer.surface, color());
        await applyColor(layer.sugar, sugar());
        if (current()) show(layer, true);
      });
    },
    recolor(id: PartnerId) {
      return enqueue(async () => {
        const layer = cache.get(id);
        if (!layer) return;
        await applyColor(layer.surface, color());
        await applyColor(layer.sugar, sugar());
      });
    },
  };
}
