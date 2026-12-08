import {
  armStates,
  chains,
  differenceId,
  selectedDifference,
  isoforms,
  parts,
  subclasses,
  type ActiveChain,
  type Arms,
  type Selection,
  type Display,
  type Isoform,
  type Subclass,
} from "../data/types";

export interface SharedView {
  chain: ActiveChain;
  pos: number;
  rep: Display;
  sub: Subclass;
  sel: Selection | null;
  iso: Isoform;
  arms: Arms;
}

const selections = [...subclasses, ...parts];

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
  return {
    chain,
    pos: found === -1 ? list.length - 1 : found,
    rep: rep === "cartoon" || rep === "surface" ? rep : "line",
    sub: subclasses.find((sub) => sub === params.get("sub")) ?? "IgG1",
    sel: difference
      ? differenceId(difference.eu)
      : (selections.find((sel) => sel === rawSelection) ?? null),
    iso: isoforms.find((iso) => iso === params.get("iso")) ?? "A",
    arms: armStates.find((arms) => arms === params.get("arms")) ?? "own",
  };
}

export function encodeView(view: SharedView, search = "") {
  const params = new URLSearchParams(search);
  params.set("chain", view.chain);
  params.set("pos", String(chains[view.chain][view.pos].n));
  params.set("rep", view.rep);
  params.set("sub", view.sub);
  params.set("iso", view.iso);
  params.set("arms", view.arms);
  if (view.sel === null) params.delete("sel");
  else params.set("sel", view.sel);
  return params;
}
