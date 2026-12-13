# Fc binding partners

[中文](zh/complexes.md)

The binding-partner layer places three independent reference structures in the coordinates of full-length human IgG1 [1HZH](https://www.rcsb.org/structure/1HZH). The camera frames the Fc and partner, with the Fab arms retained as context. Full-length IgG can adopt several hinge conformations. The superposition illustrates a binding pose. Side-chain contacts, steric compatibility, affinity and complement activation require evidence appropriate to each question.

## Reference structures

| Partner | Reference and selected proteins | Fc Cα RMSD |
|---|---|---:|
| FcRn | [4N0U](https://www.rcsb.org/structure/4N0U), X-ray. Biological assembly 1 supplies Fc-YTE copies E1/E2. The overlay contains one FcRn heterodimer (A1/B1). Albumin is also present in the deposited complex. [Oganesyan et al. 2014](https://doi.org/10.1074/jbc.M113.537563) | 1.76 Å |
| FcγRIIIa | [3SGJ](https://www.rcsb.org/structure/3SGJ), X-ray. Fc A/B with core-afucosylated glycans and FcγRIIIa C in the deposited coordinates of assembly 1. The overlay contains chain C and its Asn162 glycan (chain F). [Ferrara et al. 2011](https://doi.org/10.1073/pnas.1108455108) | 2.39 Å |
| C1q globular head | [6FCZ](https://www.rcsb.org/structure/6FCZ), fitted cryo-EM model. Fc H/K and C1q globular head A/B/C. The overlay shows these three head chains. [Ugurlar et al. 2018](https://doi.org/10.1126/science.aao4988) | 2.38 Å |

The deposited mmCIF files are archived in `data/raw/` under the [wwPDB CC0 policy](https://www.wwpdb.org/about/usage-policies). The display files contain partner protein heavy atoms and, for FcγRIIIa, the receptor Asn162 glycan. The source structures record the crystallographic or modeled coordinate context, including any other deposited glycans and components.

## Alignment and interface

1. Gemmi reads the deposited coordinates, using one conformation per atom. The pipeline uses the full Fc entity sequence and the existing EU anchor to number the resolved residues. It pairs reference and 1HZH Cα atoms by EU number within 236–440 on each heavy chain. It fits both possible assignments to 1HZH chains H and K and chooses the one with the smaller least-squares RMSD, comparing at 0.000001 Å precision. Equal fits keep deposited chain order. All three fit 410 Cα atoms, and the pipeline bounds the fit at 3 Å for at least 350 atoms.
2. For corresponding atoms with reference coordinates **p** and 1HZH coordinates **q**, Gemmi fits a rotation **R** and translation **t** by minimizing `sqrt(mean(||R p + t − q||²))`. It applies this rigid transform to the selected partner chains, then applies the same orientation and translation as the 1HZH viewer. The camera frames the mean position of the Fc and partner Cα atoms, the exported receptor glycan atoms, and their bounding radius with a 4 Å margin.
3. The source contact list uses the minimum distance between any Fc and partner protein heavy atoms. A residue qualifies at ≤4.5 Å in the source complex before fitting; the list uses mapped H/K chain names and EU indices resolved in 1HZH. Glycan atoms never enter this list. For example, 4N0U H310 maps to a contact at 2.04 Å. 3SGJ includes EU 235/236 and N297. 6FCZ includes K322, P329 and P331, with its contact list describing proximity in a fitted model. D270 remains a functional landmark based on mutagenesis. [Idusogie et al. 2000](https://doi.org/10.4049/jimmunol.164.8.4178)
4. Landmark buttons use natural IgG1 lettering. For each equivalent H/K site, the marker uses the copy nearest the aligned partner Cα coordinates. These curated positions can cover functional context outside the contact list. Engineering presets mark reference coordinates and continue to show their own evidence. The partner pose and the N297 glycan coordinates remain those of their reference structures.
5. Each exported glycan chain records the partner residue it is covalently linked to, read from the deposited `_struct_conn` records, and the centroid of its heavy atoms in the display frame. `igg.json` carries these as `partners.<id>.sugars`.

## Receptor glycan in 3SGJ

Afucosylation raises FcγRIIIa affinity because the Fc N297 glycan and the receptor Asn162 glycan can touch once the core fucose is gone; the fucose would clash with the receptor glycan instead. [Ferrara et al. 2011](https://doi.org/10.1073/pnas.1108455108) Chain F of 3SGJ is that receptor glycan (NAG-NAG-BMA-MAN-MAN, linked to C/Asn162); chain G is the receptor Asn45 glycan and is not exported. Keeping chain F in the display file makes the steric partner of the Fc glycan visible in the one scenario the site teaches with afucosylation. The contact list deliberately stays protein-only, so distances involving sugars are not reported as contacts.

## Browser behavior and verification

**Binding partner** loads a separate CIF from `web/public/partners/` after selection and keeps successfully built surfaces in the viewer cache. File sizes are 49–79 KB after gzip. Switching reuses cached geometry, cancels a pending request and hides the previous surface. A failed request leaves the IgG1 viewer available for retry. The partner view supports line, cartoon and surface displays. Selecting a landmark moves the residue readout within the interface camera frame and puts the 3D cursor on the heavy chain that the landmark records, so a site such as 3SGJ P329 is marked on K. The landmark label sits below its marker, and the engineering label sits above its marker. For FcγRIIIa the exported Asn162 glycan is drawn as pink ball-and-stick next to the Fc N297 glycan, with a marker labelled by the receptor residue it is attached to.

Share links restore the `partner` value (`fcrn`, `fcgr3a` or `c1q`), Fc position and optional IgG1 engineering preset. An IgG1 partner selection returns the view to IgG1. Switching to another subclass, starting a chain walk or opening Ig-fold isolation leaves the partner view.

Tests in `pipeline/tests/test_complexes.py` verify aligned coordinates to 0.001 Å, the fits within 0.01 Å, source contact coverage, landmark distinctions, chains, file-size limits and deterministic exports. `url.test.ts`, `state.test.ts` and `partners.spec.ts` check share state, preset combinations, deferred requests, caching, cancellation, errors and recovery.
