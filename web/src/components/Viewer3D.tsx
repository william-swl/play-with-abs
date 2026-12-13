import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  domains,
  chains,
  isDomain,
  partners,
  type ActiveChain,
  type Display,
  type PartnerId,
} from "../data/types";
import type { ImageSource } from "../logic/export";
import { foldDomains, isFoldDomain } from "../logic/numbering";
import type { Mode } from "../theme";
import type { createViewer } from "../viewer/viewer";
import { fullDepth, minDepth } from "../viewer/focus";
import { useWalk } from "../WalkProvider";
import { Callout } from "./Callout";
import { EngineeringBar } from "./EngineeringBar";
import { PartnerToggle } from "./PartnerToggle";
import { WalkBar } from "./WalkBar";
import "./Viewer3D.css";

type Viewer = Awaited<ReturnType<typeof createViewer>>;

const chainControls: [ActiveChain, "heavy" | "lightChain"][] = [
  ["H", "heavy"],
  ["L", "lightChain"],
];
const displays: Display[] = ["line", "cartoon", "surface"];

export function Viewer3D({
  mode,
  onImageSource,
}: {
  mode: Mode;
  onImageSource: (source: ImageSource) => void;
}) {
  const { t } = useTranslation();
  const { state, dispatch, progress } = useWalk();
  const { chain, pos, rep, sel, focus, depth, eng, fold, partner } = state;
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
  const [attempt, retryPartner] = useState(0);
  const [result, setResult] = useState<{
    id: PartnerId;
    attempt: number;
    phase: "ready" | "error";
  } | null>(null);
  if (result && result.id !== partner) setResult(null);
  const phase =
    partner && result?.id === partner && result.attempt === attempt
      ? result.phase
      : "loading";
  const ready = phase === "ready" ? partner : null;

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

        instance = await createViewer(
          container,
          cif,
          (chain, index) => dispatch({ type: "pick", chain, index }),
          () => dispatch({ type: "select", part: "glycan" }),
        );
        if (controller.signal.aborted) {
          instance.dispose();
          return;
        }
        setViewer(instance);
        onImageSource({
          stage: container,
          capture: instance.capture,
          size: instance.exportSize,
        });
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
  }, [dispatch, onImageSource]);

  useEffect(() => {
    if (!viewer) return;
    let current = true;
    void viewer.setPartner(partner).then(
      () => {
        if (current && partner)
          setResult({ id: partner, attempt, phase: "ready" });
      },
      (error: unknown) => {
        if (!current || !partner) return;
        if (import.meta.env.DEV) console.error(error);
        setResult({ id: partner, attempt, phase: "error" });
      },
    );
    return () => {
      current = false;
    };
  }, [viewer, partner, attempt]);

  useEffect(() => {
    if (viewer) return progress.subscribe((value) => viewer.setProgress(value));
  }, [viewer, progress]);

  useEffect(() => {
    viewer?.show(
      { chain, pos, rep, domain, mode, focus, eng, fold, partner: ready },
      progress.get(),
    );
  }, [
    viewer,
    mode,
    chain,
    pos,
    rep,
    domain,
    focus,
    eng,
    fold,
    ready,
    progress,
  ]);

  useEffect(() => {
    viewer?.focus(chain, focus, depth, fold, ready);
  }, [viewer, chain, focus, depth, fold, ready]);

  function reset() {
    viewer?.reset();
    dispatch({ type: "reset" });
  }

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
        <div className="fold-tools">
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
        </div>
      </div>
      <div className="tools viewer-options">
        <PartnerToggle ready={ready} />
        <EngineeringBar />
      </div>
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
        <Callout ready={Boolean(viewer)} />
        <div className="view-corner">
          <div className="camera">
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
              <button type="button" disabled={!viewer} onClick={reset}>
                {t("reset")}
              </button>
            </div>
          </div>
          {viewer && partner && phase !== "ready" && (
            <div className="panel partner-status">
              {phase === "error" ? (
                <>
                  <p role="alert">{t("partners.error")}</p>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => retryPartner((version) => version + 1)}
                  >
                    {t("retry")}
                  </button>
                </>
              ) : (
                <p role="status">{t("partners.loading")}</p>
              )}
            </div>
          )}
          {(eng || ready) && (
            <div className="viewer-notes">
              {ready && (
                <p className="panel eng-marker-note partner-tag">
                  {t("partners.alignment", {
                    pdb: partners[ready].pdb,
                    rmsd: partners[ready].rmsd.toFixed(2),
                  })}
                </p>
              )}
              {eng && (
                <p className="panel eng-marker-note">
                  {t("engineering.reference")}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <WalkBar presentationReset={viewer ? reset : undefined} />
    </>
  );
}
