import { useState, useSyncExternalStore } from "react";
import { Desktop } from "./components/Desktop";
import { NarrowNotice } from "./components/NarrowNotice";
import { WalkProvider } from "./WalkProvider";
import { setTheme, type Mode } from "./theme";

const narrowViewport = matchMedia("(width < 1024px)");

function subscribeToViewport(notify: () => void) {
  narrowViewport.addEventListener("change", notify);
  return () => narrowViewport.removeEventListener("change", notify);
}

export function App({ initialMode }: { initialMode: Mode }) {
  const [mode, setMode] = useState(initialMode);
  const narrow = useSyncExternalStore(
    subscribeToViewport,
    () => narrowViewport.matches,
  );

  function toggleMode() {
    const next = mode === "dark" ? "light" : "dark";
    setTheme(next);
    setMode(next);
  }

  // The desktop app stays mounted under the notice, so widening the window again
  // restores the 3D scene, cursor and overlays instead of starting over.
  return (
    <>
      <div inert={narrow}>
        <WalkProvider>
          <Desktop mode={mode} toggleMode={toggleMode} />
        </WalkProvider>
      </div>
      {narrow && <NarrowNotice />}
    </>
  );
}
