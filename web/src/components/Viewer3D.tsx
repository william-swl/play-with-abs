import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  domains,
  chains,
  isDomain,
  type ActiveChain,
  type Display,
} from "../data/types";
import { foldDomains, isFoldDomain } from "../logic/numbering";
import type { Mode } from "../theme";
import type { createViewer } from "../viewer/viewer";
import { fullDepth, minDepth } from "../viewer/focus";
import { useWalk } from "../WalkProvider";
import { Callout } from "./Callout";
import { EngineeringBar } from "./EngineeringBar";
import "./Viewer3D.css";

type Viewer = Awaited<ReturnType<typeof createViewer>>;

const chainControls: [ActiveChain, "heavy" | "lightChain"][] = [
  ["H", "heavy"],
  ["L", "lightChain"],
];
const displays: Display[] = ["line", "cartoon", "surface"];

export function Viewer3D({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const { state, dispatch, progress } = useWalk();
  const { chain, pos, rep, sel, focus, depth, eng, fold } = state;
  const domain =
    fold ??
    (isDomain(sel) && domains[chain].some((item) => item === sel) ? sel : null);
  const currentDomain = focus
    ? chains[chain][pos].d
    : chain === "H"
      ? "VH"
      : "VL";
  const depthLabel = depth === fullDepth ? t("depthFull") : `${depth}%`;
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
          import("../viewer/viewer"),
          fetch(import.meta.env.BASE_URL + "igg1.cif", {
            signal: controller.signal,
          }).then((response) => {
            if (!response.ok)
              throw new Error(`Structure request failed (${response.status})`);
            return response.text();
          }),
        ]);
        if (controller.signal.aborted) return;

        instance = await createViewer(container, cif, (chain, index) =>
          dispatch({ type: "pick", chain, index }),
        );
        if (controller.signal.aborted) {
          instance.dispose();
          return;
        }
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
  }, [dispatch]);

  useEffect(() => {
    if (viewer) return progress.subscribe((value) => viewer.setProgress(value));
  }, [viewer, progress]);

  useEffect(() => {
    viewer?.show(
      { chain, pos, rep, domain, mode, focus, eng, fold },
      progress.get(),
    );
  }, [viewer, mode, chain, pos, rep, domain, focus, eng, fold, progress]);

  useEffect(() => {
    viewer?.focus(chain, focus, depth, fold);
  }, [viewer, chain, focus, depth, fold]);

  return (
    <>
      <div className="tools">
        <div className="seg" role="group" aria-label={t("chainChoice")}>
          {chainControls.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={chain === value}
              onClick={() => dispatch({ type: "chain", chain: value })}
            >
              {t(label)}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label={t("displayChoice")}>
          {displays.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={rep === value}
              onClick={() => dispatch({ type: "display", rep: value })}
            >
              {t(value)}
            </button>
          ))}
        </div>
        {!fold && (
          <span className="legend">
            <span>{t("nEnd")}</span>
            <i />
            <span>{t("cEnd")}</span>
          </span>
        )}
        <div className="fold-tools">
          {fold && (
            <label className="fold-domain">
              {t("fold.domain")}
              <select
                className="btn"
                value={fold}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (isFoldDomain(value))
                    dispatch({ type: "fold", domain: value });
                }}
              >
                {foldDomains.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain === "VL" ? "Vκ" : domain === "CL" ? "Cκ" : domain}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className="btn"
            aria-pressed={fold !== null}
            onClick={() =>
              dispatch({
                type: "fold",
                domain: fold
                  ? null
                  : isFoldDomain(currentDomain)
                    ? currentDomain
                    : "VH",
              })
            }
          >
            {t("fold.toggle")}
          </button>
        </div>
        <div className="depth-ctl">
          <label htmlFor="viewer-depth">{t("depth")}</label>
          <input
            id="viewer-depth"
            type="range"
            min={minDepth}
            max={fullDepth}
            value={depth}
            aria-valuetext={depthLabel}
            disabled={!viewer}
            onChange={(event) =>
              dispatch({
                type: "depth",
                depth: event.currentTarget.valueAsNumber,
              })
            }
          />
          <output htmlFor="viewer-depth">{depthLabel}</output>
        </div>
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
            onClick={() => {
              viewer?.reset();
              dispatch({ type: "reset" });
            }}
          >
            {t("reset")}
          </button>
        </div>
      </div>
      <EngineeringBar />
      <div className="view" ref={host}>
        <canvas
          className="structure"
          tabIndex={viewer ? 0 : -1}
          role="img"
          aria-label={t("canvas")}
          aria-hidden={!viewer}
        />
        <canvas className="trace" aria-hidden="true" hidden />
        <div className="marks" aria-hidden="true" hidden={!viewer} />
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
        <Callout />
        {eng && (
          <p className="panel eng-marker-note">{t("engineering.reference")}</p>
        )}
      </div>
    </>
  );
}
