import { useTranslation } from "react-i18next";
import { chains } from "../data/types";
import { hints } from "../logic/hints";
import { readoutNumber } from "../logic/numbering";
import { sources } from "../logic/sources";
import { useWalk } from "../WalkProvider";

export function Callout({ ready = true }: { ready?: boolean }) {
  const { t } = useTranslation();
  const {
    state: { chain, pos, sub },
  } = useWalk();
  const residues = chains[chain];
  const current = residues[pos];
  const domain = current.d === "hinge" ? t("hinge") : current.d;
  const items = hints(current, chain, sub);

  return (
    <div className="callout">
      {/* While the structure is loading or failed, the tips must not cover its buttons. */}
      <div className={ready ? "tips" : "tips is-idle"} aria-live="polite">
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
      <p className="readout">
        <span className="readout-main">
          <strong>{readoutNumber(current)}</strong> <span>{domain}</span>{" "}
          <span>
            {current.fr ? (
              <>
                <b>{current.fr}</b>{" "}
                <span className="fr-tag">{t("frameworkLetter")}</span>
              </>
            ) : current.aa ? (
              <b>{current.aa}</b>
            ) : (
              t("noLetter")
            )}
          </span>
        </span>{" "}
        <span className="residue-count">
          {t("residueCount", {
            n: current.n,
            total: residues[residues.length - 1].n,
          })}
        </span>
      </p>
    </div>
  );
}
