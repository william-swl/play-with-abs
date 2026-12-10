import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { engineeringIds } from "../logic/engineering";
import { useWalk } from "../WalkProvider";
import "./EngineeringBar.css";

export function EngineeringBar() {
  const { t } = useTranslation();
  const {
    state: { eng },
    dispatch,
  } = useWalk();
  const label = useId();
  const [open, setOpen] = useState(eng !== null);
  return (
    <details
      className="engineering"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="btn" id={label}>
        {t("engineering.toggle")}
      </summary>
      <div className="eng-options" role="group" aria-labelledby={label}>
        <button
          className="btn"
          type="button"
          aria-pressed={eng === null}
          onClick={() => dispatch({ type: "engineering", eng: null })}
        >
          {t("engineering.natural")}
        </button>
        {engineeringIds.map((id) => (
          <button
            className="btn"
            key={id}
            type="button"
            data-substitution={id !== "afucosylation"}
            aria-pressed={eng === id}
            onClick={() => dispatch({ type: "engineering", eng: id })}
          >
            {t(`engineering.presets.${id}.label`)}
          </button>
        ))}
      </div>
    </details>
  );
}
