import { useState } from "react";
import { useTranslation } from "react-i18next";
import { chains, folds, type Residue } from "../data/types";
import { cdrs, comparisonWindow } from "../logic/numbering";
import { useWalk } from "../WalkProvider";
import "./NumberingCompare.css";

export function NumberingCompare() {
  const { t } = useTranslation();
  const { state, dispatch } = useWalk();
  const [domain, setDomain] = useState<"VH" | "VL">(
    state.chain === "H" ? "VH" : "VL",
  );
  const { chain, bond, trp } = folds[domain];
  const residues = chains[chain];
  const list = residues.filter((r) => r.d === domain);
  const core = list.filter((r) => r.n === trp || bond.includes(r.n));
  const windows = [
    ...cdrs.map((cdr) => ({
      name: cdr,
      cdr,
      items: comparisonWindow(list, cdr),
    })),
    { name: t("numbering.core"), cdr: null, items: core },
  ];
  const current = chains[state.chain][state.pos];

  function jump(residue: Residue) {
    const index = residues.indexOf(residue);
    dispatch({
      type: "pick",
      chain,
      index,
      selection: "jump-residue",
    });
    window.scrollTo({ top: 0 });
  }

  return (
    <section className="number-compare" aria-labelledby="number-compare-title">
      <header>
        <h2 id="number-compare-title">{t("numbering.compare")}</h2>
        <div
          className="seg"
          role="group"
          aria-label={t("numbering.compareDomain")}
        >
          <button
            type="button"
            aria-label={t("numbering.compareAction", { domain: "VH" })}
            aria-pressed={domain === "VH"}
            onClick={() => setDomain("VH")}
          >
            VH
          </button>
          <button
            type="button"
            aria-label={t("numbering.compareAction", { domain: "Vκ" })}
            aria-pressed={domain === "VL"}
            onClick={() => setDomain("VL")}
          >
            Vκ
          </button>
        </div>
      </header>
      <div className="panel compare-panel">
        {windows.map(({ name, cdr, items }) => (
          <div className="cdr-window" key={name}>
            <h3>{name}</h3>
            <div className="cdr-track">
              {(["imgt", "kabat"] as const).map((scheme) => {
                const system = t(`numbering.choices.${scheme}`);
                return (
                  <div
                    className={`cdr-numbers ${scheme}`}
                    key={scheme}
                    style={{
                      gridTemplateColumns: `64px repeat(${items.length}, minmax(29px, 1fr))`,
                    }}
                  >
                    <span>{system}</span>
                    {items.map((residue) => {
                      const number = residue[scheme];
                      const visible = cdr
                        ? number
                        : (residue.n === trp ? "W" : "C") + number;
                      const within =
                        !cdr ||
                        (scheme === "imgt" ? residue.cdr : residue.kabatCdr) ===
                          cdr;
                      return (
                        <button
                          type="button"
                          key={residue.n}
                          data-on={within}
                          aria-label={`${system} ${visible}`}
                          aria-pressed={
                            state.chain === chain && current.n === residue.n
                          }
                          onClick={() => jump(residue)}
                        >
                          {visible}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="hint compare-note">
        {t("numbering.alignment")}{" "}
        <a href="https://www.imgt.org/IMGTScientificChart/Numbering/IMGT-Kabat_part1.html">
          {t("numbering.source")}
        </a>
      </p>
    </section>
  );
}
