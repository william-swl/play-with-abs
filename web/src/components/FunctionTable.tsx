import { useTranslation } from "react-i18next";
import { functions, subclasses } from "../data/types";
import { useWalk } from "../WalkProvider";
import "./FunctionTable.css";

const source = functions.find((row) => row.key === "fcrn")?.source;

export function FunctionTable() {
  const { t } = useTranslation();
  const {
    state: { sub },
  } = useWalk();
  const column = subclasses.indexOf(sub);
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
                <th scope="row">{t(`functionRows.${key}`)}</th>
                {values.map((value, i) => (
                  <td
                    key={subclasses[i]}
                    className={i === column ? "is-col" : undefined}
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="source">
        {t("tableKey")} {t("tableNotes")}{" "}
        {source && <a href={source.url}>{source.citation}</a>}
      </p>
    </section>
  );
}
