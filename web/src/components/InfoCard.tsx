import { useTranslation } from "react-i18next";
import { cl, hinge, subclasses } from "../data/types";
import { isoformSource, sources } from "../logic/sources";
import { useWalk } from "../WalkProvider";
import "./InfoCard.css";

export function InfoCard() {
  const { t } = useTranslation();
  const {
    state: { sub, sel },
  } = useWalk();
  const [sourceName, sourceUrl] =
    sel === "ssB" ? isoformSource : sources.glycan;
  return (
    <aside className="details-rail">
      <div className="panel card" aria-live="polite">
        {sel === null ? (
          <p>{t("emptyCard")}</p>
        ) : (
          <>
            <h2>
              {subclasses.some((id) => id === sel) ? "" : sub + " "}
              {t(`cards.${sel}.name`)}
            </h2>
            <p>{t(`cards.${sel}.body`)}</p>
            {sel === "hinge" && <p className="seqline">{hinge[sub]}</p>}
            {sel === "CL" && (
              <p className="seqline">
                κ {cl.kappa}
                <br />λ {cl.lambda}
              </p>
            )}
            <details key={sel}>
              <summary>{t("background")}</summary>
              <p>{t(`cards.${sel}.more`)}</p>
            </details>
            <p>
              {t("sourceLabel")} <a href={sourceUrl}>{sourceName}</a>
            </p>
          </>
        )}
      </div>
      <p className="hint">{t("viewNote")}</p>
    </aside>
  );
}
