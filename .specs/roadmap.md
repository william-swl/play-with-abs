# Roadmap：IgG 亚型交互网站

记录日期：范围 2026-12-07，技术方案与里程碑 2026-12-08。本文件是项目唯一的整体设计文档，包括目标、范围、技术栈和里程碑；范围或方案变化时直接改本文件。每个里程碑开工前，按 AGENTS.md 先在 `.specs/plans/<task-name>.md` 写执行计划，等用户确认后再动手；任务完成后把结论同步到本文件，并删除计划文件。

## 1. 目标

做一个在浏览器里学习**人 IgG 四个亚型（IgG1–4）天然样子和彼此区别**的交互网站。重点是看懂差异在哪里、带来什么后果，不追求原子级的空间位置关系。

受众分层兼顾：正文写得专业简洁，面向抗体研发同行；每条说明可展开“背景”段落，解释给入门读者看。

做法：把 `.specs/prototype/` 中已确认的静态原型做成正式网站，部署到 GitHub Pages。

v2 扩展三类桌面教学场景：快速查阅位点和术语，从结构理解抗体工程和受体结合，以及课堂演示和配图导出。继续使用同一纯静态站点、双语资源和离线数据管线。

### 完成定义

v1 完成须同时满足：

1. §2.2“页面与交互”中的每一项都已实现，并与原型逐屏对照过（中/英 × 浅/深 四种组合）。
2. §4 中列出的每个科学处理步骤，在 `docs/` 中有说明，在测试中有对应用例，见 [追溯表](#追溯表)。
3. CI 在 main 上全绿，GitHub Pages 已部署，线上地址打开即可用；分享链接能还原视图。
4. 正文对比度达 WCAG AA（由测试检查），宽度低于 1024px 只显示提示。

## 2. 范围

### 2.1 形式

- 纯静态网站，部署到 GitHub Pages，无后端。
- 用户可见文案中英双语，默认英文，可切换中文并持久化；缺失 key 由测试检出。
- 只支持桌面浏览器，最小宽度 1024px，布局按 1024–1920px 设计；低于 1024px 时全屏提示覆盖在仍然挂载的桌面应用之上（底层设为 `inert`），把窗口拉宽后 3D 场景与浏览进度原样恢复。**这是对 AGENTS.md“适配窄屏”底线的明确例外。**
- 视觉以 `.specs/prototype/` 中的原型为唯一依据。原型由 Claude 用静态 HTML 绘制，覆盖选中/空/加载/出错状态、浅色/深色、中英文；确认后提取配色、字体、间距为 design tokens。正文对比度达 WCAG AA。

### 2.2 页面与交互

只做**自由探索**，不做分步引导课程和自测题。一个页面，首屏以 3D 结构为中心。

1. **3D 结构（首屏中央，占最大面积）**：完整人 IgG1（1HZH）。可旋转、缩放、点选、重置视角，不显示 Mol* 自带面板。线条（α 碳走线，默认，看链走向最清楚）、卡通、表面三种显示可即时切换，视角和着色规则保持不变。
   - **链的走向**：选择重链或轻链后，从 N 端到 C 端沿 OKLab 蓝→橙渐变着色，其余链以灰色显示。游标支持拖动与匀速播放，侧重以连续晕染辨认前沿；速率为 0.5×、1×、2×、4× 并记住选择。镜头跟随默认开启，播放进入结构域时沿当前观察方向拉近，其他链半透明，到 C 端停止并回到全貌。系统开启减少动态效果时采用直接着色与切换。
   - **景深**：15%–100% 滑块同步裁切线条、卡通、表面和标签。选择结构域、单个残基或差异位点会自动聚焦并收紧裁剪；重置视角、关闭镜头跟随或播放到末端恢复全景深。
   - **游标**：线条用随连续进度滑动的实心点，卡通在飘带上高亮当前残基，表面高亮对应斑块并加无字透视点。保留 N/C 端和二硫键配对标签，不显示固定刻度。卡通和表面不加轮廓描边。
   - **读数与行进提示**：基础读数常驻视图左下角，可变区并列显示 IMGT · Kabat，恒定区显示 EU，另有结构域、残基序号及字母、FR 参考或可变区提示。CDR、二硫键、FcRn、效应位点、FR 参考和亚型差异的注释在读数之上展开。布局按语义分组：工具栏第一行选择看什么（链、显示、Ig 折叠），第二行放叠加层（结合伙伴、工程预设）；景深、缩放和重置视角固定在视图右上角。播放栏左列是播放、倍速和镜头跟随；右侧依次是结构域标尺（点击跳到域起点）、单行位点标记、带 N→C 渐变填充的滑块，以及序列条和位点图例。晕染前沿与游标同步。规则见 [功能和编号](../docs/features.md)，布局以 [界面整理原型](prototype/ui-tidy.html) 为准，游标与读数细节见 [3D 与播放原型](prototype/viewer-polish.html) 和 [游标与读数原型](prototype/cursor-hud.html)。
2. **亚型示意图（左栏）**：IgG1–4 四个小图并排成 2×2，画结构域、铰链、链间二硫键和 N297 糖链。
   - 铰链长度经压缩（保持长短顺序，不按比例，否则 IgG3 过长），二硫键按真实连接画，包括 IgG1 与其他亚型轻重链二硫键位置的差异。
   - IgG2 的 A/B 二硫键异构体可切换（A、A/B、B），不画放大图。IgG4 的 Fab 臂交换做成“交换前 / 半分子（链内二硫键）/ 交换后”三个状态，并附核心铰链放大图。
3. **说明卡片（右栏）**。
4. **首屏以下**：
   - 差异位点对齐：IGHG1–4 和 IgG1 同种异型（KDL/REM）按 EU 编号多行对齐，只列不同处。
   - 功能对比表：Fc 受体结合、补体 C1q、FcRn 与半衰期，附来源。
   - Cκ 与 Cλ 的序列在 CL 说明卡片中给出。

- **联动**：在任一处选中结构域、铰链、二硫键或差异位点，其余各处同步高亮。
- **说明**：选中对象时，侧栏显示说明卡片，包括正文、可展开的背景和来源链接。IgG3 说明卡片写明长铰链让两臂活动范围更大。
- **可分享链接**：亚型、链、游标位置、显示模式和选中对象写进 URL，打开链接即可还原同一视图。语言和深浅色偏好另外持久化。

### 2.3 数据

- **序列**：UniProt IGHG1–4（P01857、P01859、P01860、P01861）、IGKC（P01834）、IGLC2（P0DOY2），已入库于 `data/ref/`。
- **结构**：只有 1HZH，见 [`docs/structures.md`](../docs/structures.md)。界面隐藏抗体名与 1HZH 可变区个体序列，按 IMGT 对齐显示选定的人源框架参考字母。
- **编号**：可变区固定并列显示 IMGT 和 Kabat（ANARCII 离线生成），搜索支持 `Kabat 100A` 和 `H100A` 两种写法；恒定区使用 EU。另给从 N 端起的残基序号（含结构中缺失的残基）。
- **离线管线**：脚本和生成的数据文件都入库，网站运行时不依赖外网。

### 2.4 v2 范围

- M6：按编号、结构域、CDR、功能位点和二硫键快速定位，提供带来源的双语术语浮层。
- M7：以 S228P、LALA / LALA-PG、YTE / LS 和去核心岩藻糖基化串起位点、机制和功能变化。
- M8：对照 IMGT / EU / Kabat 与 CDR 边界，在单个结构域中呈现 Ig 折叠。
- M9：按需加载离线刚体叠合的 FcRn、FcγRIIIa 与 C1q 结合伙伴。
- M10：提供投影演示布局、高清 3D PNG 和独立亚型示意图 SVG。

### 2.5 项目范围以外

- 六聚体的 3D 展示
- 各亚型或 κ/λ 各自的 3D 结构、片段拼接、缺失片段建模
- 手机和宽度低于 1024px 的布局
- 粘贴自定义序列
- 引导课程、自测题

技术上也不引入：路由、状态管理库、服务端、埋点、视觉回归像素比对。

## 3. 技术栈

### 3.1 选型

| 需求 | 选择 | 理由 |
|---|---|---|
| 构建 / 框架 | Vite + React + TypeScript（strict） | 项目开始时已定 |
| 3D | `molstar`，直接用 `PluginContext`，不用它的 React UI | 原型已验证此用法，且 §2.2 要求不显示 Mol* 面板 |
| i18n | `i18next` + `react-i18next` + `i18next-browser-languagedetector`（只读写 localStorage，回退 `en`） | 默认英文，切换后持久化 |
| 文案 key 校验 | react-i18next 的 TypeScript 资源类型声明 + en/zh key 集合一致性测试 | 用错 key 由类型检查拦下，漏翻译由测试拦下 |
| 状态 | React `useReducer` + Context | 一页、一份状态，不需要状态库 |
| URL 状态 | 自写 `logic/url.ts`（`URLSearchParams`），约几十行 | 没有路由需求，引入路由库不划算；§4 要求往返测试 |
| 单元 / 组件测试 | Vitest + Testing Library + jsdom | 与 Vite 同源配置 |
| 端到端冒烟 | Playwright（Chromium） | 单元测试覆盖不到“页面真的能用” |
| Lint / 格式 | ESLint（typescript-eslint、react-hooks）+ Prettier；Python 保持 ruff | 社区默认组合 |
| 对比度检查 | `culori` 的 `wcagContrast`，解析 `.specs/prototype/tokens.css` | tokens 是 oklch，culori 直接支持 |
| 字体 | Fontsource 自托管 Host Grotesk、Atkinson Hyperlegible Mono | 运行时只加载站内字体 |
| 部署 | GitHub Actions：`upload-pages-artifact` → `deploy-pages` | 仓库已设置由 GitHub Actions 发布 Pages |
| 包管理 | npm + `package-lock.json`；Python 用 uv + `uv.lock` | 沿用现有 |

### 3.2 目录

```
.specs/
  roadmap.md               本文件：唯一的整体设计
  plans/                   进行中任务的执行计划，完成后删除
  prototype/               已确认的原型：视觉唯一依据，tokens.css 是 design tokens 的唯一来源
data/                      原始结构与参考序列
pipeline/                  离线管线（Python, uv），M1 起输出写入 web/
web/                       正式网站（Vite + React + TS）
  public/igg1.cif          管线导出：旋转后的 1HZH 坐标
  public/partners/         管线导出：三个独立的 Fc 伙伴叠合坐标，按需加载
  src/data/igg.json        管线导出：每残基编号、结构域、位点、二硫键；铰链；差异位点；Cκ/Cλ；功能表
  src/locales/{en,zh}.json 全部用户可见文案
  src/viewer/              Mol* 封装、走线、取景（TypeScript）
  src/logic/               纯函数：提示、播放节奏、示意图几何、URL 编解码
  src/components/          界面组件
  e2e/                     Playwright 冒烟测试
docs/                      科学文档（规则、来源、示例），英文在 docs/，中文在 docs/zh/，与测试一一对应
README.md / README.zh-CN.md 中英文项目说明，附 GitHub Pages 链接与开发命令
.github/workflows/ci.yml
```

**原型的处理**：`.specs/prototype/` 是可直接打开的快照（`index.html` 连同已构建的 `viewer.js`、`data.js`、`structure.js`）。Vite 从 TypeScript 构建正式网站，离线管线仅为正式网站生成数据，原型的 `viewer.js`、`data.js` 和 `structure.js` 均为冻结快照。之后若出现原型未覆盖的场景，先在 `.specs/prototype/` 新增静态页补原型，确认后再实现。文案以 `web/src/locales/` 为准，原型里的文案只作排版参考。

### 3.3 数据流

```
data/raw/1HZH.cif.gz ─┐
data/ref/*.fasta ─────┼─► pipeline (python -m abs_pipeline.export) ─► web/src/data/igg.json
data/ref/1HZH_imgt.json┤                                            └► web/public/igg1.cif
data/ref/fc_functions.json (新增)
```

- 两个导出文件入库；`test_committed_files_are_current` 保证 `web/` 中的入库文件与管线输出一致。
- `igg.json` 随首屏 bundle 加载（约 80 KB）；`igg1.cif`（约 700 KB，Pages 传输时 gzip）和 Mol* 代码块都在运行时异步加载，2D 部分不等 3D 就能用；3D 加载失败显示原型中的出错状态，其余部分照常可用。
- `web/src/data/types.ts` 手写数据类型；组件只通过这些类型读数据。

### 3.4 应用结构

- **组件**：`TopBar`（标题、语言、深浅色）、`SubclassRail`（四个 `SubclassDiagram`、IgG2 异构体切换、IgG4 换臂三态与核心铰链放大图）、`Stage`（`Viewer3D`、显示模式与缩放/重置、`Callout` 读数与行进提示）、`WalkBar`（播放、滑块、结构域标尺、`SiteLanes`、序列条、镜头跟随开关）、`InfoCard`、`DifferenceAlignment`、`FunctionTable`、`NarrowNotice`。
- **纯逻辑**（全部有单元测试）：`hints.ts`（某残基该弹出哪些提示，含 IgG2–4 差异）、`walk.ts`（匀速推进、晕染权重、到达 C 端、按结构域跳转）、`diagram.ts`（铰链压缩、二硫键连线、异构体与换臂状态）、`url.ts`、`viewer/trace.ts`、`viewer/focus.ts`、`viewer/color.ts`。
- **联动**：所有选中都派发同一个 `select` action，reducer 统一更新 `sel / sub / chain / pos`；组件只读状态、不互相调用。规则沿用原型 `app.js` 的 `act()`，迁移时逐条写成 reducer 测试。
- **URL**：基本状态为 `sub`、`chain`、`pos`、`rep`、`sel`、`iso`、`arms`，可选参数为 `eng`、`num`、`fold`、`partner`。`pos` 存从 N 端起的残基序号，数据更新后旧链接仍指向同一残基。非法值逐项回退默认值。差异位点以 `sel=eu409` 等形式编码，只接受管线导出的 EU 列。语言、深浅色、镜头跟随和播放速率存 localStorage，读写均用 try/catch。
- **样式**：`web` 直接 `@import` `.specs/prototype/tokens.css`（Vite `server.fs.allow` 放行上级目录），不复制 tokens；组件样式从 `.specs/prototype/app.css` 拆分迁入，只用 tokens 取值。

## 4. 文档与测试

- 以下每个科学处理步骤都写入 `docs/`，包括规则、来源和示例，并有对应的自动化测试：EU 和 IMGT 编号映射、CDR 与功能位点、结构域和铰链边界、亚型差异位点、链间二硫键连接、功能对比表。
- 科学说明由 Claude 起草，每条附 IMGT / UniProt / PubMed 等来源；不逐条人工审核，发现错误后再修。
- 已知答案测试，例如：
  - 铰链长度 IgG1/2/3/4 = 15/12/62/12 个残基；
  - 重链间二硫键数 = 2/4/11/2；
  - 与轻链成键的重链半胱氨酸：IgG1 为 C220，IgG2/3/4 为 C131；
  - 1HZH `H:314` = EU N297。
- URL 状态的编码和解码有往返测试。
- 改动任一处理步骤，必须在同一提交里同时改文档和测试；修 bug 先写复现用例。

### 追溯表

| 处理步骤 | 文档 | 测试 | 状态 |
|---|---|---|---|
| 1HZH 链、缺失残基、与 UniProt 差异、同种异型、糖链 | `structures.md` | `pipeline/tests/test_1hzh.py` | 已有 |
| EU 编号已知答案（如 `H:314` = N297） | `structures.md` | `test_1hzh.py::test_numbering_known_answers` | 已有 |
| IMGT 编号与保守位 | `features.md`·编号 | `test_features.py::test_imgt_conserved_positions`、`test_numbering_system_follows_domain` | 已有 |
| CDR 范围 | `features.md`·CDR | `test_features.py::test_each_cdr_is_one_run` | 已有 |
| 功能位点 | `features.md`·功能位点 | `test_features.py::test_functional_sites` | 已有；原文核对在 M5 |
| 二硫键连接（含 C220 / C131） | `features.md`·二硫键 | `test_features.py::test_bonds_are_cysteines_and_cover_the_structure`、`test_1hzh.py::test_heavy_light_disulfide`、`test_export.py::test_differences` | 已有 |
| 铰链长度 15/12/62/12 | `features.md`·亚型铰链 | `test_export.py::test_hinges` | 已有 |
| 重链间二硫键数 2/4/11/2 | `features.md`·亚型铰链 | `test_export.py::test_inter_heavy_disulfide_counts`、`diagram.test.ts` | 已有 |
| 结构域与铰链边界 | `features.md`·结构域与铰链边界 | `test_export.py::test_exported_domain_boundaries` | 已有 |
| 亚型差异位点 | `features.md`·亚型铰链和差异位点 | `test_export.py::test_differences`、`test_difference_groups_use_eu_domain_boundaries`、`hints.test.ts`、`comparison.spec.ts` | 已有 |
| IgG2 A/B 异构体 | `features.md`·IgG2 二硫键异构体 | `diagram.test.ts` | 已有 |
| IgG4 换臂三态 | `features.md`·IgG4 换臂示意 | `diagram.test.ts`、`subclasses.spec.ts` | 已有 |
| 功能对比表 | `functions.md` | `test_functions.py`、`comparison.spec.ts` | 已有 |
| 页面数据与管线一致 | `features.md`·页面数据 | `test_export.py::test_committed_files_are_current` | 已有 |
| 人源 VH/Vκ 框架参考 | `features.md`·可变区 Framework 保守位与边界 pattern | `test_features.py::test_framework_examples`、`test_export.py::test_export_hides_model_letters_in_variable_domains`、`hints.test.ts`、`walk.spec.ts` | 已有 |
| 行进提示与匀速播放 | `features.md`·行进提示 | `hints.test.ts`、`walk.test.ts`、`state.test.ts`、`walk.spec.ts` | 已有 |
| OKLab 晕染、景深裁剪与选点 | `features.md`·3D 晕染与景深 | `color.test.ts`、`focus.test.ts`、`trace.test.ts`、`walk.spec.ts` | 已有 |
| URL 状态编解码 | 本文件 §3.4 | `url.test.ts` | 已有 |
| 中英文 key 一致 | 本文件 §3.1 | `i18n.test.ts` | 已有 |
| 正文对比度 WCAG AA | 本文件 §3.1 | `contrast.test.ts` | 已有 |
| 位点检索、分组与跳转 | `features.md`·快速跳转 | `search.test.ts`、`state.test.ts`、`url.test.ts`、`search-glossary.spec.ts` | 已有 |
| 双语术语定义、来源与浮层交互 | `features.md`·术语浮层 | `glossary.test.ts`、`i18n.test.ts`、`contrast.test.ts`、`search-glossary.spec.ts` | 已有 |
| 工程预设位点、方向和适用亚型 | `engineering.md` | `test_engineering.py`、`state.test.ts`、`url.test.ts`、`diagram.test.ts`、`engineering.spec.ts` | 已有 |
| Kabat 编号、CDR 边界与 Ig 折叠拓扑 | `features.md`·编号对照与 Ig 折叠 | `test_numbering_fold.py`、`numbering.test.ts`、`search.test.ts`、`color.test.ts`、`url.test.ts`、`numbering-fold.spec.ts` | 已有 |
| 参考复合物选型、RMSD、界面接触及按需加载 | `complexes.md` | `test_complexes.py`、`state.test.ts`、`url.test.ts`、`partners.spec.ts` | 已有 |
| 演示布局、PNG 合成与独立 SVG 序列化 | `features.md`·演示与导出 | `export.test.ts`、`export.spec.ts` | 已有 |
| 受体 Asn162 糖链的导出与显示 | `complexes.md`·3SGJ 的受体糖链 | `test_complexes.py::test_receptor_glycan_is_exported_for_display_only`、`partners.spec.ts` | 已有 |
| 工程位点与伙伴位点在 H/K 双链上的对应 | `engineering.md`、`complexes.md` | `state.test.ts`、`engineering.spec.ts`、`partners.spec.ts` | 已有 |
| LALA 的 C1q 方向 | `engineering.md` | `test_engineering.py` | 已有 |
| IgG2-B 对称画法 | `features.md`·IgG2 二硫键异构体 | `diagram.test.ts` | 已有 |
| 游标默认值、步进、可点序列条与焦点保持 | `features.md`·行进提示与匀速播放 | `state.test.ts`、`url.test.ts`、`walk.spec.ts` | 已有 |
| 预设与伙伴的检索 | `features.md`·快速跳转 | `search.test.ts` | 已有 |
| 窄屏覆盖与状态保留 | 本文件 §2.1 | `smoke.spec.ts` | 已有 |

表中文档均在 `docs/`（英文）与 `docs/zh/`（中文）双语同步维护。

## 5. CI / CD

GitHub Actions 在 push 和 PR 上运行 lint、类型检查、测试和构建，任一失败即阻止合并；main 构建通过后部署 GitHub Pages。lockfile 入库。一个工作流 `.github/workflows/ci.yml`：

| Job | 步骤 |
|---|---|
| `pipeline` | `uv sync --locked` → `ruff check` → `ruff format --check` → `pytest` |
| `web` | `npm ci` → `lint` → `format:check` → `typecheck` → `test` → `build` → 安装 Chromium 及系统依赖 → `e2e`。main 上 push 时上传 `web/dist` |
| `deploy` | main 上 push 时运行，依赖 `pipeline` 和 `web`，发布 `web` job 上传的产物至 GitHub Pages |

测试不访问外网：管线读入库的 `data/`，e2e 用 `vite preview` 的本地服务。

## 6. 里程碑检查单

按顺序推进，前一个通过验收才开始下一个。每个里程碑结束时 CI 全绿。

### M0 仓库与基线（规模：S）

- [x] 离线管线：gemmi 读 1HZH；EU / IMGT 编号、结构域、CDR、功能位点、二硫键、亚型铰链与差异位点；23 个测试通过。
- [x] 原型：单页覆盖 §2.2 全部交互和加载/空/出错/窄屏状态，中英文 key 各 78 个且完全对齐，tokens 在 `tokens.css`。
- [x] 3D 模块（Mol* 封装、α 碳走线、拉近取景）及 5 个测试。
- [x] 科学文档 `docs/structures.md`、`docs/features.md`。
- [x] `git init`（分支 `main`），`.gitignore` 加 `.DS_Store`，首次提交现有内容。
- [x] 3D 模块从 `design/viewer/` 迁到 `web/`（`package.json` 在 `web/`，源码在 `web/src/viewer/`）；重新构建的 `viewer.js` 与迁移前逐字节一致。
- [x] 工作流改名为 `.github/workflows/ci.yml`，job 名为 `pipeline`、`web`。
- [x] 按 AGENTS.md 迁入 `.specs/`：原型从 `design/` 移到 `.specs/prototype/`，`docs/scope.md` 与 `docs/plan.md` 合并为本文件；原型资源全部可加载，重新构建的 `viewer.js` 逐字节一致。
- [x] 加 `LICENSE`（MIT）。
- [x] 建公开 GitHub 仓库 `play-with-abs` 并推送；main 分支保护：`pipeline`、`web` 不过不能合并，分支须与 main 同步，管理员也不例外，禁止强推和删除；Pages 来源设为 GitHub Actions。此后改动一律走分支 + PR。
- [x] CI 用到的 action 升级到运行在 Node 24 上的版本（`checkout@v7`、`setup-node@v7`、`setup-uv@v10.4.2`；`setup-uv` 不再发布大版本标签，钉到具体版本），去掉 Node 20 弃用警告。
- [x] **验收**：远端 CI 跑通 `pipeline`、`web` 两个 job。

### M1 最小端到端（规模：M）

目标：一个能部署、能看到 1HZH、能切换语言和深浅色的页面，把整条链路先跑通。

- [x] `web/` 脚手架：在现有 `web/package.json` 上加 Vite + React + TS strict、ESLint、Prettier、Vitest、Playwright；Vite `base` 为 `/play-with-abs/`；`.gitignore` 加 `web/dist` 和 Playwright 输出目录。
- [x] 管线导出改写为 `web/src/data/igg.json` + `web/public/igg1.cif`；更新 `test_export.py`。
- [x] i18n 骨架：`en.json` / `zh.json`（先迁入顶栏和状态文案），语言持久化。
- [x] 深浅色：首次跟随系统，切换后持久化；引入 `tokens.css`。
- [x] `Viewer3D` 最小版：复用现有 `createViewer`，加载 `igg1.cif`，默认线条显示，可旋转、缩放、重置；加载中与出错状态。
- [x] 窄屏提示（< 1024px）。
- [x] CI：`web` job 补上 lint、格式检查、类型检查、e2e；新增 main 上的 `deploy`（依赖 `pipeline`、`web`）。
- [x] **测试**：i18n key 一致；对比度；e2e 检查控制台、语言与主题持久化、1000px 窄屏、结构请求失败重试和无 WebGL 时的出错状态。
- [x] **验收（2026-12-08）**：[GitHub Pages](https://william-swl.github.io/play-with-abs/) 的 1HZH 结构可旋转、缩放、重置。中英与深浅色四种组合的顶栏和配色已与原型对照，1000px 窗口显示中英文提示。

### M2 3D 结构与链的走向（规模：L）

- [x] `web/src/viewer/` 改为 TS（`trace`、`focus` 连同测试），由 Vite 构建；删掉向 `.specs/prototype/viewer.js` 写打包结果的 `build:prototype` 脚本，原型的 `viewer.js` 从此是冻结快照。
- [x] 三种显示（线条默认 / 卡通 / 表面）即时切换，视角与着色不变；不显示 Mol* 面板，不显示可变区侧链。
- [x] 链的走向：选重链/轻链，N→C 蓝到橙 OKLab 渐变、浅色阴影和细轮廓；滑块、播放/暂停，四档持久化倍速，连续晕染；重链 K 的缺失残基画虚线。
- [x] 镜头跟随：进入结构域自动拉近（保留视角方向），其他链半透明且不响应点选，到 C 端拉回全貌；拖滑块或点选时镜头跟随游标；关闭开关立即拉回且不打断播放；“重置视角”退出拉近；`prefers-reduced-motion` 时无过渡动画。
- [x] 标注 N/C 端与编号为 50 倍数的残基；读数（编号、结构域、恒定区字母或人源框架参考字母、从 N 端起的序号）、结构域标尺、序列条、位点轨道。
- [x] 行进提示：CDR、二硫键（含配对半胱氨酸及“1HZH 未记录 C229”）、FcRn、Fcγ 受体、C1q、N297 和 VH/Vκ 框架示例，附来源链接。
- [x] 点选 3D 残基或亚型差异可局部聚焦并收紧景深。点在 K/M 上时保留实际 3D 焦点，并将序列游标映射到 H/L。
- [x] URL 编解码（`url.ts`）在本阶段落地，先覆盖 `chain`、`pos`、`rep`。
- [x] **测试**：`hints`、`walk`、`trace`、`focus`、`url` 单元测试（含往返与非法值回退）；e2e：带 `?chain=L&pos=…&rep=cartoon` 打开后读数与显示模式正确。
- [x] **验收**：Chromium 中对照首屏中部与走线条，检查中英 × 浅深四种组合、三种显示、播放与镜头跟随，并验证链接按残基序号恢复。
- [x] **游标与常驻读数**：按三种显示使用连续实心点、飘带高亮或表面斑块和透视点。基础读数移入视图左下角，注释向上展开。Chromium 已核对中英 × 深浅 × 三种显示、1024px 聚焦和反向视图、景深裁剪、加载失败读数，以及主题切换后的 WebGL 颜色更新。

### M3 亚型示意图、说明卡片与联动（规模：L）

- [x] `SubclassRail`：IgG1–4 四图 2×2，结构域、压缩铰链（保持长短顺序）、按真实连接画的链间二硫键（含 IgG1 C220 与其他亚型 C131 的差异）、N297 糖链；铰链长度和 H–H 键数显示在图下。
- [x] IgG2 A / A/B / B 三态，不画放大图；IgG4 交换前 / 半分子 / 交换后三态，附核心铰链（C226、S228、C229）放大图。
- [x] `InfoCard`：正文、可展开“背景”、来源链接；全部卡片文案迁入 locale；铰链卡显示该亚型铰链序列，CL 卡显示 Cκ 与 Cλ 序列；空状态提示。
- [x] 联动：在示意图、结构域标尺或 3D 任一处选中，其余各处同步高亮；选 IgG2–4 时提示中给出与 IgG1 不同的位置；界面注明结构是 IgG1。差异位点对齐区联动在 M4。
- [x] URL 补齐 `sub`、`sel`、`iso`、`arms`。
- [x] **文档**：`docs/features.md` 补“结构域与铰链边界”“IgG2 二硫键异构体”两段（规则、来源、示例）。
- [x] **测试**：`diagram` 单元测试（四个亚型的铰链压缩长度顺序、各状态下的键数与端点）；reducer 联动测试（每种选中来源 → 期望状态）；管线新增结构域边界已知答案、重链间二硫键数 2/4/11/2 的显式测试；e2e：点 IgG4 → 选“半分子” → 分享链接在新页面还原。
- [x] **验收**：Chromium 中对照左右栏和原型的中英 × 浅深四种组合，验证示意图和标尺联动、WebGL 点选、说明卡和分享链接。

### M4 首屏以下（规模：M）

- [x] 新增 `data/ref/fc_functions.json`：从 Vidarsson 2014 Table 1 转录功能对比表（Fcγ 受体、C1q、FcRn、半衰期、血清占比），每行带来源；铰链长度和 H–H 键数两行由管线计算，不手填。管线把它并入 `igg.json`。转录值不逐格人工复核，发现错误按 bug 修（先写复现用例）。
- [x] `DifferenceAlignment`：IGHG1–4 与 IgG1 REM 按 EU 编号对齐，按 CH1/CH2/CH3 分组，只列不同处；点选联动到卡片和 3D 游标。
- [x] `FunctionTable`：当前亚型列高亮，图例说明加减号含义，附来源。
- [x] **文档**：新增 `docs/functions.md`（表的来源、转录规则、哪些行是计算得出的、示例）。
- [x] **测试**：功能表计算行与管线结果一致；抽查已知值（半衰期 IgG1 = 21 天、IgG3 = 7–21 天；血清占比 60/32/4/4%）；差异位点已有测试（EU 131、409、435）保留。
- [x] **验收（2026-12-09）**：Chromium 中对照原型下半屏的中英 × 浅深四种组合，验证 EU 409 的实际 3D 游标、1024px 版面及下半屏新增的五个来源链接。

### M5 打磨与发布（规模：M）

- [x] 状态复查：e2e 验证结构加载失败后“重新加载”确实恢复 3D，首屏为空选中说明卡。
- [x] 可访问性：`e2e/a11y.spec.ts` 用 axe-core 扫描中英 × 浅深四种组合（WCAG 2.1 A/AA 零违规），逐个 Tab 走完全部控件并检查焦点指示，验证示意图 Enter/Space 选中和 3D 方向键旋转。修正差异位点按钮的可访问名称。中英文在 1024 / 1440 / 1920 下无裁切、无横向滚动。
- [x] 页脚注明数据来源与许可：PDB 1HZH 及三个结合伙伴（CC0）、UniProt（CC BY 4.0）、Mol*（Sehnal 2021），代码 MIT、仓库链接和版本号；原型见 [页脚原型](prototype/footer.html)。
- [x] 来源核对（2026-12-12）：两篇全文均需订阅、未能读到。Idusogie 2000 摘要明确给出 D270、K322、P329、P331，与站内 C1q 位点一致；Shields 2001 摘要未列残基，FcRn 与 Fcγ 受体位点仍依据二次引用，已如实写入 `docs/features.md`。
- [x] 浏览器验证：Playwright 的 Chromium、Firefox、WebKit 引擎在 1024 / 1440 / 1920 下跑完整 e2e 与排版扫描。WebKit 仅 Tab 顺序用例不适用，因为 Safari 默认 Tab 只聚焦表单控件。
- [x] 性能：e2e 扣住 Mol* 代码块时，示意图、标尺、差异位点和分享链接照常可用。GitHub Pages 实测传输体积：Mol* 代码块 0.85 MB（gzip，原始 3.06 MB），主入口 0.12 MB（gzip），`igg1.cif` 0.69 MB（Pages 对 .cif 不压缩，gzip 后可为 0.20 MB），伙伴坐标按需加载 0.15–0.30 MB。
- [ ] **验收**：§1 完成定义的四条全部满足；打 `v1.0.0` 标签。

### v2 教学与科普增强

M6–M10 按序推进，每个里程碑单独开分支和 PR。先确认对应双语、浅深原型，再实现并补齐文档、确定性测试和浏览器验收。M5 发版在 M6–M10 之后收尾。

#### M6 位点快速搜索与双语术语浮层

- [x] 确认[搜索与术语原型](prototype/search-glossary.html)。
- [x] 基于现有结构数据建立检索，支持快捷键和方向键，并复用选点、聚焦与分享联动。
- [x] 在说明卡与功能表接入带来源的双语术语浮层，完成中英 × 浅深核对和本地测试。
- [x] 验收：PR #10 合并，main 的 pipeline、web 与 Pages 部署通过，线上复验搜索与术语浮层。

#### M7 经典抗体工程改造预设

- [x] 确认[工程预设原型](prototype/engineering.html)。
- [x] 校验四组预设的 EU 位点、适用亚型、功能方向与临床案例来源。
- [x] 联动 3D、亚型示意图、功能对比、说明卡和分享链接，完成双语文档、中英 × 浅深核对及本地测试。
- [x] 验收：PR #11 合并，main 的 pipeline、web 和 Pages 部署通过。线上复验 S228P 锁定态、3D 与分享链接，以及 LALA-PG 多位点和功能表叠加。

#### M8 编号体系对照与 Ig 折叠

- [x] 确认[编号与折叠原型](prototype/numbering-igfold.html)。
- [x] 为 1HZH 四条链离线生成 Kabat 编号；校验六个结构域的 β 折叠片段、链内二硫键和核心 Trp。
- [x] 接入 Kabat 检索、双编号读数、CDR 边界对照与可分享的 3D 折叠模式；更新双语文档，通过本地管线、前端单元和浏览器测试。
- [x] 验收：PR #12 合并，main 的 pipeline、web 和 Pages 部署通过；线上复验 Kabat 搜索、分享链接、卡通模式和 VH/CH2 二硫键。

#### M9 受体结合界面示意

- [x] 准备[结合伙伴原型](prototype/complexes.html)，以公开结构预览三个伙伴的刚体叠合、工程位点和加载状态。
- [x] 确认伙伴叠加原型；离线叠合 4N0U、3SGJ、6FCZ，在 1HZH Fc 坐标系中导出伙伴坐标、Fc Cα RMSD 和来源接触位点。
- [x] 接入按需加载、缓存、失败重试和分享链接；说明卡标注来源、模型局限和参考位点，并兼容 IgG1 工程预设。
- [x] 验收：PR #13 与标签调整 PR #14 已合并。main 的管线、前端和 Pages 部署通过，线上复验三种伙伴、按需请求、预设、分享链接及 C1q/LALA 标签布局。

#### M10 演示模式与配图导出

- [x] 准备[演示与导出原型](prototype/present-export.html)，涵盖演示控制、PNG 图注和独立 SVG 预览。
- [x] 确认演示与导出原型；原生全屏和 CSS 降级复用当前 3D 查看器，进出时保留镜头与游标。
- [x] 实现 2× PNG 与独立 SVG 导出。PNG 合成 Mol* 离屏图像、走线和可见标注，图注可选。SVG 内联颜色与字体，保留亚型构型和 IgG4 铰链放大图。
- [x] 完成下载测试和桌面 Chrome、Firefox、Safari 验收。

## 7. 风险与对策

| 风险 | 对策 |
|---|---|
| CI 无头浏览器没有 WebGL，3D 相关 e2e 不稳定 | Chromium 用 SwiftShader 软件渲染；交互断言使用 DOM 状态，PNG 导出核对尺寸和有效画面，另用桌面浏览器核对视图 |
| Mol* 体积大，拖慢首屏 | 只按需导入用到的 Mol* 模块（原型已如此）；动态 import 拆成独立代码块，2D 先可用 |
| 原型的命令式渲染迁到 React 后行为细节走样（焦点保持、播放节奏、拉近时机） | 迁移前把 `act()`、`step()`、`play()` 的规则逐条写成 reducer / `walk` 测试，再实现 |
| 拉近动画与 React 重渲染打架 | Mol* 相机只由 `Viewer3D` 内部的 effect 驱动，状态里只存“目标结构域”，不存相机参数 |
| 科学内容有错 | 每条附来源；发现错误按“修 bug 先写复现用例”处理；Shields 2001 全文需订阅，FcRn / Fcγ 受体位点待取得全文后逐表核对 |
| GitHub Pages 子路径导致资源 404 | Vite `base` 设为 `/play-with-abs/`；e2e 用同一 `base` 跑 `vite preview` |
| `.specs/` 是隐藏目录 | Finder 默认不显示；Hallmark 的 `sloplint` 从仓库根目录扫描时跳过点开头的目录，检查原型时直接给出 `.specs/prototype/`；Vite 默认的 `server.fs.deny` 不拦截隐藏目录，`web` 引用 `tokens.css` 不受影响 |

## 8. 待确认与已确认

待推进：`m5-polish-release`（M5 + 界面整理）提 PR，CI 全绿后合并、线上复验，打 `v1.0.0` 并发布 GitHub Release。

已完成（2026-12-13）：科学修正与交互修正，原型见 [修正原型](prototype/review-fixes.html)。

- 科学：工程位点在 H/K 双链同步高亮，伙伴参考位点保留管线记录的链；FcγRIIIa 叠加受体 Asn162 糖链（接触列表仍只算蛋白原子）；IgG2-B 画成左右对称；LALA 补标 C1q；N297 糖链、C1q 六聚体前提、FcRn 2:1 与 H310/H435、1HZH 超长 CDR-H3 的表述改准。
- 交互：说明卡在开启预设时始终两张卡、只换顺序；重置视角、切换表面、拖出结构域、切链和空闲时切换镜头跟随都不再静默重置；点 K/M 后拖滑块不再瞬移；卡通模式可点糖链；游标默认在 N 端，播放条增加残基步进与可点序列条；差异位点点击也滚回顶部；快速跳转可搜到工程预设与结合伙伴；预设栏默认展开；窄屏改为覆盖提示并保留应用状态。

已完成（2026-12-12）：界面整理在 `m5-polish-release` 上完成。结构域跳到域起点，晕染前沿与游标同步，可变区固定并列 IMGT · Kabat（删除 `num` 分享参数），搜索支持带链前缀的 Kabat，去掉 50 倍数刻度、卡通/表面轮廓描边和独立 N→C 图例，位点合为一行，控件按语义重新分组。

已确认（2026-12-12）：M5 页脚原型；页脚含代码 MIT 与仓库链接；版本号 `v1.0.0`，同时创建 GitHub Release。

已确认（2026-12-10）：M6 原型，先推进 M6–M10，再处理 M5 发版。

已确认（2026-12-08）：

- 仓库：公开，[`william-swl/play-with-abs`](https://github.com/william-swl/play-with-abs)；网站地址 `https://william-swl.github.io/play-with-abs/`，Vite `base` 为 `/play-with-abs/`。
- 代码许可证：MIT。入库数据各自的许可不变（PDB CC0、UniProt CC BY 4.0），按 M5 在页脚注明。
- 核心铰链放大图只给 IgG4 画，IgG2 不画（§2.2）。
- 功能对比表不逐格人工复核，发现错误再修（§4、M4）。
- M1 复用现有 `createViewer` 并默认显示线条，React 卸载时释放观察器、监听器和 Mol* 实例。`web` 直接引用原型的 `tokens.css` 和 `base.css`，窄屏提示同时显示中英文。Pages 由 `web` 负责上传，`deploy` 负责发布，分支保护的必需检查为 `pipeline` 和 `web`。
- 文档与仓库主页（2026-12-09）：新增中英文 `README.md` / `README.zh-CN.md`，`docs/` 改为英文主路径并在 `docs/zh/` 保留中文同步版，GitHub About 已配置 GitHub Pages 链接、简介与主题标签。
