import { useTranslation } from "react-i18next";
import {
  chains,
  cl,
  engineering,
  hinge,
  isCard,
  searchSelectionAt,
  selectedDifference,
  subclasses,
  type ActiveChain,
  type EngineeringId,
  type Residue,
  type SearchSelection,
} from "../data/types";
import { siteLabel } from "../logic/engineering";
import { readoutNumber } from "../logic/numbering";
import { hints } from "../logic/hints";
import { cdrName } from "../logic/search";
import { isoformSource, sources, subclassReferences } from "../logic/sources";
import { useWalk } from "../WalkProvider";
import { GlossaryText } from "./Term";
import { FoldInfo } from "./FoldInfo";
import { PartnerInfo } from "./PartnerInfo";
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
          : readoutNumber(residue);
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

function EngineeringInfo({ id }: { id: EngineeringId }) {
  const { t } = useTranslation();
  const preset = engineering[id];
  const prefix = `engineering.presets.${id}` as const;
  return (
    <>
      <h2>{t(`${prefix}.title`)}</h2>
      <p className="eng-subclass">{preset.sub}</p>
      <p className="eng-site">
        {t("engineering.positions", {
          sites: preset.sites.map(siteLabel).join(" / "),
        })}
      </p>
      <p>
        <GlossaryText text={t(`${prefix}.body`)} />
      </p>
      <details key={id}>
        <summary>{t("background")}</summary>
        <p>
          <GlossaryText text={t(`${prefix}.caseNote`)} />{" "}
          <a href={preset.case.source.url}>{preset.case.source.citation}</a>
        </p>
      </details>
      <p>
        {t("sourceLabel")}{" "}
        {preset.sources.map(({ citation, url }, index) => (
          <span key={url}>
            {index > 0 && t("separator")}
            <a href={url}>{citation}</a>
          </span>
        ))}
      </p>
    </>
  );
}

export function InfoCard() {
  const { t } = useTranslation();
  const {
    state: { sub, sel, chain, pos, eng, fold, partner, engCard },
  } = useWalk();
  if (partner) {
    return (
      <aside className="details-rail">
        <div className="panel card" aria-live="polite">
          <PartnerInfo id={partner} />
        </div>
        <p className="hint">{t("partners.reference")}</p>
        {eng && (
          <div className="panel card" aria-live="polite">
            <EngineeringInfo id={eng} />
            {eng === "afucosylation" && (
              <p className="hint">{t("engineering.glycanNote")}</p>
            )}
          </div>
        )}
      </aside>
    );
  }
  const site = selectedDifference(sel);
  const card = isCard(sel) ? sel : null;
  const residue = chains[chain][pos];
  const position = searchSelectionAt(sel, residue);
  const [sourceName, sourceUrl] =
    card === "ssB" ? isoformSource : sources.glycan;
  const rows = [...subclasses, t("allotype")];
  const selection = (
    <>
      {site && (
        <>
          <h2>
            EU {site.eu}, {site.d}
          </h2>
          <p>{t("differs")}</p>
          <p className="seqline">
            {rows.map((label, index) => (
              <span className="sequence-row" key={label}>
                {label} {site.aa[index] === "-" ? "−" : (site.aa[index] ?? "−")}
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
    </>
  );
  const hasSelection = Boolean(site || card || position);
  return (
    <aside className="details-rail">
      {fold ? (
        <div className="panel card" aria-live="polite">
          <FoldInfo domain={fold} />
        </div>
      ) : (
        <>
          {/* A preset never hides a later selection: both cards stay, only the order changes. */}
          {eng && engCard && (
            <div className="panel card" aria-live="polite">
              <EngineeringInfo id={eng} />
            </div>
          )}
          {(hasSelection || !eng) && (
            <div className="panel card" aria-live="polite">
              {selection}
            </div>
          )}
          {eng && !engCard && (
            <div className="panel card" aria-live="polite">
              <EngineeringInfo id={eng} />
            </div>
          )}
        </>
      )}
      {!fold && (
        <p className="hint">
          {t(eng === "afucosylation" ? "engineering.glycanNote" : "viewNote")}
        </p>
      )}
    </aside>
  );
}
