import type { Dispatch } from "react";
import {
  chains,
  folds,
  partners,
  differenceId,
  selectedDifference,
  domains,
  isDomain,
  isDifferenceSelection,
  searchSelectionAt,
  type Arms,
  type Isoform,
  type Part,
  type PartnerId,
  type Subclass,
  type ActiveChain,
  type Chain,
  type Display,
  type Domain,
  type EngineeringId,
  type FoldDomain,
  type SearchSelection,
} from "./data/types";
import { compatibleEngineering, engineeringTarget } from "./logic/engineering";
import { partnerPosition } from "./logic/partners";
import { foldTarget, isFoldDomain } from "./logic/numbering";
import { decodeView, type SharedView } from "./logic/url";
import { atEnd, domainStart, type Speed } from "./logic/walk";
import {
  domainDepth,
  fullDepth,
  minDepth,
  residueDepth,
  type FocusTarget,
} from "./viewer/focus";

export interface WalkState extends SharedView {
  playing: boolean;
  follow: boolean;
  speed: Speed;
  depth: number;
  focus: FocusTarget | null;
  // True right after a preset is chosen; any later selection puts its own card first.
  engCard: boolean;
}

export type Action =
  | { type: "chain"; chain: ActiveChain }
  | { type: "display"; rep: Display }
  | { type: "speed"; speed: Speed }
  | { type: "depth"; depth: number }
  | { type: "scrub"; pos: number }
  | { type: "step"; pos: number }
  | {
      type: "pick";
      chain: Chain;
      index: number;
      selection?: SearchSelection;
    }
  | { type: "select"; domain: Domain }
  | { type: "select"; eu: number }
  | { type: "select"; part: Part; sub?: Subclass }
  | { type: "select"; sub: Subclass }
  | { type: "iso"; iso: Isoform }
  | { type: "arms"; arms: Arms }
  | { type: "engineering"; eng: EngineeringId | null }
  | { type: "partner"; partner: PartnerId | null }
  | { type: "partner-site"; eu: number }
  | { type: "fold"; domain: FoldDomain | null }
  | { type: "play" | "follow" | "reset" };
export type WalkDispatch = Dispatch<Action>;

export function createWalkState(
  search: string,
  follow: boolean,
  speed: Speed = 1,
): WalkState {
  const view = decodeView(search);
  const { chain, pos, sel } = view;
  const residue = chains[chain][pos];
  const focus: FocusTarget | null = view.partner
    ? null
    : view.fold
      ? { domain: view.fold }
      : isDomain(sel) && residue.d === sel
        ? { domain: sel }
        : searchSelectionAt(sel, residue) ||
            (sel === "glycan" && residue.sites?.includes("glycan"))
          ? { chain, focusPos: pos }
          : null;
  return {
    ...view,
    playing: false,
    follow,
    speed,
    depth: !focus ? fullDepth : "domain" in focus ? domainDepth : residueDepth,
    focus,
    engCard: view.eng !== null,
  };
}

