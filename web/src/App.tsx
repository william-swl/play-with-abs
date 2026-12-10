import { useState, useSyncExternalStore } from "react";
import { Desktop } from "./components/Desktop";
import { NarrowNotice } from "./components/NarrowNotice";
import { TopBar } from "./components/TopBar";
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

  if (narrow) {
    return (
      <>
        <TopBar mode={mode} toggleMode={toggleMode} />
        <NarrowNotice />
      </>
    );
  }

  return (
    <WalkProvider>
      <Desktop mode={mode} toggleMode={toggleMode} />
    </WalkProvider>
  );
}
