**English** | [中文](zh/structures.md)

# Structure Inventory (v1)

Recorded: 2026-12-07. See [`.specs/roadmap.md`](../.specs/roadmap.md) for overall project scope.

## Sole Structure: 1HZH

| PDB | Contents | Resolution | Role |
|---|---|---|---|
| [1HZH](https://www.rcsb.org/structure/1HZH) | Intact human IgG1κ | 2.7 Å | Primary above-the-fold 3D view: trace chain topology and locate sites across the full IgG |

Why 1HZH: a widely cited crystal structure of an intact human IgG1 including the hinge and N297 glycans ([Saphire 2001, Science, PMID 11498595](https://pubmed.ncbi.nlm.nih.gov/11498595/)).

## Key Facts When Using 1HZH

- Chains: heavy chains H and K, light chains L and M.
- Heavy chain H has no missing residues. Heavy chain K lacks EU 132–138 and 223–225, and its C-terminus is modeled only through EU 444. Gaps are drawn as dashed segments without modeling missing coordinates.
- Differences from UniProt P01857: in the constant region, only EU 215 differs (A in 1HZH vs. V in UniProt). The allotype is KDL (K214/D356/L358). Because the canonical UniProt entry represents the membrane-bound isoform, comparisons use the secreted C-terminus ending in GK at EU 446–447.
- Hinge disulfides: the deposition records only C226–C226; the second IgG1 inter-heavy disulfide (C229–C229) is shown from sequence knowledge with a note that 1HZH does not record it.
- N297 glycans: one chain carries G1F, while the other lacks modeled fucose.
- This is an IgG1 structure. When another subclass is selected, positions are mapped by EU numbering onto 1HZH rather than representing that subclass's native 3D conformation.
- The antibody is unusual even for IgG1: its CDR-H3 is an 18-residue finger-like loop, and crystal packing leaves the two Fab arms in an extremely asymmetric pose. The interface notes this so that the arm geometry is not read as the typical human IgG1 arrangement.
- The variable regions belong to a specific antibody. The UI hides the antibody name, 1HZH variable-region residue identities, and somatic mutations; the sequence strip and readout show independent human VH/Vκ framework reference letters only at designated IMGT positions. See [Framework conserved positions and boundary patterns](features.md#variable-region-framework-conserved-positions-and-boundary-patterns). Cartoon mode hides side chains; molecular surface geometry is computed from all atoms.
- Coordinates loaded by the site are exported by the offline pipeline: waters and deposition metadata are stripped, and the model is rotated so that Fc sits at the bottom with the two Fab arms extending left and right.

## Corresponding Tests

The facts above and known-answer EU numbering checks are verified in `pipeline/tests/test_1hzh.py`.
