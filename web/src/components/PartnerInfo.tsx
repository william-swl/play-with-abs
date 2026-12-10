import { useTranslation } from "react-i18next";
import { chains, partners, type PartnerId } from "../data/types";
import { partnerLandmarks } from "../logic/partners";
import { useWalk } from "../WalkProvider";

export function PartnerInfo({ id }: { id: PartnerId }) {
  const { t } = useTranslation();
  const {
    state: { chain, pos },
    dispatch,
  } = useWalk();
  const partner = partners[id];
  const selected = chains[chain][pos].eu;
  return (
    <>
      <h2>{t(`partners.${id}.name`)}</h2>
      <p>{t(`partners.${id}.body`)}</p>
      <dl className="partner-fit">
        <div>
          <dt>{t("partners.source")}</dt>
          <dd>
            <a href={`https://www.rcsb.org/structure/${partner.pdb}`}>
              {partner.pdb}
            </a>
          </dd>
        </div>
        <div>
          <dt>{t("partners.fit")}</dt>
          <dd>
            {t("partners.stats", {
              rmsd: partner.rmsd.toFixed(2),
              count: partner.count,
            })}
          </dd>
        </div>
      </dl>
      <p>{t("partners.landmarks")}</p>
      <div
        className="partner-sites"
        role="group"
        aria-label={t("partners.landmarks")}
      >
        {partnerLandmarks(id).map(({ residue }) => (
          <button
            type="button"
            className="btn"
            key={residue.eu}
            aria-pressed={residue.eu === selected}
            onClick={() => dispatch({ type: "partner-site", eu: residue.eu! })}
          >
            {residue.aa}
            {residue.eu}
          </button>
        ))}
      </div>
      <p className="hint">{t(`partners.${id}.limit`)}</p>
      <details key={id}>
        <summary>{t("partners.contacts")}</summary>
        <p>{t(`partners.${id}.contactsNote`)}</p>
        {(["H", "K"] as const).map((c) => {
          const sites = partner.contacts.filter(({ chain }) => chain === c);
          return (
            sites.length > 0 && (
              <p key={c} className="seqline">
                {c} · {sites.map(({ eu }) => eu).join(", ")}
              </p>
            )
          );
        })}
      </details>
      <p>
        <a href={partner.paper}>{t("partners.paper")}</a>
      </p>
    </>
  );
}
