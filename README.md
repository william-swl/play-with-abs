**English** | [中文](README.zh-CN.md)

# play-with-abs

An interactive static web application for exploring the four human IgG subclasses (**IgG1–4**)—their native architecture, hinge disulfide connectivity, constant-region sequence differences, and Fc effector functions.

**Live site:** <https://william-swl.github.io/play-with-abs/>

> Designed for desktop browsers (minimum viewport width 1024 px). Supports English (default) and Chinese, plus light and dark themes.

## Features

- **3D Structure & Chain Walk ([PDB 1HZH](https://www.rcsb.org/structure/1HZH))**
  - Interactive full-length human IgG1κ powered by Mol* with instant switching across **Line** (default α-carbon trace), **Cartoon**, and **Surface** modes.
  - Walk along the heavy or light chain from N- to C-terminus with an OKLab blue-to-orange wash gradient, adjustable playback speed (`0.5×`, `1×`, `2×`, `4×`), automatic domain camera-follow, and symmetrical depth clipping.
  - Pinned lower-left residue readout (IMGT/EU number, domain, constant-region amino acid or human VH/Vκ framework reference motif, and N-to-C residue index) with contextual hints for CDRs, disulfide bonds, FcRn, FcγR, C1q, N297 glycosylation, and subclass differences.
- **IgG1–4 Subclass Schematics**
  - 2×2 diagrams showing domains, compressed hinges in relative length order (`15 / 12 / 62 / 12` residues), authentic inter-chain disulfide wiring (`2 / 4 / 11 / 2` inter-heavy bonds; IgG1 C220 vs. IgG2–4 C131 light-chain linkage), and N297 glycans.
  - Interactive **IgG2 disulfide isoform** toggle (`A`, `A/B`, `B`) and **IgG4 Fab-arm exchange** states (`Before`, `Half-molecule`, `After` with a core hinge zoom around C226–S228–C229).
- **Linked Explanations & Below-the-Fold Comparisons**
  - Clicking any domain, hinge, disulfide, subclass, 3D residue, or alignment column synchronizes all views and opens a concise info card with expandable background notes, sequences (hinges, Cκ/Cλ), and primary sources.
  - EU-numbered **constant-region difference alignment** across IGHG1–4 and the IgG1 REM allotype (grouped by CH1, CH2, and CH3) and an **IgG1–4 function comparison table** (Fcγ receptors, C1q, FcRn, serum half-life, and serum share).
- **Shareable URLs**
  - Active view state is encoded in query parameters (`sub`, `chain`, `pos`, `rep`, `sel`, `iso`, `arms`) so any copied URL restores the exact selection and cursor position.
  - UI preferences (language, theme, camera follow, playback speed) persist in `localStorage`.

## Scientific Documentation

Every numbering rule, boundary, site annotation, visual encoding formula, and table transcription is documented with literature citations and verified by automated tests:

- [Structure Inventory (`docs/structures.md`)](docs/structures.md) — 1HZH chain layout, missing residues, UniProt differences, allotype, and orientation.
- [Numbering and Annotated Sites (`docs/features.md`)](docs/features.md) — IMGT/EU numbering, CDRs, functional sites, disulfides, framework reference patterns, walk readout, 3D wash/depth clipping, IgG2 isoforms, IgG4 Fab-arm exchange, and subclass differences.
- [Fc binding partners](docs/complexes.md) — FcRn, FcγRIIIa and C1q references, structural alignment, contact rules, and overlay controls.
- [IgG Subclass Function Table (`docs/functions.md`)](docs/functions.md) — Vidarsson 2014 Table 1 transcription rules, computed hinge/bond rows, and validation.

Chinese versions live under [`docs/zh/`](docs/zh/structures.md).

## Repository Structure

```text
play-with-abs/
├── data/                # Committed raw 1HZH mmCIF, UniProt FASTAs, IMGT numbering, Fc function table
├── pipeline/            # Offline Python (uv) pipeline generating web data and oriented mmCIF
├── web/                 # Static Vite + React + TypeScript site (deployed to GitHub Pages)
├── docs/                # Bilingual scientific documentation (English in docs/, Chinese in docs/zh/)
├── .specs/              # Project roadmap and frozen design prototype / tokens
└── .github/workflows/   # CI (pipeline + web + Playwright e2e) and GitHub Pages deployment
```

## Local Development

The deployed site is 100% static and requires no backend or runtime network calls. Committed outputs from the offline pipeline (`web/src/data/igg.json` and `web/public/igg1.cif`) are already checked into the repository.

### Web App (`web/`)

Requires Node.js 24+ (see [`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

```bash
cd web
npm ci
npm run dev
```

Checks and tests:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium   # first time only
npm run e2e
```

### Offline Data Pipeline (`pipeline/`)

Requires Python 3.11+ and [`uv`](https://docs.astral.sh/uv/).

```bash
cd pipeline
uv sync --locked
uv run python -m abs_pipeline.export   # regenerate web/src/data/igg.json and web/public/igg1.cif
uv run ruff check src tests
uv run ruff format --check src tests
uv run pytest
```

To regenerate IMGT variable-region numbering (`data/ref/1HZH_imgt.json`) with ANARCII (installs PyTorch):

```bash
cd pipeline
uv run --group numbering python -m abs_pipeline.imgt
```

## Data Sources, Citations, and License

- **Code**: Licensed under the [MIT License](LICENSE).
- **3D Structure**: [PDB 1HZH](https://www.rcsb.org/structure/1HZH) (CC0) — Saphire et al., *Science* 2001 ([PMID 11498595](https://pubmed.ncbi.nlm.nih.gov/11498595/)).
- **Reference Sequences**: [UniProt](https://www.uniprot.org/) `P01857` (IGHG1), `P01859` (IGHG2), `P01860` (IGHG3), `P01861` (IGHG4), `P01834` (IGKC), `P0DOY2` (IGLC2) (CC BY 4.0).
- **3D Renderer**: [Mol*](https://molstar.org/) — Sehnal et al., *Nucleic Acids Research* 2021.
- **Key Immunological References**: [IMGT](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html), [Vidarsson et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/), [Shields et al. 2001](https://doi.org/10.1074/jbc.M009483200), [Idusogie et al. 2000](https://doi.org/10.4049/jimmunol.164.8.4178), [Wypych et al. 2008](https://pubmed.ncbi.nlm.nih.gov/18339624/), [Dillon et al. 2008](https://pubmed.ncbi.nlm.nih.gov/18339626/).
