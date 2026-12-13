import { useTranslation } from "react-i18next";
import {
  diff,
  differenceId,
  selectedDifference,
  subclasses,
} from "../data/types";
import { useWalk } from "../WalkProvider";
import "./DifferenceAlignment.css";

const groups = ["CH1", "CH2", "CH3"] as const;

export function DifferenceAlignment() {
  const { t } = useTranslation();
  const {
    state: { sel },
    dispatch,
  } = useWalk();
  const labels = [...subclasses, t("allotype")];
  const activeDomain = selectedDifference(sel)?.d ?? sel;
  return (
    <section>
      <header>
        <h2>{t("sites")}</h2>
        <span className="hint">{t("sitesHint")}</span>
      </header>
      <div className="panel align">
        {groups.map((domain) => (
          <div key={domain}>
            <div className="grp-name" data-current={activeDomain === domain}>
              {domain}
            </div>
            <div className="grp">
              <div className="labels" aria-hidden="true">
                <span />
                {labels.map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </div>
              {diff
                .filter((site) => site.d === domain)
                .map((site) => {
                  const id = differenceId(site.eu);
                  return (
                    <button
                      key={id}
                      type="button"
                      className="site"
                      aria-pressed={sel === id}
                      aria-describedby={`alignment-${id}`}
                      onClick={() => {
                        dispatch({ type: "select", eu: site.eu });
                        window.scrollTo({ top: 0 });
                      }}
                    >
                      <span className="eu">
                        <span className="visually-hidden">EU </span>
                        {site.eu}
                      </span>
                      {site.aa.map((letter, i) => (
                        <span
                          key={labels[i]}
                          aria-hidden="true"
                          className={letter === site.aa[0] ? "same" : "var"}
                        >
                          {!letter || letter === "-" ? "−" : letter}
                        </span>
                      ))}
                      <span
                        id={`alignment-${id}`}
                        className="visually-hidden"
                        aria-hidden="true"
                      >
                        {site.aa
                          .map(
                            (letter, i) =>
                              `${labels[i]} ${!letter || letter === "-" ? t("hint.absent") : letter}`,
                          )
                          .join(t("separator"))}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
