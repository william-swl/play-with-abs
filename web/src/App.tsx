import { useState, useSyncExternalStore } from "react";
import { NarrowNotice } from "./components/NarrowNotice";
import { TopBar } from "./components/TopBar";
import { Viewer3D } from "./components/Viewer3D";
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

  return (
    <>
      <TopBar mode={mode} toggleMode={toggleMode} />
      {narrow ? <NarrowNotice /> : <Viewer3D mode={mode} />}
    </>
  );
}
