import { useTranslation } from "react-i18next";
import {
  chains,
  folds,
  foldTopology,
  type FoldDomain,
  type Residue,
} from "../data/types";
import { readoutNumber } from "../logic/numbering";
import { useWalk } from "../WalkProvider";

export function FoldInfo({ domain }: { domain: FoldDomain }) {
  const { t } = useTranslation();
  const { dispatch } = useWalk();
  const model = folds[domain];
  const topology = foldTopology[model.kind];
  const list = chains[model.chain];
  const indices = [...model.bond, model.trp].map((n) =>
    list.findIndex((r) => r.n === n),
  );
  const [a, b, w] = indices.map((index) => list[index]);
  const position = (r: Residue) => r.eu ?? r.imgt;
  const jump = (index: number) =>
    dispatch({ type: "pick", chain: model.chain, index });
  return (
    <>
      <h2>{t(`fold.${model.kind}.title`)}</h2>
      <p>{t(`fold.${model.kind}.body`, { count: topology.count })}</p>
      <div className="fold-face-list">
        {topology.faces.map((strands, i) => (
          <p className="fold-face" key={i}>
            <span data-face={i}>
              {t(i === 0 ? "fold.first" : "fold.second")}
            </span>
            <b>{strands.join(" · ")}</b>
          </p>
        ))}
      </div>
      <div className="fold-anchors">
        <button
          type="button"
          className="btn"
          aria-label={`${t("fold.disulfide")} ${readoutNumber(a, "both")}`}
          onClick={() => jump(indices[0])}
        >
          {t("fold.disulfide")}{" "}
          <b>
            C{position(a)}–C{position(b)}
          </b>
        </button>
        <button
          type="button"
          className="btn"
          aria-label={`${t("fold.tryptophan")} ${readoutNumber(w, "both")}`}
          onClick={() => jump(indices[2])}
        >
          {t("fold.tryptophan")} <b>W{position(w)}</b>
        </button>
      </div>
      <p className="hint">{t("fold.deposited")}</p>
      <p>
        <a href="https://www.rcsb.org/structure/1HZH">PDB 1HZH</a> ·{" "}
        <a href="https://www.imgt.org/IMGTindex/Domain.php">IMGT</a>
      </p>
    </>
  );
}
