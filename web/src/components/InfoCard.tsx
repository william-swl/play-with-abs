import { useTranslation } from "react-i18next";
import {
  cl,
  hinge,
  isDifferenceSelection,
  selectedDifference,
  subclasses,
} from "../data/types";
import { isoformSource, sources, subclassReferences } from "../logic/sources";
import { useWalk } from "../WalkProvider";
import "./InfoCard.css";

export function InfoCard() {
  const { t } = useTranslation();
  const {
    state: { sub, sel },
  } = useWalk();
  const site = selectedDifference(sel);
  const card = isDifferenceSelection(sel) ? null : sel;
  const [sourceName, sourceUrl] =
    card === "ssB" ? isoformSource : sources.glycan;
  const rows = [...subclasses, t("allotype")];
  return (
    <aside className="details-rail">
      <div className="panel card" aria-live="polite">
        {site && (
          <>
            <h2>
              EU {site.eu}, {site.d}
            </h2>
            <p>{t("differs")}</p>
            <p className="seqline">
              {rows.map((label, index) => (
                <span className="sequence-row" key={label}>
                  {label}{" "}
                  {site.aa[index] === "-" ? "−" : (site.aa[index] ?? "−")}
                </span>
              ))}
            </p>
            <p>
              {t("sourceLabel")} UniProt{" "}
              {subclassReferences.map(({ accession, url }, i) => (
                <span key={accession}>
                  {i > 0 && t("separator")}
                  <a href={url}>{accession}</a>
                </span>
              ))}
            </p>
          </>
        )}
        {card && (
          <>
            <h2>
              {subclasses.some((id) => id === card) ? "" : sub + " "}
              {t(`cards.${card}.name`)}
            </h2>
            <p>{t(`cards.${card}.body`)}</p>
            {card === "hinge" && <p className="seqline">{hinge[sub]}</p>}
            {card === "CL" && (
              <p className="seqline">
                κ {cl.kappa}
                <br />λ {cl.lambda}
              </p>
            )}
            <details key={card}>
              <summary>{t("background")}</summary>
              <p>{t(`cards.${card}.more`)}</p>
            </details>
            <p>
              {t("sourceLabel")} <a href={sourceUrl}>{sourceName}</a>
            </p>
          </>
        )}
        {!site && !card && <p>{t("emptyCard")}</p>}
      </div>
      <p className="hint">{t("viewNote")}</p>
    </aside>
  );
}
