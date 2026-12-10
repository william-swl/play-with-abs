import { memo } from "react";
import { useTranslation } from "react-i18next";
import {
  hinge,
  type Arms,
  type Card,
  type Isoform,
  type Subclass,
} from "../data/types";
import { diagram, type Shape } from "../logic/diagram";
import type { WalkDispatch } from "../state";

export function DiagramShape({
  shape,
  hit = true,
}: {
  shape: Shape;
  hit?: boolean;
}) {
  switch (shape.type) {
    case "rect":
      return (
        <rect
          className="shape"
          x={shape.x}
          y={shape.y}
          width={shape.w}
          height={shape.h}
          rx={12}
          transform={shape.transform}
        />
      );
    case "bond": {
      const line = {
        x1: shape.from[0],
        y1: shape.from[1],
        x2: shape.to[0],
        y2: shape.to[1],
      };
      return (
        <>
          {hit && <line className="hit" {...line} />}
          <line className="bond" {...line} />
        </>
      );
    }
    case "loop":
      return (
        <>
          {hit && <path className="hit" d={shape.d} />}
          <path className="bond loop" d={shape.d} />
        </>
      );
    case "strand":
      return (
        <>
          <path className="hit" d={shape.d} />
          <path className="strand" d={shape.d} />
        </>
      );
    case "glycan":
      return <path className="shape" d={shape.d} />;
    case "fucose-cut":
      return <path className="eng-fucose-cut" d={shape.d} />;
  }
}

interface Props {
  sub: Subclass;
  iso: Isoform;
  arms: Arms;
  selected: Card | null;
  afucosylated: boolean;
  dispatch: WalkDispatch;
}

export const SubclassDiagram = memo(function SubclassDiagram({
  sub,
  iso,
  arms,
  selected,
  afucosylated,
  dispatch,
}: Props) {
  const { t } = useTranslation();
  const { groups, hhCount } = diagram(sub, iso, arms, afucosylated);
  return (
    <>
      <svg viewBox="-20 0 340 400" role="group" aria-label={sub}>
        {groups.map(({ offset, parts }, i) => (
          <g key={i} transform={`translate(${offset} 0)`}>
            {parts.map(({ id, className, shapes }) => {
              const on = selected === id;
              const select = () => dispatch({ type: "select", part: id, sub });
              return (
                <g
                  key={id}
                  className={`part ${className ?? ""}${on ? " is-on" : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${sub} ${id === "glycan" && afucosylated ? t("engineering.noFucose") : t(`cards.${id}.name`)}`}
                  aria-pressed={on}
                  onClick={select}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      select();
                    }
                  }}
                >
                  {shapes.map((shape, index) => (
                    <DiagramShape key={index} shape={shape} />
                  ))}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <div className="facts">
        <span>
          {t("hingeAa")} <b>{hinge[sub].length}</b>
        </span>
        {t("separator")}
        <span>
          {t("bonds")} <b>{hhCount}</b>
        </span>
      </div>
    </>
  );
});
