# v1 开发计划

记录日期：2026-12-08。功能边界以 [`scope.md`](scope.md) 为唯一依据；本文件只回答“怎么做、按什么顺序做、做到什么程度算完成”。范围变化先改 `scope.md`，再改本文件。

## 1. 目标与完成定义

把 `design/` 中已确认的静态原型做成正式网站：Vite + React + TypeScript + Mol*，部署到 GitHub Pages，功能与 `scope.md` 一致。

v1 完成须同时满足：

1. `scope.md`“页面与交互”中的每一项都已实现，并与原型逐屏对照过（中/英 × 浅/深 四种组合）。
2. `scope.md`“文档与测试”中列出的每个科学处理步骤，在 `docs/` 中有说明，在测试中有对应用例，见 [§5 追溯表](#5-文档与测试追溯表)。
3. CI 在 main 上全绿，GitHub Pages 已部署，线上地址打开即可用；分享链接能还原视图。
4. 正文对比度达 WCAG AA（由测试检查），宽度低于 1024px 只显示提示。

## 2. 现状（2026-12-08）

| 部分 | 已有 | 缺口 |
|---|---|---|
| 离线管线 `pipeline/` | gemmi 读 1HZH；EU / IMGT 编号、结构域、CDR、功能位点、二硫键、亚型铰链与差异位点；导出 `design/data.js`、`design/structure.js`；23 个测试全部通过 | 功能对比表数据硬编码在原型 `app.js`，没有数据文件、文档和测试；结构域边界、IgG2 A/B 异构体没有独立文档段落 |
| 原型 `design/` | 单页覆盖 `scope.md` 全部交互：3D 三种显示、链走向播放、镜头跟随、行进提示、2×2 亚型示意（IgG2 异构体、IgG4 换臂与核心铰链放大）、说明卡片、差异位点对齐、功能表、URL 状态、加载/空/出错/窄屏状态；中英文 key 完全对齐（各 78 个）；tokens 在 `tokens.css` | 原生 JS 拼 HTML 字符串，不是目标技术栈；`?state=` 参数只用于展示原型状态 |
| 3D 模块 `web/src/viewer/` | Mol* 封装（`src.js`）、α 碳走线（`trace.js`）、拉近取景（`focus.js`）；5 个测试通过。M0 从 `design/viewer/` 迁入，`npm run build` 仍把打包结果写到 `design/viewer.js` 供原型使用 | 未类型化；打包产物 3.1 MB |
| 文档 `docs/` | `scope.md`、`structures.md`、`features.md` | 见 §5 中“待补”的行 |
| CI | `.github/workflows/ci.yml` 中 `pipeline`、`web` 两个 job | `web` 还没有 lint、类型检查、e2e，没有部署 |
| 仓库 | 本地 git 仓库，分支 `main` | 没有许可证，没有 GitHub 远端 |

## 3. 技术方案

### 3.1 目录

```
data/          原始结构与参考序列（不变）
pipeline/      离线管线（Python, uv），输出写入 web/
design/        已确认的原型：视觉唯一依据，tokens.css 是 design tokens 的唯一来源
web/           正式网站（Vite + React + TS）
  public/igg1.cif          管线导出：旋转后的 1HZH 坐标
  src/data/igg.json        管线导出：每残基编号、结构域、位点、二硫键；铰链；差异位点；Cκ/Cλ；功能表
  src/locales/{en,zh}.json 全部用户可见文案
  src/viewer/              Mol* 封装、走线、取景（已从 design/viewer 迁入，M2 改写为 TS）
  src/logic/               纯函数：提示、播放节奏、示意图几何、URL 编解码
  src/components/          界面组件
  e2e/                     Playwright 冒烟测试
docs/
.github/workflows/ci.yml
```

**原型的处理**：`design/` 冻结为可打开的快照（`index.html` 连同已构建的 `viewer.js`、`data.js`、`structure.js` 保留，供对照）。3D 模块源码已在 M0 迁到 `web/src/viewer/`；在 M2 改用 Vite 构建之前，`web` 的 `npm run build` 仍向 `design/viewer.js` 写打包结果，M2 后删掉这一步，管线也不再向 `design/` 写文件（M1）。之后若出现原型未覆盖的场景，在 `design/` 新增静态页补原型，确认后再实现。文案以 `web/src/locales/` 为准，原型里的文案只作排版参考。

### 3.2 选型

| 需求 | 选择 | 理由 |
|---|---|---|
| 构建 / 框架 | Vite + React + TypeScript（strict） | `scope.md` 已定 |
| 3D | `molstar`，直接用 `PluginContext`，不用它的 React UI | 原型已验证此用法，且 scope 要求不显示 Mol* 面板 |
| i18n | `i18next` + `react-i18next` + `i18next-browser-languagedetector`（只读写 localStorage，回退 `en`） | scope 已定；默认英文，切换后持久化 |
| 文案 key 校验 | react-i18next 的 TypeScript 资源类型声明 + en/zh key 集合一致性测试 | 用错 key 由类型检查拦下，漏翻译由测试拦下 |
| 状态 | React `useReducer` + Context | 一页、一份状态，不需要状态库 |
| URL 状态 | 自写 `logic/url.ts`（`URLSearchParams`），约几十行 | 没有路由需求，引入路由库不划算；scope 要求往返测试 |
| 单元 / 组件测试 | Vitest + Testing Library + jsdom | 与 Vite 同源配置 |
| 端到端冒烟 | Playwright（Chromium） | 单元测试覆盖不到“页面真的能用” |
| Lint / 格式 | ESLint（typescript-eslint、react-hooks）+ Prettier；Python 保持 ruff | 社区默认组合 |
| 对比度检查 | `culori` 的 `wcagContrast`，解析 `design/tokens.css` | tokens 是 oklch，culori 直接支持 |
| 字体 | Fontsource 自托管 Host Grotesk、Atkinson Hyperlegible Mono | 运行时不请求 Google Fonts；M1 确认包可用，不可用则把 woff2 入库 |
| 部署 | GitHub Actions：`configure-pages` → `upload-pages-artifact` → `deploy-pages` | 官方动作 |
| 包管理 | npm + `package-lock.json`；Python 用 uv + `uv.lock` | 沿用现有 |

### 3.3 数据流

```
data/raw/1HZH.cif.gz ─┐
data/ref/*.fasta ─────┼─► pipeline (python -m abs_pipeline.export) ─► web/src/data/igg.json
data/ref/1HZH_imgt.json┤                                            └► web/public/igg1.cif
data/ref/fc_functions.json (新增)
```

- 两个导出文件入库；管线测试保证入库文件与管线输出一致（沿用 `test_committed_files_are_current`，路径改到 `web/`）。
- `igg.json` 随首屏 bundle 加载（约 80 KB）；`igg1.cif`（约 700 KB，Pages 传输时 gzip）和 Mol* 代码块都在运行时异步加载，2D 部分不等 3D 就能用；3D 加载失败显示原型中的出错状态，其余部分照常可用。
- `web/src/data/types.ts` 手写数据类型；组件只通过这些类型读数据。

### 3.4 应用结构

- **组件**：`TopBar`（标题、语言、深浅色）、`SubclassRail`（四个 `SubclassDiagram`、IgG2 异构体切换、IgG4 换臂三态与核心铰链放大图）、`Stage`（`Viewer3D`、显示模式与缩放/重置、`Callout` 行进提示）、`WalkBar`（播放、滑块、`DomainRuler`、`SiteLanes`、`Readout`、`LetterStrip`、镜头跟随开关）、`InfoCard`、`DifferenceAlignment`、`FunctionTable`、`NarrowNotice`。
- **纯逻辑**（全部有单元测试）：`hints.ts`（某残基该弹出哪些提示，含 IgG2–4 差异）、`walk.ts`（停留时长、到达 C 端、按结构域跳转）、`diagram.ts`（铰链压缩、二硫键连线、异构体与换臂状态）、`url.ts`、`viewer/trace.ts`、`viewer/focus.ts`。
- **联动**：所有选中都派发同一个 `select` action，reducer 统一更新 `sel / sub / chain / pos`；组件只读状态、不互相调用。规则沿用原型 `app.js` 的 `act()`，迁移时逐条写成 reducer 测试。
- **URL**：参数为 `sub`、`chain`、`pos`、`rep`、`sel`、`iso`、`arms`。`pos` 存从 N 端起的残基序号（不是数组下标），数据更新后旧链接仍指向同一残基。非法值逐项回退默认值。语言、深浅色、镜头跟随存 localStorage，不进 URL；所有 localStorage 读写都包 try/catch。
- **样式**：`web` 直接 `@import` `design/tokens.css`（Vite `server.fs.allow` 放行上级目录），不复制 tokens；组件样式从 `design/app.css` 拆分迁入，只用 tokens 取值。

## 4. 里程碑

按顺序推进，前一个通过验收才开始下一个。每个里程碑结束时 CI 全绿。

### M0 仓库与基线（规模：S）

- [x] `git init`（分支 `main`），`.gitignore` 加 `.DS_Store`，首次提交现有内容。
- [x] 3D 模块从 `design/viewer/` 迁到 `web/`（`package.json` 在 `web/`，源码在 `web/src/viewer/`），`design/` 只留原型；重新构建的 `design/viewer.js` 与迁移前逐字节一致。
- [x] 工作流改名为 `.github/workflows/ci.yml`，job 名为 `pipeline`、`web`。
- [ ] 加 `LICENSE`（见 §8）。
- [ ] 建公开 GitHub 仓库 `play-with-abs` 并推送；main 分支保护：CI 不过不能合并；Pages 来源设为 GitHub Actions。
- **验收**：远端 CI 跑通 `pipeline`、`web` 两个 job。

### M1 最小端到端（规模：M）

目标：一个能部署、能看到 1HZH、能切换语言和深浅色的页面，把整条链路先跑通。

- `web/` 脚手架：在现有 `web/package.json` 上加 Vite + React + TS strict、ESLint、Prettier、Vitest、Playwright；Vite `base` 为 `/play-with-abs/`；`.gitignore` 加 `web/dist` 和 Playwright 输出目录。
- 管线导出改写为 `web/src/data/igg.json` + `web/public/igg1.cif`；更新 `test_export.py`。
- i18n 骨架：`en.json` / `zh.json`（先迁入顶栏和状态文案），语言持久化；key 一致性测试。
- 深浅色：首次跟随系统，切换后持久化；引入 `tokens.css`；对比度测试。
- `Viewer3D` 最小版：加载 `igg1.cif`，卡通显示，可旋转、缩放、重置；加载中与出错状态。
- 窄屏提示（< 1024px）。
- CI：`web` job 补上 lint、类型检查、e2e；新增 main 上的 `deploy`（依赖 `pipeline`、`web`）。
- **测试**：i18n key 一致；对比度；e2e：页面打开无控制台错误、语言切换后刷新仍保持、宽 1000px 时只见提示。
- **验收**：Pages 线上地址可打开，四种语言 × 主题组合与原型顶栏、配色一致。

### M2 3D 结构与链的走向（规模：L）

- `web/src/viewer/` 改为 TS（`trace`、`focus` 连同测试），由 Vite 构建；删掉向 `design/viewer.js` 写打包结果的 `build` 脚本，`design/viewer.js` 从此是冻结快照。
- 三种显示（线条默认 / 卡通 / 表面）即时切换，视角与着色不变；不显示 Mol* 面板，不显示可变区侧链。
- 链的走向：选重链/轻链，N→C 蓝到橙渐变，其他链灰色；滑块、播放/暂停；位点处停留；重链 K 的缺失残基画虚线。
- 镜头跟随：进入结构域自动拉近（保留视角方向），其他链半透明且不响应点选，到 C 端拉回全貌；拖滑块或点选时镜头跟随游标；关闭开关立即拉回且不打断播放；“重置视角”退出拉近；`prefers-reduced-motion` 时无过渡动画。
- 标注 N/C 端与编号为 50 倍数的残基；读数（编号、结构域、恒定区残基字母、从 N 端起的序号）、结构域标尺、序列条、位点轨道。
- 行进提示：CDR、二硫键（含配对半胱氨酸及“1HZH 未记录 C229”）、FcRn、Fcγ 受体、C1q、N297，附来源链接。
- 点选 3D 残基 → 游标移到该残基（点在 K/M 上时映射到 H/L 的同一残基）。
- URL 编解码（`url.ts`）在本阶段落地，先覆盖 `chain`、`pos`、`rep`。
- **测试**：`hints`、`walk`、`trace`、`focus`、`url` 单元测试（含往返与非法值回退）；e2e：带 `?chain=L&pos=…&rep=cartoon` 打开后读数与显示模式正确。
- **验收**：与原型逐项对照首屏中部和下方走线条，行为一致。

### M3 亚型示意图、说明卡片与联动（规模：L）

- `SubclassRail`：IgG1–4 四图 2×2，结构域、压缩铰链（保持长短顺序）、按真实连接画的链间二硫键（含 IgG1 C220 与其他亚型 C131 的差异）、N297 糖链；铰链长度和 H–H 键数显示在图下。
- IgG2 A / A/B / B 三态，不画放大图；IgG4 交换前 / 半分子 / 交换后三态，附核心铰链（C226、S228、C229）放大图。
- `InfoCard`：正文、可展开“背景”、来源链接；全部卡片文案迁入 locale；铰链卡显示该亚型铰链序列，CL 卡显示 Cκ 与 Cλ 序列；空状态提示。
- 联动：在示意图、结构域标尺、3D、差异位点任一处选中，其余各处同步高亮；选 IgG2–4 时提示中给出与 IgG1 不同的位置；界面注明结构是 IgG1。
- URL 补齐 `sub`、`sel`、`iso`、`arms`。
- **文档**：`docs/features.md` 补“结构域与铰链边界”“IgG2 二硫键异构体”两段（规则、来源、示例）。
- **测试**：`diagram` 单元测试（四个亚型的铰链压缩长度顺序、各状态下的键数与端点）；reducer 联动测试（每种选中来源 → 期望状态）；管线新增结构域边界已知答案、重链间二硫键数 2/4/11/2 的显式测试；e2e：点 IgG4 → 选“半分子” → 分享链接在新页面还原。
- **验收**：左栏与右栏和原型逐项一致；所有联动路径手动走一遍。

### M4 首屏以下（规模：M）

- 新增 `data/ref/fc_functions.json`：从 Vidarsson 2014 Table 1 转录功能对比表（Fcγ 受体、C1q、FcRn、半衰期、血清占比），每行带来源；铰链长度和 H–H 键数两行由管线计算，不手填。管线把它并入 `igg.json`。转录值不逐格人工复核，发现错误按 bug 修（先写复现用例）。
- `DifferenceAlignment`：IGHG1–4 与 IgG1 REM 按 EU 编号对齐，按 CH1/CH2/CH3 分组，只列不同处；点选联动到卡片和 3D 游标。
- `FunctionTable`：当前亚型列高亮，图例说明加减号含义，附来源。
- **文档**：新增 `docs/functions.md`（表的来源、转录规则、哪些行是计算得出的、示例）。
- **测试**：功能表计算行与管线结果一致；抽查已知值（半衰期 IgG1 = 21 天、IgG3 = 7–21 天；血清占比 60/32/4/4%）；差异位点已有测试（EU 131、409、435）保留。
- **验收**：与原型下半屏一致；所有来源链接可打开。

### M5 打磨与发布（规模：M）

- 状态补齐：数据或结构加载失败时的“重新加载”；空选中状态。
- 可访问性：键盘可达所有控件（示意图部件 Enter/Space 选中、方向键旋转 3D）、焦点可见、`aria-pressed` / `aria-live` 与原型一致；切换语言后排版不破（逐区检查中英文长度差）。
- 页脚注明数据来源与许可：PDB 1HZH（CC0）、UniProt（CC BY 4.0）、Mol*（按其要求引用 Sehnal 2021）。
- 来源核对：Shields 2001、Idusogie 2000 对照原文核对位点，结果写回 `docs/features.md` 的“核对状态”。
- 浏览器验证：桌面 Chrome、Firefox、Safari 最新版，宽 1024 / 1440 / 1920。
- 性能：2D 首屏不等待 Mol* 加载；记录 Mol* 代码块和 `igg1.cif` 的实际传输体积写入本文件。
- **验收**：§1 的四条全部满足；打 `v1.0.0` 标签。

## 5. 文档与测试追溯表

| 处理步骤 | 文档 | 测试 | 状态 |
|---|---|---|---|
| 1HZH 链、缺失残基、与 UniProt 差异、同种异型、糖链 | `structures.md` | `pipeline/tests/test_1hzh.py` | 已有 |
| EU 编号已知答案（如 `H:314` = N297） | `structures.md` | `test_1hzh.py::test_numbering_known_answers` | 已有 |
| IMGT 编号与保守位 | `features.md`·编号 | `test_features.py::test_imgt_conserved_positions`、`test_numbering_system_follows_domain` | 已有 |
| CDR 范围 | `features.md`·CDR | `test_features.py::test_each_cdr_is_one_run` | 已有 |
| 功能位点 | `features.md`·功能位点 | `test_features.py::test_functional_sites` | 已有；原文核对在 M5 |
| 二硫键连接（含 C220 / C131） | `features.md`·二硫键 | `test_features.py::test_bonds_are_cysteines_and_cover_the_structure`、`test_1hzh.py::test_heavy_light_disulfide`、`test_export.py::test_differences` | 已有 |
| 铰链长度 15/12/62/12 | `features.md`·亚型铰链 | `test_export.py::test_hinges` | 已有 |
| 重链间二硫键数 2/4/11/2 | `features.md`·亚型铰链 | 新增显式测试（M3） | 待补 |
| 结构域与铰链边界 | `features.md`（M3 新增段落） | 新增边界已知答案测试（M3） | 待补 |
| 亚型差异位点 | `features.md`·亚型铰链和差异位点 | `test_export.py::test_differences`；`web` `hints.test.ts`（M2–M3） | 部分 |
| IgG2 A/B 异构体 | `features.md`（M3 新增段落） | `diagram.test.ts`（M3） | 待补 |
| IgG4 换臂三态 | `features.md`·IgG4 换臂示意 | `diagram.test.ts`（M3） | 文档已有，测试待补 |
| 功能对比表 | `functions.md`（M4 新增） | 管线测试（M4） | 待补 |
| 页面数据与管线一致 | `features.md`·页面数据 | `test_export.py::test_committed_files_are_current`（M1 改路径） | 已有 |
| URL 状态编解码 | 本文件 §3.4 | `url.test.ts`（M2–M3） | 待补 |
| 中英文 key 一致 | 本文件 §3.2 | `i18n.test.ts`（M1） | 待补 |
| 正文对比度 WCAG AA | 本文件 §3.2 | `contrast.test.ts`（M1） | 待补 |

规则：改动任一处理步骤，必须在同一提交里同时改文档和测试；修 bug 先写复现用例。

## 6. CI / CD

一个工作流 `.github/workflows/ci.yml`，push 与 PR 触发：

| Job | 步骤 |
|---|---|
| `pipeline` | `uv sync --locked` → `ruff check` → `ruff format --check` → `pytest` |
| `web` | `npm ci` → `eslint` → `tsc --noEmit` → `vitest run` → `vite build` → `playwright test` |
| `deploy` | 仅 main；依赖前两个 job；上传 `web/dist` 并部署到 GitHub Pages |

测试不访问外网：管线读入库的 `data/`，e2e 用 `vite preview` 的本地服务。

## 7. 风险与对策

| 风险 | 对策 |
|---|---|
| CI 无头浏览器没有 WebGL，3D 相关 e2e 不稳定 | Chromium 用 SwiftShader 软件渲染；e2e 只断言 DOM 状态（读数、URL、提示），不比较画面像素；3D 画面靠 M2–M5 的人工对照 |
| Mol* 体积大，拖慢首屏 | 只按需导入用到的 Mol* 模块（原型已如此）；动态 import 拆成独立代码块，2D 先可用 |
| 原型的命令式渲染迁到 React 后行为细节走样（焦点保持、播放节奏、拉近时机） | 迁移前把 `act()`、`step()`、`play()` 的规则逐条写成 reducer / `walk` 测试，再实现 |
| 拉近动画与 React 重渲染打架 | Mol* 相机只由 `Viewer3D` 内部的 effect 驱动，状态里只存“目标结构域”，不存相机参数 |
| 科学内容有错 | 每条附来源；发现错误按“修 bug 先写复现用例”处理；M5 核对两篇未读原文的文献 |
| GitHub Pages 子路径导致资源 404 | Vite `base` 设为 `/play-with-abs/`；e2e 用同一 `base` 跑 `vite preview` |

## 8. 待确认事项

1. **代码许可证**：仓库公开，没有许可证时默认保留所有权利，别人不能合法复用代码。M0 首次推送前定下并加 `LICENSE`。入库数据的许可不受影响（PDB CC0、UniProt CC BY 4.0，按 M5 在页脚注明）。

已确认（2026-12-08）：

- 仓库：公开，名为 `play-with-abs`；网站地址 `https://<owner>.github.io/play-with-abs/`，Vite `base` 为 `/play-with-abs/`。
- 核心铰链放大图只给 IgG4 画，IgG2 不画；`scope.md` 已同步。
- 功能对比表不逐格人工复核，发现错误再修，与 `scope.md` 对科学说明的约定一致。

## 9. 不做的事

见 `scope.md`“不在 v1 范围”。此外本计划不做：路由、状态管理库、服务端、埋点、手机布局、视觉回归像素比对。
