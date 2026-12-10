# Fc engineering presets

[中文](zh/engineering.md)

Open **Engineering presets** above the structure. Each button selects the teaching subclass and puts the cursor at the first listed EU position on chain H. The camera focuses the domain or the N297 attachment site. The three-dimensional view uses the experimental 1HZH IgG1 coordinates as a reference for the highlighted sites. The schematic and the information card show the selected engineering scenario. [Approved design](../.specs/prototype/engineering.html) · [PDB 1HZH](https://www.rcsb.org/structure/1HZH)

## Presets and evidence

| Preset | Teaching subclass and EU positions | Reported effect and clinical example |
|---|---|---|
| S228P | IgG4 · S228P | Proline stabilizes the inter-heavy-chain core hinge and suppresses Fab-arm exchange. The schematic shows P228 and locks the controls in the paired state. Pembrolizumab carries the substitution. [Angal et al. 1993](https://pubmed.ncbi.nlm.nih.gov/8417368/) · [Scapin et al. 2015](https://pubmed.ncbi.nlm.nih.gov/26595420/) |
| LALA | IgG1 · L234A / L235A | Attenuates lower-hinge interactions with Fcγ receptors. Residual binding depends on the receptor and assay. Prolgolimab carries LALA. [Schlothauer et al. 2016](https://doi.org/10.1093/protein/gzw040) · [MIRACULUM](https://pubmed.ncbi.nlm.nih.gov/33872982/) |
| LALA-PG | IgG1 · L234A / L235A / P329G | The cited human IgG1 assays reported loss of FcγR and C1q binding and retained FcRn interaction. The IgG1-derived Fc of glofitamab uses the three substitutions. [Schlothauer et al. 2016](https://doi.org/10.1093/protein/gzw040) · [WHO INN list, p. 40](https://www.who.int/docs/default-source/international-nonproprietary-names-%28inn%29/rl83.pdf#page=40) |
| YTE | IgG1 · M252Y / S254T / T256E | Increases FcRn binding at acidic pH and can extend serum half-life. Nirsevimab is an IgG1 example. [Dall’Acqua et al. 2006](https://pubmed.ncbi.nlm.nih.gov/16793771/) · [FDA Beyfortus label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/761328s012lbl.pdf) |
| LS | IgG1 · M428L / N434S | The two CH3 substitutions increase acidic-pH FcRn affinity in the cited experiments and can extend half-life. Ravulizumab carries LS on an IgG2/4 hybrid and also has changes in the antigen-binding region that contribute to recycling. [Zalevsky et al. 2010](https://pubmed.ncbi.nlm.nih.gov/20081867/) · [FDA Ultomiris chemistry review](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2018/761108Orig1s000ChemR.pdf#page=9) |
| Afucosylation | IgG1 · EU N297 glycan | Removal of the core fucose branch strengthens FcγRIIIa binding and can enhance ADCC. Obinutuzumab is produced with reduced fucose content. [Ferrara et al. 2011](https://doi.org/10.1073/pnas.1108455108) · [FDA Gazyva review](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2013/125486orig1s000cdtl.pdf#page=12) |

The functional comparison retains the values for natural IgG from the [function table](functions.md). For the active subclass, ↑ and ↓ summarize the reported directions and ≈ identifies a retained interaction in the cited assays. The marks are qualitative. The sizes of effects depend on the antibody scaffold, receptor variant, and assay. The half-life arrows summarize direction under the cited experimental conditions.

## Offline validation and viewer behavior

1. The [curated data](../data/ref/engineering.json) store the teaching subclass, EU positions, reference and replacement residues, function-row directions, sources, and clinical example. Afucosylation records N297 with a null replacement because the change occurs on its glycan. The pipeline validates that N297 carries a glycan annotation and that each position has modeled coordinates on H and K.
2. The original residue is checked against the subclass’s UniProt reference. The lower Fc boundary is aligned with P238 and the EU positions preceding it. IgG4 EU 226–229 are the `CPSC` motif immediately before P230. For S228P, the validator expects IgG4 S228 while the corresponding 1HZH IgG1 position has P228.
3. The exporter keeps these records in `web/src/data/igg.json`. The viewer places a dot at each H-chain position and labels the first. Cartoon and surface coloring emphasize those sites. Under afucosylation, amber highlights the reference glycans and the two crosses in the schematic denote core-branch removal.
4. The `eng` parameter restores the selected preset from a shared link. A compact link such as `?eng=s228p` uses the preset’s focus and subclass. An invalid preset ID falls back to the natural view. Changing to an incompatible subclass clears the preset. Selecting **Natural** returns to the current subclass’s natural view.

The pipeline known answers and rejection cases are in [test_engineering.py](../pipeline/tests/test_engineering.py), and export parity is covered by [test_export.py](../pipeline/tests/test_export.py). Reducer and URL behavior are exercised in [state.test.ts](../web/src/state.test.ts) and [url.test.ts](../web/src/logic/url.test.ts). The schematic and the bilingual flow are covered by [diagram.test.ts](../web/src/logic/diagram.test.ts), [i18n.test.ts](../web/src/i18n.test.ts), [contrast.test.ts](../web/src/contrast.test.ts), and [engineering.spec.ts](../web/e2e/engineering.spec.ts).
