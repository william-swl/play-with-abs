import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import { chains } from "./data/types";
import { encodeView } from "./logic/url";
import { advance, speeds } from "./logic/walk";
import {
  createWalkState,
  walkReducer,
  type WalkDispatch,
  type WalkState,
} from "./state";

// The viewer consumes fractional positions directly. React owns the integer cursor.
function createProgress() {
  let current = 0;
  const listeners = new Set<(position: number) => void>();
  return {
    get: () => current,
    set(position: number) {
      if (position === current) return;
      current = position;
      for (const listener of listeners) listener(position);
    },
    subscribe(listener: (position: number) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const WalkContext = createContext<{
  state: WalkState;
  dispatch: WalkDispatch;
  progress: ReturnType<typeof createProgress>;
} | null>(null);

export function useWalk() {
  const walk = useContext(WalkContext);
  if (!walk) throw new Error("WalkProvider is required");
  return walk;
}

function preferences() {
  try {
    const speed = Number(localStorage.getItem("speed"));
    return createWalkState(
      location.search,
      localStorage.getItem("follow") !== "off",
      speeds.find((option) => option === speed),
    );
  } catch {
    return createWalkState(location.search, true);
  }
}

export function WalkProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(walkReducer, null, preferences);
  const [progress] = useState(createProgress);
  const {
    chain,
    pos,
    rep,
    sub,
    sel,
    iso,
    arms,
    eng,
    fold,
    num,
    partner,
    follow,
    playing,
    speed,
  } = state;
  const playback = useEffectEvent(() => ({ pos, speed }));

  useEffect(() => {
    const url = new URL(location.href);
    url.search = encodeView(
      { chain, pos, rep, sub, sel, iso, arms, eng, fold, num, partner },
      url.search,
    ).toString();
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
  }, [chain, pos, rep, sub, sel, iso, arms, eng, fold, num, partner]);

  useEffect(() => {
    try {
      localStorage.setItem("follow", follow ? "on" : "off");
      localStorage.setItem("speed", String(speed));
    } catch {
      // Keep the selected settings for this visit.
    }
  }, [follow, speed]);

  useLayoutEffect(() => {
    if (!playing && Math.floor(progress.get()) !== pos) progress.set(pos);
  }, [playing, pos, progress]);

  useEffect(() => {
    if (!playing) return;
    const end = chains[chain].length - 1;
    const start = playback().pos;
    let position =
      Math.floor(progress.get()) === start ? progress.get() : start;
    let previous: number | undefined;
    let frame: number;
    progress.set(position);
    const resetClock = () => {
      previous = undefined;
    };
    document.addEventListener("visibilitychange", resetClock);

    function tick(now: number) {
      const index = Math.floor(position);
      const delta = previous === undefined ? 0 : now - previous;
      previous = now;
      position = advance(position, delta, playback().speed, end);
      progress.set(position);
      const next = Math.floor(position);
      if (next !== index) dispatch({ type: "step", pos: next });
      if (position < end) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", resetClock);
    };
  }, [playing, chain, progress]);

  return (
    <WalkContext.Provider value={{ state, dispatch, progress }}>
      {children}
    </WalkContext.Provider>
  );
}
