import { chains, type ActiveChain, type Display } from "../data/types";

export interface SharedView {
  chain: ActiveChain;
  pos: number;
  rep: Display;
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
  return {
    chain,
    pos: found === -1 ? list.length - 1 : found,
    rep: rep === "cartoon" || rep === "surface" ? rep : "line",
  };
}

export function encodeView(view: SharedView, search = "") {
  const params = new URLSearchParams(search);
  params.set("chain", view.chain);
  params.set("pos", String(chains[view.chain][view.pos].n));
  params.set("rep", view.rep);
  return params;
}
