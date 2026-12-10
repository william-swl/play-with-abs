import {
  armStates,
  chains,
  differenceId,
  selectedDifference,
  isoforms,
  isCard,
  searchSelectionAt,
  subclasses,
  type ActiveChain,
  type Arms,
  type Selection,
  type Display,
  type EngineeringId,
  type Isoform,
  type Subclass,
} from "../data/types";
import { engineeringId, engineeringTarget } from "./engineering";

export interface SharedView {
  chain: ActiveChain;
  pos: number;
  rep: Display;
  sub: Subclass;
  sel: Selection | null;
  iso: Isoform;
  arms: Arms;
  eng: EngineeringId | null;
}

export function decodeView(search: string): SharedView {
  const params = new URLSearchParams(search);
  const chain = params.get("chain") === "L" ? "L" : "H";
  const rep = params.get("rep");
  const rawPosition = params.get("pos");
  const list = chains[chain];
  const found = /^\d+$/.test(rawPosition ?? "")
    ? list.findIndex((r) => r.n === Number(rawPosition))
    : -1;
  const rawSelection = params.get("sel");
  const difference = selectedDifference(rawSelection);
  const pos = found === -1 ? list.length - 1 : found;
  const eng = engineeringId(params.get("eng"));
  const sub = subclasses.find((item) => item === params.get("sub"));
  const target = eng ? engineeringTarget(eng) : null;
  const view: SharedView = {
    chain,
    pos,
    rep: rep === "cartoon" || rep === "surface" ? rep : "line",
    sub: sub ?? "IgG1",
    sel: difference
      ? differenceId(difference.eu)
      : isCard(rawSelection)
        ? rawSelection
        : ((found >= 0
            ? searchSelectionAt(rawSelection, list[pos])
            : undefined) ?? null),
    iso: isoforms.find((iso) => iso === params.get("iso")) ?? "A",
    arms:
      eng === "s228p"
        ? "own"
        : (armStates.find((arms) => arms === params.get("arms")) ?? "own"),
    eng,
  };
  return target && (found < 0 || sub !== target.sub)
    ? { ...view, ...target }
    : view;
}

export function encodeView(view: SharedView, search = "") {
  const params = new URLSearchParams(search);
  params.set("chain", view.chain);
  params.set("pos", String(chains[view.chain][view.pos].n));
  params.set("rep", view.rep);
  params.set("sub", view.sub);
  params.set("iso", view.iso);
  params.set("arms", view.arms);
  if (view.eng === null) params.delete("eng");
  else params.set("eng", view.eng);
  if (view.sel === null) params.delete("sel");
  else params.set("sel", view.sel);
  return params;
}
