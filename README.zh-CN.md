[English](README.md) | **中文**

# play-with-abs

用于在浏览器中自由探索**人 IgG 四个亚型（IgG1–4）**天然结构、铰链区二硫键连接、恒定区序列差异与 Fc 效应功能的纯静态交互网站。

**在线访问：**<https://william-swl.github.io/play-with-abs/>

> 面向桌面浏览器设计（最小窗口宽度 1024 px），支持英文（默认）与中文切换，以及浅色/深色主题。

## 核心功能

- **3D 结构与链的走向（[PDB 1HZH](https://www.rcsb.org/structure/1HZH)）**
  - 基于 Mol* 渲染完整人 IgG1κ 晶体结构，支持 **线条**（默认 α 碳走线）、**卡通**、**表面** 三种显示模式即时切换。
  - 沿重链或轻链从 N 端到 C 端推进：采用 OKLab 蓝→橙连续晕染、可调匀速播放（`0.5×`、`1×`、`2×`、`4×`）、进入结构域自动镜头跟随与对称景深裁剪。
  - 左下角常驻残基读数（IMGT/EU 编号、结构域、恒定区氨基酸字母或人源 VH/Vκ 框架参考标记、N 端起算序号），并在读数上方按位点展开 CDR、二硫键、FcRn、Fcγ 受体、C1q、N297 糖基化及亚型差异提示。
- **IgG1–4 亚型示意图**
  - 2×2 并排展示四个亚型的结构域、保持长短顺序的压缩铰链（`15 / 12 / 62 / 12` 个残基）、真实链间二硫键连接（`2 / 4 / 11 / 2` 条重链间键，以及 IgG1 C220 与 IgG2–4 C131 轻重链成键位置差异）与 N297 糖链。
  - 支持交互切换 **IgG2 二硫键异构体**（`A`、`A/B`、`B`）与 **IgG4 Fab 臂交换** 三种状态（交换前 / 半分子 / 交换后，附 C226–S228–C229 核心铰链放大图）。
- **联动说明卡片与首屏以下对比区**
  - 在 3D 结构、示意图、结构域标尺或差异位点任一处选中，其余视图同步高亮，并在右侧展示简洁专业的说明卡片（可展开“背景”说明、铰链与 Cκ/Cλ 序列及原始文献链接）。
  - 按 EU 编号与 CH1/CH2/CH3 分组的 **恒定区差异位点对齐**（IGHG1–4 与 IgG1 REM 同种异型，点击直接定位 3D 游标），以及 **IgG1–4 功能对比表**（Fcγ 受体、C1q、FcRn、半衰期与血清占比）。
- **可分享链接**
  - 亚型、链、残基位置、显示模式、选中对象及异构体/换臂状态编码在 URL 参数（`sub`、`chain`、`pos`、`rep`、`sel`、`iso`、`arms`）中，复制链接即可还原同一视图。
  - 语言、深浅色、镜头跟随和播放速率保存在 `localStorage`。

## 科学文档

项目中每一项编号规则、结构域边界、位点注释、视觉算法和表格转录均有对应文档（含规则、来源、示例）并与自动化测试一一追溯：

- [结构清单（`docs/zh/structures.md`）](docs/zh/structures.md) — 1HZH 链组成、缺失残基、与 UniProt 差异、同种异型与朝向说明。
- [编号与提示位点（`docs/zh/features.md`）](docs/zh/features.md) — IMGT/EU 编号、CDR、功能位点、二硫键、可变区框架参考、行进提示、3D 晕染与景深、IgG2 异构体、IgG4 换臂与亚型差异。
- [Fc 结合伙伴](docs/zh/complexes.md) — FcRn、FcγRIIIa 与 C1q 的参考结构、叠合、接触规则和界面操作。
- [IgG 亚型功能对比表（`docs/zh/functions.md`）](docs/zh/functions.md) — Vidarsson 2014 Table 1 转录规则、计算行及校验逻辑。

英文文档位于 [`docs/`](docs/structures.md)。

## 目录结构

```text
play-with-abs/
├── data/                # 入库的 1HZH 原始 mmCIF、UniProt FASTA、IMGT 编号与功能表数据
├── pipeline/            # 离线 Python（uv）管线，生成站点 JSON 与重定向后的 mmCIF
├── web/                 # Vite + React + TypeScript 静态网站（部署至 GitHub Pages）
├── docs/                # 中英文科学文档（英文在 docs/，中文在 docs/zh/）
├── .specs/              # 全局设计文档（roadmap.md）与冻结的静态原型 / design tokens
└── .github/workflows/   # CI（pipeline + web + Playwright e2e）与 GitHub Pages 部署
```

## 本地开发

网站为纯静态构建，运行时不依赖后端或外网；离线管线的导出结果（`web/src/data/igg.json` 与 `web/public/igg1.cif`）已直接入库。

### 前端站点（`web/`）

需要 Node.js 24+（见 [`.github/workflows/ci.yml`](.github/workflows/ci.yml)）。

```bash
cd web
npm ci
npm run dev
```

检查与测试：

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium   # 仅首次需要
npm run e2e
```

### 离线数据管线（`pipeline/`）

需要 Python 3.11+ 与 [`uv`](https://docs.astral.sh/uv/)。

```bash
cd pipeline
uv sync --locked
uv run python -m abs_pipeline.export   # 重新生成 web/src/data/igg.json 与 web/public/igg1.cif
uv run ruff check src tests
uv run ruff format --check src tests
uv run pytest
```

如需使用 ANARCII 重新生成可变区 IMGT 编号（`data/ref/1HZH_imgt.json`，会安装 PyTorch）：

```bash
cd pipeline
uv run --group numbering python -m abs_pipeline.imgt
```

## 数据来源、引用与许可

- **代码许可**：[MIT License](LICENSE)。
- **3D 结构**：[PDB 1HZH](https://www.rcsb.org/structure/1HZH)（CC0）— Saphire et al., *Science* 2001（[PMID 11498595](https://pubmed.ncbi.nlm.nih.gov/11498595/)）。
- **参考序列**：[UniProt](https://www.uniprot.org/) `P01857`（IGHG1）、`P01859`（IGHG2）、`P01860`（IGHG3）、`P01861`（IGHG4）、`P01834`（IGKC）、`P0DOY2`（IGLC2）（CC BY 4.0）。
- **3D 渲染引擎**：[Mol*](https://molstar.org/) — Sehnal et al., *Nucleic Acids Research* 2021。
- **主要免疫学文献**：[IMGT](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html)、[Vidarsson et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/)、[Shields et al. 2001](https://doi.org/10.1074/jbc.M009483200)、[Idusogie et al. 2000](https://doi.org/10.4049/jimmunol.164.8.4178)、[Wypych et al. 2008](https://pubmed.ncbi.nlm.nih.gov/18339624/)、[Dillon et al. 2008](https://pubmed.ncbi.nlm.nih.gov/18339626/)。
