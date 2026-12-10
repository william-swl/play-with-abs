import { useTranslation } from "react-i18next";
import { engineering, functions, subclasses } from "../data/types";
import { useWalk } from "../WalkProvider";
import { GlossaryText } from "./Term";
import "./FunctionTable.css";

const source = functions.find((row) => row.key === "fcrn")?.source;
const symbols = { up: "↑", down: "↓", similar: "≈" };

export function FunctionTable() {
  const { t } = useTranslation();
  const {
    state: { sub, eng },
  } = useWalk();
  const column = subclasses.indexOf(sub);
  const effects = eng ? engineering[eng].effects : {};
  return (
    <section>
      <header>
        <h2 id="function-title">{t("functions")}</h2>
      </header>
      <div className="panel table-wrap">
        <table aria-labelledby="function-title">
          <thead>
            <tr>
              <th scope="col">{t("property")}</th>
              {subclasses.map((id, i) => (
                <th
                  key={id}
                  scope="col"
                  className={i === column ? "is-col" : undefined}
                >
                  {id}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {functions.map(({ key, values }) => (
              <tr key={key}>
                <th scope="row">
                  <GlossaryText text={t(`functionRows.${key}`)} />
                </th>
                {values.map((value, i) => (
                  <td
                    key={subclasses[i]}
                    className={i === column ? "is-col" : undefined}
                  >
                    {value}
                    {i === column && effects[key] && (
                      <span
                        className="eng-effect"
                        data-effect={effects[key]}
                        title={t(`engineering.effect.${effects[key]}`)}
                      >
                        <span aria-hidden="true">{symbols[effects[key]]}</span>
                        <span className="visually-hidden">
                          {" "}
                          {t(`engineering.effect.${effects[key]}`)}
                        </span>
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {Object.keys(effects).length > 0 && (
        <p className="source">{t("engineering.legend")}</p>
      )}
      <p className="source">
        {t("tableKey")} <GlossaryText text={t("tableNotes")} />{" "}
        {source && <a href={source.url}>{source.citation}</a>}
      </p>
    </section>
  );
}
