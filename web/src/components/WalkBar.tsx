import { memo } from "react";
import { useTranslation } from "react-i18next";
import {
  chains,
  domains,
  searchSelectionAt,
  selectedDifference,
  type ActiveChain,
} from "../data/types";
import { kinds, lanes } from "../logic/hints";
import { numberingChoices, readoutNumber } from "../logic/numbering";
import { speeds } from "../logic/walk";
import { useWalk } from "../WalkProvider";
import "./WalkBar.css";

const SiteLanes = memo(function SiteLanes({ chain }: { chain: ActiveChain }) {
  const { t } = useTranslation();
  const residues = chains[chain];
  const memberships = residues.map(kinds);
  return (
    <div>
      {lanes.map((kind) => {
        const marks = memberships.flatMap((groups, i) =>
          groups.includes(kind) ? [i + 0.5] : [],
        );
        return (
          marks.length > 0 && (
            <div className="lane" data-kind={kind} key={kind}>
              <span>{t(`lanes.${kind}`)}</span>
              <svg
                viewBox={`0 0 ${residues.length} 1`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {marks.map((x) => (
                  <line key={x} x1={x} x2={x} y1={0} y2={1} />
                ))}
              </svg>
            </div>
          )
        );
      })}
    </div>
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

  return (
    <div className="walk">
      <button
        className="btn play"
        type="button"
        onClick={() => dispatch({ type: "play" })}
      >
        {t(state.playing ? "pause" : "play")}
      </button>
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
        <input
          type="range"
          min={0}
          max={residues.length - 1}
          value={state.pos}
          aria-label={t("residue")}
          aria-valuetext={readoutNumber(current, state.num)}
          onChange={(event) =>
            dispatch({ type: "scrub", pos: event.currentTarget.valueAsNumber })
          }
        />
        <SiteLanes chain={state.chain} />
      </div>
      <button
        type="button"
        className="btn present-reset"
        onClick={presentationReset}
        disabled={!presentationReset}
      >
        {t("reset")}
      </button>
      <div className="walk-bottom">
        <div className="letters" aria-hidden="true">
          {Array.from({ length: 49 }, (_, i) => {
            const r = residues[state.pos + i - 24];
            return (
              <span
                key={i}
                className={i === 24 ? "cur" : ""}
                data-kind={
                  r?.fr
                    ? "fr"
                    : r
                      ? (kinds(r).find((kind) => kind !== "fr") ?? "")
                      : ""
                }
              >
                {r ? (r.aa ?? r.fr ?? "•") : ""}
              </span>
            );
          })}
        </div>
        <div className="status-actions">
          <div
            className="seg numbering-choice"
            role="group"
            aria-label={t("numbering.system")}
            inert={!current.kabat}
          >
            {numberingChoices.map((num) => (
              <button
                type="button"
                key={num}
                aria-pressed={state.num === num}
                onClick={() => dispatch({ type: "numbering", num })}
              >
                {t(`numbering.choices.${num}`)}
              </button>
            ))}
          </div>
          <button
            className="btn"
            type="button"
            aria-pressed={state.follow}
            onClick={() => dispatch({ type: "follow" })}
          >
            {t("follow")}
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
        </div>
      </div>
    </div>
  );
}
