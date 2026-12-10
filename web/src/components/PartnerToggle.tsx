import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { PartnerId } from "../data/types";
import { partnerIds } from "../logic/partners";
import { useWalk } from "../WalkProvider";

export function PartnerToggle({ ready }: { ready: PartnerId | null }) {
  const { t } = useTranslation();
  const {
    state: { partner },
    dispatch,
  } = useWalk();
  const label = useId();
  return (
    <div className="partner-toolbar">
      <span id={label}>{t("partners.label")}</span>
      <div className="seg" role="group" aria-labelledby={label}>
        <button
          type="button"
          aria-pressed={!partner}
          onClick={() => dispatch({ type: "partner", partner: null })}
        >
          {t("partners.none")}
        </button>
        {partnerIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === partner}
            onClick={() => dispatch({ type: "partner", partner: id })}
          >
            {t(`partners.${id}.name`)}
          </button>
        ))}
      </div>
      {ready && (
        <div className="partner-legend">
          <span className="partner-fc">1HZH Fc</span>
          <span className="partner-model">{t(`partners.${ready}.name`)}</span>
        </div>
      )}
    </div>
  );
}
