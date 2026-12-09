import { useTranslation } from "react-i18next";
import { chains } from "../data/types";
import { hints } from "../logic/hints";
import { sources } from "../logic/sources";
import { useWalk } from "../WalkProvider";

export function Callout() {
  const { t } = useTranslation();
  const {
    state: { chain, pos, sub },
  } = useWalk();
  const items = hints(chains[chain][pos], chain, sub);

  return (
    <div className="callout" aria-live="polite" hidden={!items.length}>
      {items.map((hint) => {
        const [name, url] = sources[hint.source];
        const title =
          hint.kind === "cdr"
            ? hint.title
            : hint.kind === "ss"
              ? t("hint.ss")
              : hint.kind === "diff"
                ? t("hint.diff")
                : t(`hint.${hint.source}.title`);
        const body =
          hint.kind === "ss"
            ? t(hint.key, {
                ...hint.params,
                partner: t(`hint.${hint.params.partner}`),
              })
            : hint.kind === "cdr"
              ? t(hint.key, hint.params)
              : hint.kind === "diff"
                ? t(hint.key, {
                    ...hint.params,
                    residue: hint.params.residue ?? t("hint.absent"),
                  })
                : t(hint.key);
        return (
          <div className="tip" data-kind={hint.kind} key={hint.source}>
            <b>{title}</b>
            {hint.kind === "fr" && (
              <code className="motif">
                {t(`hint.fr.motifs.${hint.motif}.pattern`)}
              </code>
            )}
            <p>
              {body}{" "}
              <a href={url} aria-label={t("sourceName", { name })}>
                {name}
              </a>
            </p>
          </div>
        );
      })}
    </div>
  );
}
