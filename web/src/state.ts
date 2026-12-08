import type { Dispatch } from "react";
import {
  chains,
  differenceId,
  selectedDifference,
  domains,
  isDomain,
  type Arms,
  type Isoform,
  type Part,
  type Subclass,
  type ActiveChain,
  type Chain,
  type Display,
  type Domain,
} from "./data/types";
import { decodeView, type SharedView } from "./logic/url";
import { atEnd, delay, domainEnd } from "./logic/walk";

export interface WalkState extends SharedView {
  playing: boolean;
  follow: boolean;
  zoomed: boolean;
  wait: number;
}

export type Action =
  | { type: "chain"; chain: ActiveChain }
  | { type: "display"; rep: Display }
  | { type: "scrub"; pos: number }
  | { type: "pick"; chain: Chain; index: number }
  | { type: "select"; domain: Domain }
  | { type: "select"; eu: number }
  | { type: "select"; part: Part; sub: Subclass }
  | { type: "select"; sub: Subclass }
  | { type: "iso"; iso: Isoform }
  | { type: "arms"; arms: Arms }
  | { type: "play" | "step" | "follow" | "reset" };
export type WalkDispatch = Dispatch<Action>;

export function createWalkState(search: string, follow: boolean): WalkState {
  return {
    ...decodeView(search),
    playing: false,
    follow,
    zoomed: false,
    wait: 0,
  };
}

export function walkReducer(state: WalkState, action: Action): WalkState {
  switch (action.type) {
    case "chain":
      return {
        ...state,
        chain: action.chain,
        pos: chains[action.chain].length - 1,
        sel: state.sub,
        playing: false,
      };
    case "display":
      return { ...state, rep: action.rep };
    case "scrub":
      return { ...state, pos: action.pos, playing: false };
    case "pick": {
      const chain = action.chain === "H" || action.chain === "K" ? "H" : "L";
      const target = chains[action.chain][action.index];
      if (!target) return state;
      const pos = chains[chain].findIndex((r) => r.n === target.n);
      return pos < 0
        ? state
        : { ...state, chain, pos, sel: state.sub, playing: false };
    }
    case "select": {
      if ("eu" in action) {
        const sel = differenceId(action.eu);
        const site = selectedDifference(sel);
        if (!site) return state;
        const pos = chains.H.findIndex((r) => r.eu === site.eu);
        return { ...state, chain: "H", pos, sel, playing: false };
      }
      const sub = "sub" in action ? action.sub : state.sub;
      const sel =
        "domain" in action
          ? action.domain
          : "part" in action
            ? action.part
            : sub;
      if (isDomain(sel)) {
        const chain = domains.H.some((domain) => domain === sel) ? "H" : "L";
        return {
          ...state,
          sub,
          sel,
          chain,
          pos: domainEnd(chains[chain], sel),
          playing: false,
        };
      }
      if (
        sel === "glycan" ||
        sel === "ssHH" ||
        sel === "ssB" ||
        sel === "ssHL"
      ) {
        const sites = {
          glycan: 297,
          ssHH: 226,
          ssB: 226,
          ssHL: sub === "IgG1" ? 220 : 131,
        };
        const pos = chains.H.findIndex((r) => r.eu === sites[sel]);
        return { ...state, sub, sel, chain: "H", pos, playing: false };
      }
      return { ...state, sub, sel, playing: false };
    }
    case "iso":
      return {
        ...state,
        sub: "IgG2",
        iso: action.iso,
        sel: action.iso === "A" ? "IgG2" : "ssB",
        playing: false,
      };
    case "arms":
      return {
        ...state,
        sub: "IgG4",
        arms: action.arms,
        sel: "IgG4",
        playing: false,
      };
    case "play": {
      if (state.playing) return { ...state, playing: false };
      const list = chains[state.chain];
      const pos = atEnd(list, state.pos) ? 0 : state.pos;
      return {
        ...state,
        pos,
        sel: state.sub,
        playing: true,
        zoomed: state.follow,
        wait: delay(
          state.zoomed ? list[state.pos] : undefined,
          list[pos],
          state.follow,
        ),
      };
    }
    case "step": {
      if (!state.playing) return state;
      const list = chains[state.chain];
      const pos = state.pos + 1;
      if (atEnd(list, pos))
        return { ...state, pos, playing: false, zoomed: false };
      return {
        ...state,
        pos,
        wait: delay(list[state.pos], list[pos], state.zoomed),
      };
    }
    case "follow":
      return {
        ...state,
        follow: !state.follow,
        zoomed: state.follow ? false : state.playing,
      };
    case "reset":
      return { ...state, zoomed: false };
  }
}
