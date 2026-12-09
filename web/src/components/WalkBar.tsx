import { memo } from "react";
import { useTranslation } from "react-i18next";
import {
  chains,
  domains,
  numberOf,
  selectedDifference,
  type ActiveChain,
} from "../data/types";
import { kinds, lanes } from "../logic/hints";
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

export function WalkBar() {
  const { t } = useTranslation();
  const { state, dispatch } = useWalk();
  const residues = chains[state.chain];
  const current = residues[state.pos];
  const domainName = current.d === "hinge" ? t("hinge") : current.d;
  const total = residues[residues.length - 1].n;
  const selected = selectedDifference(state.sel)?.d ?? state.sel;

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
          aria-valuetext={numberOf(current)}
          onChange={(event) =>
            dispatch({ type: "scrub", pos: event.currentTarget.valueAsNumber })
          }
        />
        <SiteLanes chain={state.chain} />
      </div>
      <div className="status">
        <p className="readout">
          <strong>{numberOf(current)}</strong>
          {t("separator")}
          {domainName}
          {t("separator")}
          {current.fr ? (
            <>
              <b>{current.fr}</b>{" "}
              <span className="fr-tag">{t("frameworkLetter")}</span>
            </>
          ) : current.aa ? (
            <b>{current.aa}</b>
          ) : (
            t("noLetter")
          )}
          {t("separator")}
          {t("residueCount", { n: current.n, total })}
        </p>
        <div className="status-actions">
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
    </div>
  );
}
