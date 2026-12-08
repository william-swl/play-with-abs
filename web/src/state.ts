import type { Dispatch } from "react";
import {
  chains,
  domains,
  type ActiveChain,
  type Chain,
  type Display,
  type Domain,
} from "./data/types";
import { decodeView, type SharedView } from "./logic/url";
import { atEnd, delay, domainEnd } from "./logic/walk";

export interface WalkState extends SharedView {
  sel: Domain | null;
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
  | { type: "play" | "step" | "follow" | "reset" };
export type WalkDispatch = Dispatch<Action>;

export function createWalkState(search: string, follow: boolean): WalkState {
  return {
    ...decodeView(search),
    sel: null,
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
        sel: null,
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
        : { ...state, chain, pos, sel: null, playing: false };
    }
    case "select": {
      const chain = domains.H.some((domain) => domain === action.domain)
        ? "H"
        : "L";
      return {
        ...state,
        sel: action.domain,
        chain,
        pos: domainEnd(chains[chain], action.domain),
        playing: false,
      };
    }
    case "play": {
      if (state.playing) return { ...state, playing: false };
      const list = chains[state.chain];
      const pos = atEnd(list, state.pos) ? 0 : state.pos;
      return {
        ...state,
        pos,
        sel: null,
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
