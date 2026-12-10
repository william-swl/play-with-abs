import { useTranslation } from "react-i18next";
import {
  armStates,
  chains,
  isoforms,
  isCard,
  isDifferenceSelection,
  searchSelectionAt,
  selectedDifference,
  subclasses,
  type Arms,
} from "../data/types";
import { armDetail } from "../logic/diagram";
import { useWalk } from "../WalkProvider";
import { DiagramShape, SubclassDiagram } from "./SubclassDiagram";
import "./SubclassRail.css";

const isoformLabel = { A: "A", AB: "A/B", B: "B" };

function HingeDetail({ arms, locked }: { arms: Arms; locked: boolean }) {
  const { t } = useTranslation();
  const { xs, bonds, exchanged, labels, markY } = armDetail(arms, locked);
  return (
    <figure className="closeup">
      <svg viewBox="0 0 240 112" aria-hidden="true">
        {xs.map((x, i) => (
          <line
            className={exchanged && i === 1 ? "strand is-other" : "strand"}
            key={x}
            x1={x}
            x2={x}
            y1={8}
            y2={104}
          />
        ))}
        {bonds.map((shape, i) => (
          <DiagramShape key={i} shape={shape} hit={false} />
        ))}
        {labels.map(([label, y]) => (
          <text
            key={label}
            x={xs[0] - 10}
            y={y + 4}
            textAnchor="end"
            className={y === markY ? "eng-hinge" : undefined}
          >
            {label}
          </text>
        ))}
        {markY !== null &&
          xs.map((x) => (
            <circle
              key={x}
              className="eng-hinge-point"
              cx={x}
              cy={markY}
              r={4}
            />
          ))}
      </svg>
      <figcaption>
        {locked ? t("engineering.lock") : t(`armNotes.${arms}`)}
      </figcaption>
    </figure>
  );
}

export function SubclassRail() {
  const { t } = useTranslation();
  const {
    state: { sub, sel, iso, arms, chain, pos, eng, fold },
    dispatch,
  } = useWalk();
  const selected =
    fold ??
    (isDifferenceSelection(sel)
      ? (selectedDifference(sel)?.d ?? null)
      : isCard(sel)
        ? sel
        : searchSelectionAt(sel, chains[chain][pos])
          ? chains[chain][pos].d
          : null);
  return (
    <nav className="rail" aria-labelledby="subs-title">
      <h2 id="subs-title">{t("subs")}</h2>
      <div className="four">
        {subclasses.map((id) => (
          <div className="col" key={id} data-current={id === sub}>
            <button
              className="name"
              type="button"
              aria-pressed={id === sub}
              onClick={() => dispatch({ type: "select", sub: id })}
            >
              {id}
            </button>
            <SubclassDiagram
              sub={id}
              iso={id === "IgG2" ? iso : "A"}
              arms={id === "IgG4" ? arms : "own"}
              selected={id === sub ? selected : null}
              afucosylated={id === sub && eng === "afucosylation"}
              dispatch={dispatch}
            />
          </div>
        ))}
      </div>
      <div className="variant">
        {sub === "IgG2" && (
          <>
            <span>{t("iso")}</span>
            <div className="seg" role="group" aria-label={t("iso")}>
              {isoforms.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === iso}
                  onClick={() => dispatch({ type: "iso", iso: id })}
                >
                  {isoformLabel[id]}
                </button>
              ))}
            </div>
          </>
        )}
        {sub === "IgG4" && (
          <>
            <span>{t("arms")}</span>
            <div className="seg" role="group" aria-label={t("arms")}>
              {armStates.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === arms}
                  disabled={eng === "s228p"}
                  onClick={() => dispatch({ type: "arms", arms: id })}
                >
                  {t(id)}
                </button>
              ))}
            </div>
            <HingeDetail arms={arms} locked={eng === "s228p"} />
          </>
        )}
        {eng === "afucosylation" && (
          <span className="eng-site">{t("engineering.noFucose")}</span>
        )}
      </div>
      <p className="hint">{t("subsHint")}</p>
    </nav>
  );
}