export function walkReducer(state: WalkState, action: Action): WalkState {
  switch (action.type) {
    case "partner": {
      const { partner } = action;
      if (!partner) return { ...state, partner: null };
      if (partner === state.partner) return state;
      return {
        ...state,
        partner,
        chain: "H",
        pos: partnerPosition(partners[partner].anchor),
        sub: "IgG1",
        sel: null,
        eng: compatibleEngineering(state.eng, "IgG1"),
        fold: null,
        playing: false,
        focus: null,
        depth: fullDepth,
        engCard: false,
      };
    }
    case "partner-site": {
      const landmark = state.partner
        ? partners[state.partner].landmarks.find(({ eu }) => eu === action.eu)
        : undefined;
      const pos = partnerPosition(action.eu);
      if (!state.partner || !landmark || pos < 0) return state;
      // The landmark records which heavy chain touches the partner; keep the cursor there.
      const focusPos = chains[landmark.chain].findIndex(
        (r) => r.eu === action.eu,
      );
      return {
        ...state,
        chain: "H",
        pos,
        sel: null,
        playing: false,
        focus: focusPos < 0 ? null : { chain: landmark.chain, focusPos },
        engCard: false,
      };
    }
    case "fold":
      if (action.domain === null)
        return { ...state, fold: null, engCard: false };
      return {
        ...state,
        ...foldTarget(action.domain),
        eng: null,
        partner: null,
        fold: action.domain,
        playing: false,
        focus: { domain: action.domain },
        depth: domainDepth,
        engCard: false,
      };
    case "engineering": {
      const eng = action.eng;
      if (state.partner && (!eng || compatibleEngineering(eng, "IgG1"))) {
        return { ...state, eng, playing: false, engCard: eng !== null };
      }
      if (!eng) {
        if (!state.eng) return state;
        return {
          ...state,
          eng,
          sel: state.sub,
          playing: false,
          focus: null,
          depth: fullDepth,
          engCard: false,
        };
      }
      const target = engineeringTarget(eng);
      return {
        ...state,
        ...target,
        eng,
        partner: null,
        fold: null,
        arms: eng === "s228p" ? "own" : state.arms,
        playing: false,
        focus:
          target.sel === "glycan"
            ? { chain: "H", focusPos: target.pos }
            : { domain: target.sel },
        depth: target.sel === "glycan" ? residueDepth : domainDepth,
        engCard: true,
      };
    }
    case "chain":
      return {
        ...state,
        chain: action.chain,
        pos: 0,
        fold:
          state.fold && folds[state.fold].chain === action.chain
            ? state.fold
            : null,
        sel: state.sub,
        playing: false,
        focus: null,
        depth: fullDepth,
        engCard: false,
      };
    case "display":
      return { ...state, rep: action.rep };
    case "speed":
      return { ...state, speed: action.speed };
    case "depth":
      return {
        ...state,
        depth: Math.max(minDepth, Math.min(action.depth, fullDepth)),
      };
    case "scrub": {
      const { focus, chain } = state;
      if (action.pos === state.pos)
        return { ...state, playing: false, engCard: false };
      const domain = chains[chain][action.pos].d;
      // A residue focus stays on the chain it was picked on, so K and M do not jump back.
      const physical =
        focus && "focusPos" in focus && focus.chain !== chain
          ? chains[focus.chain].findIndex(
              (r) => r.n === chains[chain][action.pos].n,
            )
          : -1;
      const target = !focus
        ? null
        : "domain" in focus
          ? { domain }
          : physical >= 0
            ? { chain: focus.chain, focusPos: physical }
            : { chain, focusPos: action.pos };
      return {
        ...state,
        pos: action.pos,
        partner:
          (chains[chain][action.pos].eu ?? 0) >= 231 ? state.partner : null,
        playing: false,
        focus: target,
        engCard: false,
        sel:
          isDifferenceSelection(state.sel) ||
          isDomain(state.sel) ||
          searchSelectionAt(state.sel, chains[chain][state.pos])
            ? state.sub
            : state.sel,
      };
    }
    case "pick": {
      const chain = action.chain === "H" || action.chain === "K" ? "H" : "L";
      const target = chains[action.chain][action.index];
      if (!target) return state;
      const pos = chains[chain].findIndex((r) => r.n === target.n);
      const partner =
        chain === "H" && (target.eu ?? 0) >= 231 ? state.partner : null;
      const fold =
        action.chain === chain && state.fold === target.d ? state.fold : null;
      return pos < 0
        ? state
        : {
            ...state,
            chain,
            pos,
            partner,
            fold,
            sel:
              searchSelectionAt(action.selection ?? null, chains[chain][pos]) ??
              state.sub,
            playing: false,
            focus: fold
              ? { domain: fold }
              : { chain: action.chain, focusPos: action.index },
            depth: fold || partner ? state.depth : residueDepth,
            engCard: false,
          };
    }
    case "select": {
      if ("eu" in action) {
        const sel = differenceId(action.eu);
        const site = selectedDifference(sel);
        if (!site) return state;
        const pos = chains.H.findIndex((r) => r.eu === site.eu);
        return {
          ...state,
          chain: "H",
          pos,
          sel,
          partner: null,
          fold: null,
          playing: false,
          focus: { chain: "H", focusPos: pos },
          depth: residueDepth,
          engCard: false,
        };
      }
      const sub = "sub" in action ? (action.sub ?? state.sub) : state.sub;
      const eng = compatibleEngineering(state.eng, sub);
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
          eng,
          partner: null,
          fold: state.fold && isFoldDomain(sel) ? sel : null,
          sel,
          chain,
          pos: domainStart(chains[chain], sel),
          playing: false,
          focus: { domain: sel },
          depth: domainDepth,
          engCard: false,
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
        return {
          ...state,
          sub,
          eng,
          partner: null,
          fold: null,
          sel,
          chain: "H",
          pos,
          playing: false,
          focus: { chain: "H", focusPos: pos },
          depth: residueDepth,
          engCard: false,
        };
      }
      return {
        ...state,
        sub,
        eng,
        partner: null,
        fold: null,
        sel,
        playing: false,
        focus: null,
        depth: fullDepth,
        engCard: false,
      };
    }
    case "iso":
      return {
        ...state,
        sub: "IgG2",
        eng: null,
        partner: null,
        fold: null,
        iso: action.iso,
        sel: action.iso === "A" ? "IgG2" : "ssB",
        playing: false,
        focus: null,
        depth: fullDepth,
        engCard: false,
      };
    case "arms":
      if (state.eng === "s228p") return state;
      return {
        ...state,
        sub: "IgG4",
        eng: null,
        partner: null,
        fold: null,
        arms: action.arms,
        sel: "IgG4",
        playing: false,
        focus: null,
        depth: fullDepth,
        engCard: false,
      };
    case "play": {
      if (state.playing) return { ...state, playing: false };
      const list = chains[state.chain];
      const pos = atEnd(list, state.pos) ? 0 : state.pos;
      return {
        ...state,
        pos,
        partner: null,
        fold: null,
        sel: state.sub,
        playing: true,
        focus: state.follow ? { domain: list[pos].d } : null,
        depth:
          state.follow &&
          (!state.focus || pos === 0 || "focusPos" in state.focus)
            ? domainDepth
            : !state.follow && state.focus
              ? fullDepth
              : state.depth,
        engCard: false,
      };
    }
    case "step": {
      if (!state.playing) return state;
      const list = chains[state.chain];
      const pos = action.pos;
      if (atEnd(list, pos))
        return {
          ...state,
          pos: list.length - 1,
          playing: false,
          focus: null,
          depth: fullDepth,
        };
      return {
        ...state,
        pos,
        focus:
          state.focus &&
          "domain" in state.focus &&
          state.follow &&
          state.focus.domain !== list[pos].d
            ? { domain: list[pos].d }
            : state.focus,
      };
    }
    case "follow":
      // Outside playback the switch only changes what playback will do later.
      if (state.fold || state.partner || !state.playing)
        return { ...state, follow: !state.follow };
      return {
        ...state,
        follow: !state.follow,
        focus:
          !state.follow && state.playing
            ? { domain: chains[state.chain][state.pos].d }
            : null,
        depth: !state.follow && state.playing ? domainDepth : fullDepth,
      };
    case "reset":
      // Reset view only restores the camera frame; modes stay as the user left them.
      return { ...state, focus: null, depth: fullDepth };
  }
}
