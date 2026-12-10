import { useState, useSyncExternalStore } from "react";
import { DifferenceAlignment } from "./components/DifferenceAlignment";
import { FunctionTable } from "./components/FunctionTable";
import { NarrowNotice } from "./components/NarrowNotice";
import { NumberingCompare } from "./components/NumberingCompare";
import { QuickJump } from "./components/QuickJump";
import { TopBar } from "./components/TopBar";
import { Stage } from "./components/Stage";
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
      <TopBar mode={mode} toggleMode={toggleMode}>
        <QuickJump />
      </TopBar>
      <main className="app">
        <Stage mode={mode} />
        <div className="below">
          <NumberingCompare />
          <DifferenceAlignment />
          <FunctionTable />
        </div>
      </main>
    </WalkProvider>
  );
}
