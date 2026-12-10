import { useTranslation } from "react-i18next";
import {
  chains,
  cl,
  hinge,
  isCard,
  numberOf,
  searchSelectionAt,
  selectedDifference,
  subclasses,
  type ActiveChain,
  type Residue,
  type SearchSelection,
} from "../data/types";
import { hints } from "../logic/hints";
import { cdrName } from "../logic/search";
import { isoformSource, sources, subclassReferences } from "../logic/sources";
import { useWalk } from "../WalkProvider";
import { GlossaryText } from "./Term";
import "./InfoCard.css";

function PositionInfo({
  selection,
  chain,
  residue,
}: {
  selection: SearchSelection;
  chain: ActiveChain;
  residue: Residue;
}) {
  const { t } = useTranslation();
  const note = hints(residue, chain).find(
    ({ source }) => selection === `jump-${source}`,
  );
  const [sourceName, sourceUrl] = sources[note?.source ?? "ss"];
  const title =
    note?.kind === "cdr" && residue.cdr
      ? cdrName(chain, residue.cdr)
      : note?.kind === "ss"
        ? t("hint.ss")
        : note?.kind === "fcrn" || note?.kind === "fx"
          ? t(`search.site.${note.source}`)
          : numberOf(residue);
  const body = !note
    ? t("search.residueBody", { chain, domain: t(`cards.${residue.d}.name`) })
    : note.kind === "ss"
      ? t(note.key, {
          ...note.params,
          partner: t(`hint.${note.params.partner}`),
        })
      : note.kind === "cdr"
        ? t(note.key, note.params)
        : t(note.key);
  return (
    <>
      <h2>{title}</h2>
      <p>
        <GlossaryText text={body} />
      </p>
      <p>
        {t("sourceLabel")} <a href={sourceUrl}>{sourceName}</a>
      </p>
    </>
  );
}

export function InfoCard() {
  const { t } = useTranslation();
  const {
    state: { sub, sel, chain, pos },
  } = useWalk();
  const site = selectedDifference(sel);
  const card = isCard(sel) ? sel : null;
  const residue = chains[chain][pos];
  const position = searchSelectionAt(sel, residue);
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
            <p>
              <GlossaryText text={t(`cards.${card}.body`)} />
            </p>
            {card === "hinge" && <p className="seqline">{hinge[sub]}</p>}
            {card === "CL" && (
              <p className="seqline">
                κ {cl.kappa}
                <br />λ {cl.lambda}
              </p>
            )}
            <details key={card}>
              <summary>{t("background")}</summary>
              <p>
                <GlossaryText text={t(`cards.${card}.more`)} />
              </p>
            </details>
            <p>
              {t("sourceLabel")} <a href={sourceUrl}>{sourceName}</a>
            </p>
          </>
        )}
        {position && (
          <PositionInfo selection={position} chain={chain} residue={residue} />
        )}
        {!site && !card && !position && <p>{t("emptyCard")}</p>}
      </div>
      <p className="hint">{t("viewNote")}</p>
    </aside>
  );
}
