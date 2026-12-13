import { memo, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import {
  chains,
  domains,
  searchSelectionAt,
  selectedDifference,
  type ActiveChain,
} from "../data/types";
import { kinds, lanes } from "../logic/hints";
import { readoutNumber } from "../logic/numbering";
import { speeds } from "../logic/walk";
import { useWalk } from "../WalkProvider";
import "./WalkBar.css";

// One row of site marks; a residue in several groups shows the first one in `lanes` order.
const SiteMarks = memo(function SiteMarks({ chain }: { chain: ActiveChain }) {
  const residues = chains[chain];
  return (
    <svg
      className="sites"
      viewBox={`0 0 ${residues.length} 1`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {residues.map((residue, i) => {
        const own = kinds(residue);
        const kind = lanes.find((lane) => own.includes(lane));
        return (
          kind && (
            <line
              key={i}
              data-kind={kind}
              x1={i + 0.5}
              x2={i + 0.5}
              y1={0}
              y2={1}
            />
          )
        );
      })}
    </svg>
  );
});

export function WalkBar({
  presentationReset,
}: {
  presentationReset?: () => void;
}) {
  const { t } = useTranslation();
  const { state, dispatch } = useWalk();
  const residues = chains[state.chain];
  const current = residues[state.pos];
  const selected =
    state.fold ??
    selectedDifference(state.sel)?.d ??
    (searchSelectionAt(state.sel, current) ? current.d : state.sel);
  // the slider fill repeats the N→C colouring only while the structure shows it
  const plain = state.fold !== null || state.partner !== null;
  const fill = {
    "--p": `${(state.pos / (residues.length - 1)) * 100}%`,
  } as CSSProperties;

  return (
    <div className="walk">
      <div className="playback">
        <button
          className="btn play"
          type="button"
          onClick={() => dispatch({ type: "play" })}
        >
          {t(state.playing ? "pause" : "play")}
        </button>
        <div className="seg speed" role="group" aria-label={t("speed")}>
          {speeds.map((speed) => (
            <button
              key={speed}
              type="button"
              aria-pressed={state.speed === speed}
              onClick={() => dispatch({ type: "speed", speed })}
            >
              {speed}×
            </button>
          ))}
        </div>
        <button
          className="btn follow"
          type="button"
          aria-pressed={state.follow}
          onClick={() => dispatch({ type: "follow" })}
        >
          {t("follow")}
        </button>
        <div className="seg step" role="group" aria-label={t("residueStep")}>
          <button
            type="button"
            aria-label={t("prevResidue")}
            disabled={state.pos === 0}
            onClick={() => dispatch({ type: "scrub", pos: state.pos - 1 })}
          >
            ◀
          </button>
          <button
            type="button"
            aria-label={t("nextResidue")}
            disabled={state.pos === residues.length - 1}
            onClick={() => dispatch({ type: "scrub", pos: state.pos + 1 })}
          >
            ▶
          </button>
        </div>
      </div>
      <div className="track">
        <div className="ruler">
          {domains[state.chain].map((domain) => (
            <button
              key={domain}
              type="button"
              aria-pressed={selected === domain}
              style={{ flex: residues.filter((r) => r.d === domain).length }}
              onClick={() => dispatch({ type: "select", domain })}
            >
              {domain === "hinge" ? t("hinge") : domain}
            </button>
          ))}
        </div>
        <SiteMarks chain={state.chain} />
        <input
          className={plain ? "walk-range is-plain" : "walk-range"}
          style={fill}
          type="range"
          min={0}
          max={residues.length - 1}
          value={state.pos}
          aria-label={t("residue")}
          aria-valuetext={readoutNumber(current)}
          onChange={(event) =>
            dispatch({ type: "scrub", pos: event.currentTarget.valueAsNumber })
          }
        />
        <div className="walk-bottom">
          <div className="letters" role="group" aria-label={t("sequenceStrip")}>
            {Array.from({ length: 49 }, (_, i) => {
              const index = state.pos + i - 24;
              const r = residues[index];
              if (!r)
                return <span key={i} className="gap" aria-hidden="true" />;
              const kind = r.fr
                ? "fr"
                : (kinds(r).find((item) => item !== "fr") ?? "");
              return (
                <button
                  key={i}
                  type="button"
                  className={i === 24 ? "cur" : ""}
                  aria-current={i === 24 ? "true" : undefined}
                  data-kind={kind}
                  aria-label={`${readoutNumber(r)} ${r.aa ?? r.fr ?? ""}`}
                  onClick={() => dispatch({ type: "scrub", pos: index })}
                >
                  {r.aa ?? r.fr ?? ""}
                </button>
              );
            })}
          </div>
          <div className="site-key" aria-hidden="true">
            {lanes.map((kind) => (
              <span key={kind} data-kind={kind}>
                {t(`lanes.${kind}`)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <button
        type="button"
        className="btn present-reset"
        onClick={presentationReset}
        disabled={!presentationReset}
      >
        {t("reset")}
      </button>
    </div>
  );
}
