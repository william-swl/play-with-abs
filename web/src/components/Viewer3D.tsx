import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import igg from "../data/igg.json";
import type { IggData } from "../data/types";
import type { Mode } from "../theme";
import type { createViewer } from "../viewer/src.js";
import "./Viewer3D.css";

type Viewer = Awaited<ReturnType<typeof createViewer>>;

const { chains }: IggData = igg;
const initialView = {
  chain: "H",
  pos: chains.H.length - 1,
  domain: null,
  rep: "line",
};

export function Viewer3D({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<Viewer>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = host.current!;
    const controller = new AbortController();
    let instance: Viewer | undefined;

    async function load() {
      try {
        const [{ createViewer }, cif] = await Promise.all([
          import("../viewer/src.js"),
          fetch(import.meta.env.BASE_URL + "igg1.cif", {
            signal: controller.signal,
          }).then((response) => {
            if (!response.ok)
              throw new Error(`Structure request failed (${response.status})`);
            return response.text();
          }),
        ]);
        if (controller.signal.aborted) return;

        instance = await createViewer(container, chains, cif, () => {});
        if (controller.signal.aborted) {
          instance.dispose();
          return;
        }
        instance.show(initialView);
        setViewer(instance);
      } catch (error) {
        instance?.dispose();
        if (controller.signal.aborted) return;
        if (import.meta.env.DEV) console.error(error);
        setFailed(true);
      }
    }

    void load();
    return () => {
      controller.abort();
      instance?.dispose();
    };
  }, []);

  useEffect(() => {
    viewer?.show(initialView);
  }, [viewer, mode]);

  return (
    <main className="viewer">
      <div className="tools">
        <div className="seg">
          <button
            type="button"
            aria-label={t("zoomIn")}
            disabled={!viewer}
            onClick={() => viewer?.zoom(1.2)}
          >
            +
          </button>
          <button
            type="button"
            aria-label={t("zoomOut")}
            disabled={!viewer}
            onClick={() => viewer?.zoom(1 / 1.2)}
          >
            −
          </button>
          <button
            type="button"
            disabled={!viewer}
            onClick={() => viewer?.reset()}
          >
            {t("reset")}
          </button>
        </div>
      </div>
      <div className="view" ref={host} aria-busy={!viewer && !failed}>
        <canvas
          className="structure"
          tabIndex={viewer ? 0 : -1}
          role="img"
          aria-label={t("canvas")}
          aria-hidden={!viewer}
        />
        <canvas className="trace" aria-hidden="true" hidden />
        <div className="marks" aria-hidden="true" hidden />
        {!viewer && (
          <div className="over">
            {failed ? (
              <div className="msg">
                <p role="alert">{t("viewError")}</p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => window.location.reload()}
                >
                  {t("retry")}
                </button>
              </div>
            ) : (
              <div className="skeleton" role="status">
                <span className="visually-hidden">{t("viewLoading")}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
