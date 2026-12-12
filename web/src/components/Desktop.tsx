import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ImageSource } from "../logic/export";
import type { Mode } from "../theme";
import { DifferenceAlignment } from "./DifferenceAlignment";
import { Footer } from "./Footer";
import { ExportMenu } from "./ExportMenu";
import { FunctionTable } from "./FunctionTable";
import { NumberingCompare } from "./NumberingCompare";
import { QuickJump } from "./QuickJump";
import { Stage } from "./Stage";
import { TopBar } from "./TopBar";
import "./Desktop.css";

export function Desktop({
  mode,
  toggleMode,
}: {
  mode: Mode;
  toggleMode: () => void;
}) {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const intent = useRef(false);
  const native = useRef(false);
  const [presenting, setPresenting] = useState(false);
  const [source, setSource] = useState<ImageSource | null>(null);

  function present(next: boolean) {
    const container = root.current;
    intent.current = next;
    setPresenting(next);
    if (next) {
      void container
        ?.requestFullscreen?.()
        .then(() => {
          if (!intent.current && document.fullscreenElement === container)
            return document.exitFullscreen();
        })
        .catch(() => {
          /* The CSS layout also works without native fullscreen. */
        });
    } else if (document.fullscreenElement === container) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }

  useEffect(() => {
    const container = root.current;
    function onFullscreen() {
      if (document.fullscreenElement === container) {
        native.current = true;
      } else if (native.current) {
        native.current = false;
        intent.current = false;
        setPresenting(false);
      }
    }
    function onEscape(event: KeyboardEvent) {
      if (
        !intent.current ||
        event.key !== "Escape" ||
        event.defaultPrevented ||
        container?.querySelector("dialog[open], :popover-open")
      )
        return;
      event.preventDefault();
      present(false);
    }
    document.addEventListener("fullscreenchange", onFullscreen);
    document.addEventListener("keydown", onEscape);
    return () => {
      intent.current = false;
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.removeEventListener("keydown", onEscape);
      if (document.fullscreenElement === container)
        void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  return (
    <div className={presenting ? "presentation" : undefined} ref={root}>
      <TopBar
        mode={mode}
        toggleMode={toggleMode}
        actions={
          <div className="presentation-actions">
            <button
              className="btn"
              type="button"
              aria-pressed={presenting}
              onClick={() => present(!presenting)}
            >
              {t(presenting ? "export.exit" : "export.present")}
            </button>
            <ExportMenu source={source} scope={root} />
          </div>
        }
      >
        <QuickJump />
      </TopBar>
      <main className="app">
        <Stage mode={mode} onImageSource={setSource} />
        <div className="below">
          <NumberingCompare />
          <DifferenceAlignment />
          <FunctionTable />
        </div>
      </main>
      <Footer />
    </div>
  );
}
