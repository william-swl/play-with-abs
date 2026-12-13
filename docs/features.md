**English** | [中文](zh/features.md)

# Numbering and Annotated Sites

Recorded: 2026-12-07. See [`.specs/roadmap.md`](../.specs/roadmap.md) for overall project scope. Implementation: `pipeline/src/abs_pipeline/{imgt,features,subclasses}.py`.

## Numbering

| Region | Scheme | Rule |
|---|---|---|
| VH, VL | IMGT | Full-length 1HZH chain sequences are numbered with [ANARCII](https://github.com/oxpig/ANARCII); insertions carry suffix letters (e.g. `111A`). Output is committed as `data/ref/1HZH_imgt.json`. |
| Constant regions | EU | Anchored on conserved motifs and incremented sequentially (`chains.py`). |

To regenerate IMGT numbering: `cd pipeline && uv run --group numbering python -m abs_pipeline.imgt`.
Tests verify conserved anchors: IMGT 23 is Cys, 41 is Trp, 104 is Cys, and 118 is Trp (VH) or Phe (VL).

## CDRs

Per the [IMGT definition](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html): CDR1 = 27–38, CDR2 = 56–65, CDR3 = 105–117.

## Kabat Numbering and CDR Comparison

Variable domains always read IMGT and Kabat side by side, as in `IMGT 111B · Kabat 100A`; there is no numbering switch. Constant domains use EU. Search finds a Kabat number by the scheme name (`Kabat 100A`) or by a chain prefix (`H100A`, `L27`); both land on chain H at IMGT 111B. Tests: `numbering.test.ts`, `search.test.ts`, `numbering-fold.spec.ts`.

The two rows in each CDR comparison window align by the 1HZH full-chain residue index. Each window includes the union of the two CDR definitions and up to two modeled residues at either end. Select a number to move the cursor. Kabat ranges for VH are 31–35, 50–65 and 95–102. For Vκ they are 24–34, 50–56 and 89–97. An insertion belongs to the range of its base number. The core row shows C23, W41 and C104 in IMGT. Their Kabat equivalents are C22, W36 and C92 in VH, and C23, W35 and C88 in Vκ. [Kabat numbering comparison from IMGT](https://www.imgt.org/IMGTScientificChart/Numbering/IMGT-Kabat_part1.html) · [IMGT numbering](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html)

Run `uv run --locked --group numbering python -m abs_pipeline.numbering` in `pipeline/` to regenerate `data/ref/1HZH_kabat.json`. The locked ANARCII release converts each numbered 1HZH sequence to Kabat and preserves its full-chain indices. The offline exporter verifies that both schemes cover the same indices on H, K, L and M. The site exports variable-domain numbering and the established human framework reference letters. [ANARCII paper](https://doi.org/10.1038/s42003-026-10186-z)

Tests for mapping and windows are in `pipeline/tests/test_numbering_fold.py` and `web/src/logic/numbering.test.ts`. Search, link restoration and browser interactions are covered by `search.test.ts`, `url.test.ts` and `numbering-fold.spec.ts`.

## Functional Sites (Human IgG1, EU, Heavy Chain)

| Category | Positions | Source |
|---|---|---|
| FcRn binding | 253, 254, 310, 435, 436 | [Shields 2001](https://doi.org/10.1074/jbc.M009483200); 253/310/435 also in [PMC9568614](https://pmc.ncbi.nlm.nih.gov/articles/PMC9568614) |
| Fcγ receptor binding | 234–237, 265, 327, 329 | [Shields 2001](https://doi.org/10.1074/jbc.M009483200) |
| C1q binding | 270, 322, 329, 331 | [Idusogie 2000](https://doi.org/10.4049/jimmunol.164.8.4178) |
| N297 glycosylation | 297 | [Vidarsson 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/) |

These are **representative sites, not complete contact interfaces**. Verification status (checked 2026-12-12): the full texts of both papers are subscription-only and could not be read. The [Idusogie 2000 abstract](https://pubmed.ncbi.nlm.nih.gov/10754313/) names D270, K322, P329 and P331 as the alanine substitutions that significantly reduced C1q binding and complement activation, and reports that E318 and K320 had little or no effect; this matches the C1q set above. The Shields 2001 abstract names no individual residues, so the FcRn and Fcγ receptor positions rest on secondary citations (253/310/435 in PMC9568614) and have not been checked line-by-line against its tables. Per-residue magnitudes from either paper are not used on the site. Positions are annotated for IgG1; relative binding across subclasses is shown in the site's function comparison table.

## Disulfide Bonds

| Chain | Pairings |
|---|---|
| Heavy chain | IMGT 23–104; EU 144–200, 261–321, 367–425 (intra-chain); 220 → light chain 214; 226, 229 → same position on the other heavy chain |
| κ light chain | IMGT 23–104; EU 134–194 (intra-chain); 214 → heavy chain 220 |

Test invariant: every disulfide recorded in 1HZH appears in the table above, and the only entry absent from the structure file is C229.

## Walk Hints and Readout

When the cursor is inside a CDR, the readout displays its IMGT range; on either cysteine of a disulfide bond, it shows both endpoints and whether the bond is intra-domain or inter-chain. EU C229 pairing is shown from the IgG1 reference with a note that 1HZH does not record this bond. Functional sites follow the table above, and residues belonging to multiple categories (such as EU 329) display one hint per category. The site marks above the walk slider share one row, coloured CDR, S–S, FcRn, Effector and FR with a key beside the sequence letters; a residue in several groups takes the first in that order. "Effector" groups Fcγ, C1q, and glycosylation. Hint source links reuse the references listed above.

The lower-left corner of the 3D stage permanently shows the current residue's IMGT or EU number, domain, amino-acid letter or FR reference badge (other variable-region positions display a hidden-residue notice), and N-to-C residue index out of total chain length. While loading or if structure loading fails, the readout still tracks the slider; the hints above it stop taking pointer events so they cannot cover the loading and retry controls. Site annotations stack above the pinned readout and scroll when taller than the available space. The cursor starts at the N terminus, and switching between heavy and light chain restarts at the N terminus as well. The sequence strip, camera follow toggle, residue step buttons, and playback speed live along the bottom of the walk bar. Every letter of the strip is a button that jumps to that residue, and the two step buttons move one residue at a time. Layout and fallback states are verified in `web/e2e/walk.spec.ts`.

Base playback speed is 20 modeled residues per second. Progress advances each frame by `elapsed_seconds × 20 × speed`, with selectable rates of 0.5×, 1×, 2×, and 4×. The readout uses the integer floor of progress. Functional sites, CDRs, and camera transitions never pause playback; playback stops at the C-terminus and restores the full overview. Examples: heavy-chain residue index 307 is EU N297 and triggers the glycosylation hint; light-chain residue index 135 is EU C134 and shows its intra-domain bond to EU C194. Toggling camera follow while nothing is playing only changes what playback will do next; it never cancels the current focus. Picking a residue on the second heavy chain K or the second light chain M keeps the 3D cursor on that chain, and scrubbing afterwards follows the same residue on that chain instead of jumping back to H or L. Tests live in `web/src/logic/{hints,walk}.test.ts` and `web/src/state.test.ts`.

## Variable-Region Framework Conserved Positions and Boundary Patterns

Structural anchors follow [IMGT V-DOMAIN numbering](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html). C23 and C104 form the intra-domain disulfide, W41 packs into the hydrophobic core, position 89 conserves hydrophobic character (illustrated with L on the sequence strip), and 118 is the J-region anchor—typically W in VH and F in Vκ—within the 118–121 J motif.

The table below lists human VH and Vκ framework examples. Positions follow the structure's IMGT alignment, drawing from the [human IGHV alignment](https://www.imgt.org/IMGTrepertoire/Proteins/protein/human/IGH/IGHV/Hu_IGHVallgenes.html), [human IGHV/IGKV/IGLV germline map](https://pubmed.ncbi.nlm.nih.gov/10575277/), [IMGT-numbered VH/Vκ framework display](https://www.imgt.org/IMGTrepertoire/GenesClinical/humanized/bevacizumab/bevacizumab_ProteinDisplay.html), and [human IGKJ alignment](https://www.imgt.org/IMGTrepertoire/Proteins/protein/human/IGK/IGKJ/Hu_IGKJallgenes.html).

| IMGT | VH example | Vκ example |
| --- | --- | --- |
| FR1 start | 1–4 QVQL / EVQL | 1–8 DIQMTQSP / EIVLTQSP |
| 23 | C23 | C23 |
| 41–44 | WVRQ | WYQQ |
| FR2 end | 50–54 LEWIG / LEWMG | 52–55 LLIY / LVIY |
| 75–80 | — | RFSGSG |
| 89 | hydrophobic, e.g. L | hydrophobic, e.g. L |
| 102–104 | YYC | YYC |
| 118–122 | WGxGT | FGxGT |
| FR4 end | 125–128 TVSS | 123–127 KLEIK / KVEIK |

Letters appear only at the reference positions listed above. Variable positions keep a placeholder dot (such as `x` at IMGT 120); CDRs, insertions, and all other variable-region positions display no letter. The exported field `fr` stores the reference letter, `motif` stores the hint key, and `aa` is omitted in variable domains. Verified in `pipeline/tests/test_features.py::test_framework_examples`, `pipeline/tests/test_export.py::test_export_hides_model_letters_in_variable_domains`, and `web/src/logic/hints.test.ts`.

## 3D Wash Gradient and Depth Clipping

Modeled residues are colored along an N-to-C gradient interpolated in OKLab. The wash front stays at the moving cursor: residues up to the cursor take the gradient, and only the residue the cursor is travelling towards blends in, with the smoothstep weight `t²(3 − 2t)`, where `t = clamp(1 − (index − progress), 0, 1)`. Example: at progress 4.5, residue 4 is fully coloured, residue 5 is half blended and residue 6 is gray. When the OS `prefers-reduced-motion` setting is enabled, the weight drops directly to zero past the current residue. The filled part of the walk slider repeats the same N-to-C gradient, so no separate legend is shown. Line, cartoon, and surface modes all share this rule. Tests: `walk.test.ts`, `color.test.ts`, `trace.test.ts`.

Depth clipping slices symmetrically in front of and behind the camera target. Minimum half-thickness is `max(4 Å, focus_sphere_radius / 4)`, clamped not to exceed the full-view half-thickness. Between 15% and 100%, the normalized depth value is squared to interpolate up to the full-view half-thickness. Focusing a domain defaults to 60% depth, focusing a residue or difference site defaults to 45%, and leaving focus restores 100%. **Reset view** restores the camera frame and the full depth only: Ig-fold isolation, the binding partner and the engineering preset stay as the user left them. Lines and labels share the same clipping planes as Mol*, and points outside the slab cannot be picked. Tests: `focus.test.ts`, `trace.test.ts`, `state.test.ts`, and `e2e/walk.spec.ts`.

- **Line**: uses the fractional part of continuous progress to linearly interpolate between adjacent α-carbon positions in 3D space before projecting onto the canvas. At chain endpoints, focused residue selections, or under reduced motion, the cursor snaps to the integer residue. Dot radius is 0.8× the active chain's stroke width at the same depth and zoom, outlined with a 1.25 px background-colored halo. No dot is drawn when the interpolated point lies outside the clipping slab.
- **Cartoon**: highlights the current integer residue directly on the Mol* ribbon so it receives scene lighting, occlusion, and clipping with the mesh.
- **Surface**: highlights the surface patch belonging to the current residue in Mol* and overlays an unlabeled 8 px marker dot at its projected α-carbon so back-facing sites remain visible through geometry while still hiding when clipped.

All three cursors share `--color-3d-cursor` for light and dark themes, while disulfide pairings and the N/C termini remain labelled; there are no fixed residue ticks. Cartoon and surface meshes are drawn without a silhouette outline. They refresh colors and sync to WebGL whenever the active residue or theme changes. Tests: `trace.test.ts` (interpolation, dot, and clipping), `contrast.test.ts` (theme colors), and `e2e/walk.spec.ts` (modes, labels, click focus, and mesh recoloring).

## Ig-Fold Anatomy

Choose **Ig fold** and a domain to show its two β-sheet faces in line, cartoon or surface mode. The camera starts at the domain and the cursor at its core tryptophan. The view highlights the two cysteines and projects the bond between their sulfur atoms. Moving within the same domain retains the fold display, and so does scrubbing out of the domain or switching to Surface; the fold ends only when the user turns it off, selects a domain that is not part of the current fold, starts playback, or opens an engineering preset or a binding partner. A share parameter such as `fold=CH2` restores the domain and its focus.

The canonical V-set has nine named strands. Face 1 is A, B, E and D. Face 2 is G, F, C, C′ and C″ with an A′ segment of strand A. C1-set has seven named strands with A, B, E, D on face 1 and G, F, C on face 2. The colors in the structure follow the deposited β segments, where a named strand can span multiple observed segments or include a short extra segment. [IMGT domain guide](https://www.imgt.org/IMGTindex/Domain.php) · [Ig fold overview](https://pmc.ncbi.nlm.nih.gov/articles/PMC4022342/)

| Domain | 1HZH reference | Sheet IDs grouped as face 1 / face 2 | Disulfide / core tryptophan |
|---|---|---|---|
| VH | H | A and C / B | IMGT C23–C104 / W41 |
| Vκ | L | R / S | IMGT C23–C104 / W41 |
| CH1 | H | D / E | EU C144–C200 / W158 |
| CH2 | H | F / G | EU C261–C321 / W277 |
| CH3 | H | H / I | EU C367–C425 / W381 |
| Cκ | L | T / U | EU C134–C194 / W148 |

The pipeline maps the deposited author residue IDs in `_struct_sheet_range` onto the modeled chain positions and deduplicates coincident ranges. It checks the Cys and Trp identities and a sulfur-to-sulfur distance of 1.8–2.4 Å, then applies the same orientation as the viewer. Tests verify the reference anchors, both faces, sulfur distances, palette roles and shareable domain focus in `test_numbering_fold.py`, `color.test.ts`, `state.test.ts`, `url.test.ts` and `numbering-fold.spec.ts`. [PDB 1HZH](https://www.rcsb.org/structure/1hzh)

## Domain and Hinge Boundaries

Boundaries follow [IMGT variable-domain numbering](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html) and EU constant-region numbering using conserved sequence anchors in `pipeline/src/abs_pipeline/chains.py`. On 1HZH heavy chain H, VH ends at IMGT 128, CH1 spans EU 118–215, the hinge spans EU 216–230, CH2 spans EU 231–340, and CH3 spans EU 341–447. On light chain L, VL ends at IMGT 127 and Cκ spans EU 108–214. N-terminal residue indices on chain H for the starts of CH1, hinge, CH2, and CH3 are 128, 226, 241, and 351; Cκ on chain L starts at index 109. Verified in `pipeline/tests/test_export.py::test_exported_domain_boundaries`.

## IgG2 Disulfide Isoforms

In isoform A (A/A), both Fab arms form direct light-to-heavy disulfide bonds and the hinge contains four inter-heavy bonds. In A/B (one arm) and B (B/B, both arms), Fab disulfides link to the upper hinge instead, leaving three and two inter-heavy bonds respectively. In a shifted arm the light-chain C-terminal cysteine pairs with one upper-hinge cysteine of its own heavy chain and the CH1 cysteine pairs with one on the opposite heavy chain, so both arms of isoform B are drawn with the same two upper-hinge rows and mirror each other. The schematic depicts connection topology and the number of shifted arms; the order in which the two upper-hinge cysteines take the Fab peptides varies between subvariants, so consult the primary papers for exact pairings. Example: A/B retains one direct H–L bond on one side and draws two connections into the upper hinge on the other. Sources: [Wypych 2008](https://pubmed.ncbi.nlm.nih.gov/18339624/), [Dillon 2008](https://pubmed.ncbi.nlm.nih.gov/18339626/), [Lightle 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2867015/). Tests: `web/src/logic/diagram.test.ts`.

## IgG4 Fab-Arm Exchange Schematic

Before exchange: two inter-heavy disulfide bonds (C226, C229). Half-molecule: C226 and C229 form an intra-chain disulfide within each heavy chain, leaving no inter-heavy bonds. After exchange: recombination with a half-molecule from another IgG4 restores the same inter-heavy bond pattern as before exchange. S228 facilitates intra-chain bond formation, and R409 weakens CH3–CH3 association. Source: [Vidarsson 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/). The diagram is schematic. Tests: `web/src/logic/diagram.test.ts`.

## Subclass Hinges and Difference Sites

The hinge is the UniProt segment following CH1 (98 residues) and preceding EU 231. Difference sites are EU positions outside the hinge where IGHG1–4 and the IgG1 REM allotype are not all identical. Inter-heavy disulfide counts equal the number of cysteines in the reference hinge minus C220 (light-chain pairing) for IgG1, giving 2/4/11/2 (with IgG2 representing the A/A isoform). Schematic hinge height is `14 + 1.7 × residue_count`, preserving length order while compressing scale. When another subclass is selected, heavy-chain cursor hints report differences against the IgG1 reference at that EU position—for example IgG4 K409→R or the IgG2 deletion at G236—while the 3D view continues displaying 1HZH. Tests: `pipeline/tests/test_export.py`, `web/src/logic/diagram.test.ts`, and `web/src/logic/hints.test.ts`.

The difference alignment reuses the pipeline's EU domain boundaries to group columns into CH1, CH2, and CH3. Each column displays IgG1 (KDL reference), IgG2–4, and IgG1 REM, highlighting residues that differ from KDL and marking deletions with a hyphen. Examples: EU 131 belongs to CH1, the IgG2 deletion at EU 236 belongs to CH2, and EU 409 belongs to CH3. Clicking a column moves the heavy-chain cursor to that EU position on 1HZH while keeping the active subclass selection. Tests: `pipeline/tests/test_export.py::test_difference_groups_use_eu_domain_boundaries` and `web/e2e/comparison.spec.ts`.

## Quick Jump

Focus the search box with `/`, `⌘K`, or `Ctrl+K`. Browse the results with the arrow keys, press Enter to jump, or press Esc to dismiss the list. The index uses the observed residues and annotations exported for the reference heavy chain H and light chain L of 1HZH. Input ignores case, whitespace, dash variants, and full-width distinctions. Exact aliases take precedence over prefix matches. The list shows up to ten matches. Tests for indexing and keyboard selection are in `web/src/logic/search.test.ts` and `web/e2e/search-glossary.spec.ts`.

- **Numbered residues.** `EU297` locates the numbered residue. `IMGT 104` offers both H and L, and a suffix such as `111A` can be entered as printed. Constant-region residues can also be searched by the IgG1 reference letter, as in `N297`. The variable-region index uses position numbers from the export.
- **Domains and CDRs.** A domain such as `CH2` uses the normal domain selection and takes the cursor to its first modeled residue, as the domain buttons on the walk ruler do. `CDR-H3` takes it to the first modeled residue annotated as heavy-chain CDR3. `CDR3` offers both chains.
- **Functional sites.** The keyword shortcuts use a representative structural position for each curated annotation. `N297` opens the glycan card. `FcRn` goes to H EU 310, `FcγR` to H EU 234, and `C1q` to H EU 322. Use EU numbering to look up the other annotated positions in [Functional Sites](#functional-sites-human-igg1-eu-heavy-chain).
- **Disulfide bonds.** Search `disulfide`, `S–S`, or an endpoint such as `C226`. The H–L connection is listed once. The card describes the exported pairing and retains the reference-only note for EU C229.
- **Engineering presets and binding partners.** `LALA`, `LALA-PG`, `YTE`, `LS`, `S228P`, `afucosylation`, and a substitution such as `P329G` open that preset; `FcRn`, `FcγRIIIa`, `C1q`, and a PDB ID such as `3SGJ` open the aligned 3D complex. These entries come first, and the residue and site results stay below them.

Choosing a result stops playback and keeps the active IgG subclass. The URL retains the chain, cursor, and selection so reopening the link restores the structural focus and associated card. Encoded search annotations are checked against the restored residue. See `web/src/state.test.ts` and `web/src/logic/url.test.ts`.

## Glossary Popovers

A dashed underline marks a term with a definition. Hover to read, or activate the term by click, Enter, or Space. Each definition links to its source. Esc dismisses a keyboard-opened definition and returns focus to its term. The popover repositions to fit inside the viewport.

Definitions live in `web/src/locales/{en,zh}.json`. The corresponding source mapping and inline aliases live in `web/src/logic/glossary.ts`. In the descriptions and function table, terms retain their original spelling and case. Longer matches take priority, so `FcγRIIIa` opens the Fcγ receptor definition as a single term. The tests in `glossary.test.ts`, `i18n.test.ts`, `contrast.test.ts`, and `search-glossary.spec.ts` cover completeness, matching, contrast, and interaction.

## Exported Site Data

Running `uv run python -m abs_pipeline.export` inside `pipeline/` generates `web/src/data/igg.json` (per-residue numbering, domains, sites, disulfides, hinges, subclass differences, Cκ/Cλ sequences, and function table) and `web/public/igg1.cif` (reoriented 1HZH coordinates with Fc at the bottom and Fab arms left and right). The two outputs are plain JSON and mmCIF respectively. `test_export.py::test_committed_files_are_current` verifies byte-for-byte that the committed files match fresh pipeline output.

## Presentation and figure export

**Present** expands the current 3D stage and residue readout and keeps the playback controls, camera reset, and export menu within reach. The view retains its camera, cursor, representation, engineering labels, and active binding partner. The layout uses browser fullscreen when available and fills the browser viewport otherwise. Use **Exit presentation** or Escape to return to the workspace.

### PNG

**Export → Download 3D PNG · 2×** saves the current stage in PNG format. A stage of 800 × 600 CSS pixels becomes 1600 × 1200 image pixels regardless of screen pixel density. Mol* renders the active cartoon, surface, or partner geometry at that size in an offscreen image pass. The line trace is drawn directly at the same resolution. The export composites visible residue marks, projected text, and the Ig-fold disulfide line using their on-screen positions and themed styles. Browser controls and the readout box stay on the page.

With **Include figure caption** selected, the image identifies the selected subclass, 3D representation, any engineering preset, the visible binding partner, and PDB 1HZH. The same 1HZH reference coordinates underlie the viewer across subclasses and engineering presets. If 3D is unavailable, SVG export continues to work.

### SVG

**Export → Preview schematic SVG** opens the active subclass diagram for review before download. It includes the IgG2 disulfide variant or the current IgG4 Fab-arm state and hinge inset, including the P228 marker when S228P is active. Paths, rectangles, and text remain independently editable. The download preserves transforms and takes resolved fill, stroke, and font values from the current theme. Colors are converted to sRGB values and included in the SVG, which can be opened independently and inserted into slides or illustration software.

The bilingual caption and self-contained SVG are checked in `web/src/logic/export.test.ts`. `web/e2e/export.spec.ts` covers presentation fallback and exit, the preserved cursor, standalone S228P SVG geometry, and 2× downloadable PNGs in line and WebGL views, including non-background pixels and the caption toggle.
