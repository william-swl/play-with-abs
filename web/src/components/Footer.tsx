import { useTranslation } from "react-i18next";
import { version } from "../../package.json";
import "./Footer.css";

const repo = "https://github.com/william-swl/play-with-abs";
const partners = ["4N0U", "3SGJ", "6FCZ"];
const accessions = ["P01857", "P01859", "P01860", "P01861", "P01834", "P0DOY2"];

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <section aria-labelledby="credits-title">
          <h2 id="credits-title">{t("footer.credits")}</h2>
          <dl className="credits">
            <dt>{t("footer.structure")}</dt>
            <dd>
              <a href="https://www.rcsb.org/structure/1HZH">PDB 1HZH</a>;{" "}
              {t("footer.partners")}{" "}
              {partners.map((id, i) => (
                <span key={id}>
                  {i > 0 && ", "}
                  <a href={`https://www.rcsb.org/structure/${id}`}>{id}</a>
                </span>
              ))}{" "}
              ·{" "}
              <a
                className="license"
                href="https://www.rcsb.org/pages/usage-policy"
              >
                CC0 1.0
              </a>
            </dd>
            <dt>{t("footer.sequences")}</dt>
            <dd>
              <a href="https://www.uniprot.org/">UniProt</a>{" "}
              {accessions.join(", ")} ·{" "}
              <a
                className="license"
                href="https://creativecommons.org/licenses/by/4.0/"
              >
                CC BY 4.0
              </a>
            </dd>
            <dt>{t("footer.renderer")}</dt>
            <dd>
              <a href="https://molstar.org/">Mol*</a> — Sehnal D, et al.{" "}
              <i>Nucleic Acids Res.</i> 2021;49:W431–W437.{" "}
              <a href="https://doi.org/10.1093/nar/gkab314">
                doi:10.1093/nar/gkab314
              </a>
            </dd>
            <dt>{t("footer.refs")}</dt>
            <dd>{t("footer.refsNote")}</dd>
          </dl>
        </section>
        <div className="project">
          <span>
            {t("footer.code")} · <a href={`${repo}/blob/main/LICENSE`}>MIT</a>
          </span>
          <a href={repo}>github.com/william-swl/play-with-abs</a>
          <span className="version">v{version}</span>
        </div>
      </div>
    </footer>
  );
}
