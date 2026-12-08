import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";
import { encodeView } from "./logic/url";
import {
  createWalkState,
  walkReducer,
  type WalkDispatch,
  type WalkState,
} from "./state";

const WalkContext = createContext<{
  state: WalkState;
  dispatch: WalkDispatch;
} | null>(null);

export function useWalk() {
  const walk = useContext(WalkContext);
  if (!walk) throw new Error("WalkProvider is required");
  return walk;
}

function followPreference() {
  try {
    return localStorage.getItem("follow") !== "off";
  } catch {
    return true;
  }
}

export function WalkProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(walkReducer, null, () =>
    createWalkState(location.search, followPreference()),
  );
  const { chain, pos, rep, sub, sel, iso, arms, follow, playing, wait } = state;

  useEffect(() => {
    const url = new URL(location.href);
    url.search = encodeView(
      { chain, pos, rep, sub, sel, iso, arms },
      url.search,
    ).toString();
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
  }, [chain, pos, rep, sub, sel, iso, arms]);

  useEffect(() => {
    try {
      localStorage.setItem("follow", follow ? "on" : "off");
    } catch {
      // Keep the selected setting for this visit.
    }
  }, [follow]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => dispatch({ type: "step" }), wait);
    return () => clearTimeout(timer);
  }, [playing, chain, pos, wait]);

  return (
    <WalkContext.Provider value={{ state, dispatch }}>
      {children}
    </WalkContext.Provider>
  );
}
