[English](../features.md) | **中文**

# 编号与提示位点

记录日期：2026-12-07。范围见 [`.specs/roadmap.md`](../../.specs/roadmap.md)。实现：`pipeline/src/abs_pipeline/{imgt,features,subclasses}.py`。

## 编号

| 区域 | 体系 | 规则 |
|---|---|---|
| VH、VL | IMGT | 用 [ANARCII](https://github.com/oxpig/ANARCII) 对 1HZH 全长链序列编号，插入位带字母（如 111A）。结果入库为 `data/ref/1HZH_imgt.json` |
| 恒定区 | EU | 由保守锚点定位后顺序推算（`chains.py`） |

重新生成 IMGT 编号：`cd pipeline && uv run --group numbering python -m abs_pipeline.imgt`。
测试核对保守位：IMGT 23 为 Cys、41 为 Trp、104 为 Cys、118 为 Trp（VH）或 Phe（VL）。

## CDR

按 [IMGT 定义](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html)：CDR1 = 27–38，CDR2 = 56–65，CDR3 = 105–117。

## 功能位点（人 IgG1，EU，重链）

| 类别 | 位点 | 来源 |
|---|---|---|
| FcRn 结合 | 253、254、310、435、436 | [Shields 2001](https://doi.org/10.1074/jbc.M009483200)；253/310/435 另见 [PMC9568614](https://pmc.ncbi.nlm.nih.gov/articles/PMC9568614) |
| Fcγ 受体结合 | 234–237、265、327、329 | [Shields 2001](https://doi.org/10.1074/jbc.M009483200) |
| C1q 结合 | 270、322、329、331 | [Idusogie 2000](https://doi.org/10.4049/jimmunol.164.8.4178) |
| N297 糖基化 | 297 | [Vidarsson 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/) |

这是**代表性位点，不是完整的接触面**。核对状态：Shields 2001 和 Idusogie 2000 的原文页面在整理时无法打开，位点依据检索摘要和二次引用核对，未逐一对照原文。位点按 IgG1 标注；其他亚型的结合强弱见页面的功能表。

## 二硫键

| 链 | 配对 |
|---|---|
| 重链 | IMGT 23–104；EU 144–200、261–321、367–425（链内）；220 → 轻链 214；226、229 → 另一条重链同号 |
| κ 轻链 | IMGT 23–104；EU 134–194（链内）；214 → 重链 220 |

测试要求：文件里记录的每条二硫键都在上表中；上表比文件多出的只有 C229 一条。

## 行进提示

游标在 CDR 内时显示 IMGT 范围；位于二硫键的任一半胱氨酸时标注两端，并说明链内或链间连接。EU C229 的配对按参考 IgG1 显示，并注明 1HZH 未记录这条键。功能位点按上方表格标注，位于多个类别（如 EU 329）时各显示一条提示。轨道把 Fcγ、C1q 和糖基化归为“效应”。提示链接沿用上文对应来源。

3D 视图左下角始终显示当前残基的 IMGT 或 EU 编号、结构域、氨基酸字母或 FR 参考标记（其余可变区显示隐藏提示），以及 N 端起算序号和全链总数。加载中或结构加载失败时，读数仍随滑块更新。位点注释在固定读数栏上方叠放，内容超出可用高度时可滚动。序列条、镜头跟随和播放速率集中在播放栏底部。布局和回退状态见 `web/e2e/walk.spec.ts`。

基准速度为每秒 20 个已建模残基。进度每帧增加 `经过秒数 × 20 × 速率`，速率为 0.5×、1×、2× 或 4×。读数取进度的整数部分。功能位点、CDR 和镜头切换都不暂停进度。到 C 端停止并恢复全貌。示例：重链序号 307 为 EU N297，显示糖基化提示；轻链序号 135 为 EU C134，显示与 EU C194 的域内键。测试见 `web/src/logic/{hints,walk}.test.ts` 与 `web/src/state.test.ts`。

## 可变区 Framework 保守位与边界 pattern

按 [IMGT V-DOMAIN 编号](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html) 定位结构锚点。C23 和 C104 形成域内二硫键，W41 参与疏水核心，89 保守的是疏水性质，序列条将 L 标为示例。118 是 J 区锚点，VH 通常为 W，Vκ 通常为 F，属于 118–121 的 J motif。

下表使用人源 VH 和 Vκ 的框架示例。位点号沿用结构的 IMGT 对齐，示例来自 [人源 IGHV 对齐](https://www.imgt.org/IMGTrepertoire/Proteins/protein/human/IGH/IGHV/Hu_IGHVallgenes.html)、[人源 IGHV/IGKV/IGLV 胚系图谱](https://pubmed.ncbi.nlm.nih.gov/10575277/)、[IMGT 编号的 VH/Vκ 框架示例](https://www.imgt.org/IMGTrepertoire/GenesClinical/humanized/bevacizumab/bevacizumab_ProteinDisplay.html) 与 [IGKJ 对齐](https://www.imgt.org/IMGTrepertoire/Proteins/protein/human/IGK/IGKJ/Hu_IGKJallgenes.html)。

| IMGT | VH 示例 | Vκ 示例 |
| --- | --- | --- |
| FR1 起始 | 1–4 QVQL / EVQL | 1–8 DIQMTQSP / EIVLTQSP |
| 23 | C23 | C23 |
| 41–44 | WVRQ | WYQQ |
| FR2 末段 | 50–54 LEWIG / LEWMG | 52–55 LLIY / LVIY |
| 75–80 | — | RFSGSG |
| 89 | 疏水位，例 L | 疏水位，例 L |
| 102–104 | YYC | YYC |
| 118–122 | WGxGT | FGxGT |
| FR4 末段 | 125–128 TVSS | 123–127 KLEIK / KVEIK |

字母只在教学清单列出的参考位点显示。变体字母保留圆点，例如 IMGT 120 的 `x`；CDR、插入位与其余可变区不填字母。导出字段 `fr` 记录参考字母，`motif` 记录提示键，`aa` 在可变区省略。测试见 `pipeline/tests/test_features.py::test_framework_examples`、`pipeline/tests/test_export.py::test_export_hides_model_letters_in_variable_domains` 与 `web/src/logic/hints.test.ts`。

## 3D 晕染与景深

按已建模残基的索引从 N 到 C 在 OKLab 中插值得到渐变色。游标前最多 12 个残基从渐变色过渡到未走过的灰色，混合权重为 `t²(3−2t)`，其中 `t = clamp(1 − (索引 − 进度) / 12, 0, 1)`。单步拖动保留过渡带。开启系统减少动态效果时，权重在当前残基之后直接归零。线条、卡通和表面共用此规则，测试见 `walk.test.ts`、`color.test.ts`、`trace.test.ts`。

景深控制以相机目标为中心，前后对称裁切。最小半厚度为 4 Å 或焦点球半径的四分之一（取较大者，且不超过全景半厚度）。在 15% 到 100% 间按归一化深度值的平方插值到全景半厚度。结构域聚焦默认 60%，残基和差异位点默认 45%，退出聚焦恢复 100%。线条与标签使用 Mol* 同一组裁剪平面，超出切片的点不可选。测试见 `focus.test.ts`、`trace.test.ts`、`state.test.ts` 与 `e2e/walk.spec.ts`。

- **线条**：取连续进度的小数部分作为相邻 α 碳坐标的线性插值权重，先在 3D 空间插值，再投影到画布。端点、选中残基聚焦和系统减少动态效果时落在对应整数残基。圆点半径是同一深度和缩放下活跃链线宽的 0.8 倍，外沿有 1.25 px 背景色细边。插值点在切片外时不绘制。
- **卡通**：在 Mol* 飘带上为当前整数残基着色，高亮随几何一起受光、遮挡和裁剪。
- **表面**：在 Mol* 分子表面上为归属当前残基的斑块着色，并在其 α 碳投影画无文字的 8 px 提示点。提示点可透过几何继续指示背面的位点，并与景深切片同步隐藏。

三种游标共享深浅主题的 `--color-3d-cursor`，二硫键配对、链的 N/C 端与 50 倍数刻度继续显示。卡通和表面在残基或主题变化时更新颜色并同步到 WebGL。测试见 `trace.test.ts`（插值、实心点与裁剪）、`contrast.test.ts`（主题颜色）和 `e2e/walk.spec.ts`（模式、标签、点击聚焦和网格换色）。

## 结构域与铰链边界

按 [IMGT 可变区编号](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html) 与 EU 恒定区编号划分，保守序列锚点见 `pipeline/src/abs_pipeline/chains.py`。1HZH 重链 H 的 VH 末端为 IMGT 128，CH1 为 EU 118–215、铰链为 EU 216–230、CH2 为 EU 231–340、CH3 为 EU 341–447。轻链 L 的 VL 末端为 IMGT 127，Cκ 为 EU 108–214。H 链上 CH1、铰链、CH2、CH3 首位的 N 端顺序号依次为 128、226、241、351；L 链 Cκ 从序号 109 开始。测试见 `pipeline/tests/test_export.py::test_exported_domain_boundaries`。

## IgG2 二硫键异构体

A（A/A）两侧都有直接的轻链–重链二硫键，铰链含四条重链间键。A/B 的一侧、B（B/B）的两侧改为 Fab 与上铰链相连，分别保留三条、两条重链间键。图只表示连接类别和受影响的侧数，具体半胱氨酸配对以原文为准。示例：A/B 保留一侧直接 H–L 键，另一侧画两条连向上铰链的线。来源：[Wypych 2008](https://pubmed.ncbi.nlm.nih.gov/18339624/)、[Dillon 2008](https://pubmed.ncbi.nlm.nih.gov/18339626/)。测试见 `web/src/logic/diagram.test.ts`。

## IgG4 换臂示意

交换前：两条重链间二硫键（C226、C229）。半分子：同一条链的 C226 与 C229 成链内键，链间无键。交换后：与另一个 IgG4 的半分子组合，重链间二硫键型与交换前相同。S228 使链内键容易形成，R409 使 CH3 间作用变弱。来源：[Vidarsson 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/)。图为示意。测试见 `web/src/logic/diagram.test.ts`。

## 亚型铰链和差异位点

铰链是 UniProt 序列中 CH1（98 个残基）之后、EU 231 之前的一段。差异位点是铰链以外、IGHG1–4 与 IgG1 REM 之间不全相同的 EU 位置。重链间二硫键数取参考铰链的 Cys 数，IgG1 扣除连轻链的 C220，得 2/4/11/2（IgG2 对应 A/A）。示意图中铰链高度使用 `14 + 1.7 × 残基数`，保留长短顺序并压缩比例。选其他亚型时，只在重链游标的 EU 位点给出与 IgG1 参考序列的差异，例如 IgG4 K409→R 或 IgG2 缺失 G236；3D 仍采用 1HZH。测试见 `pipeline/tests/test_export.py`、`web/src/logic/diagram.test.ts` 和 `web/src/logic/hints.test.ts`。

差异对齐沿用管线的 EU 结构域边界，按 CH1、CH2、CH3 分组。每列显示 IgG1（KDL 参考）、IgG2–4 与 IgG1 REM，与 KDL 不同处着色，缺失残基以减号表示。示例：EU 131 属于 CH1、IgG2 缺失的 EU 236 属于 CH2、EU 409 属于 CH3。点击一列后把重链游标定位到 1HZH 的同一 EU 编号，保留当前比较亚型。测试见 `pipeline/tests/test_export.py::test_difference_groups_use_eu_domain_boundaries` 和 `web/e2e/comparison.spec.ts`。

## 快速跳转

用 `/`、`⌘K` 或 `Ctrl+K` 聚焦搜索框。方向键浏览候选，Enter 跳转，Esc 收起。索引基于 1HZH 导出的参考重链 H、轻链 L 中有坐标的残基和注释。查询忽略大小写、空格、连字符形式及全半角差异。精确别名优先于前缀匹配，最多显示十个结果。索引规则和键盘交互见 `web/src/logic/search.test.ts` 与 `web/e2e/search-glossary.spec.ts`。

- **残基编号。** `EU297` 定位到对应残基。查 `IMGT 104` 会列出 H、L 两个候选；`111A` 等插入后缀可直接输入。恒定区可按 IgG1 参考残基字母检索，例如 `N297`。可变区使用导出数据中的位点编号。
- **结构域与 CDR。** `CH2` 等结构域复用现有选中逻辑，游标定位到该域最后一个有坐标的残基。`CDR-H3` 定位到重链 CDR3 中第一个有注释且有坐标的残基。`CDR3` 同时列出重链和轻链。
- **功能位点。** 关键词定位到现有注释中的代表位点。`N297` 打开糖链卡，`FcRn` 定位 H 链 EU 310，`FcγR` 定位 H 链 EU 234，`C1q` 定位 H 链 EU 322。其他注释位置可按[功能位点](#功能位点人-igg1eu重链)表中的 EU 编号查找。
- **二硫键。** 可查 `二硫键`、`S–S` 或 `C226` 等端点。重轻链之间的同一连接只列一次。卡片显示导出的键配对，并保留 EU C229 的参考注释。

跳转会停止播放并保留当前 IgG 亚型。分享链接记录链、游标和选中对象，打开链接会恢复焦点和说明卡。解码时核对位点实际携带的注释。测试见 `web/src/state.test.ts` 和 `web/src/logic/url.test.ts`。

## 术语浮层

带虚线下划线的术语可以悬停查看简释，也可以点击、按 Enter 或空格打开。释义附来源。键盘打开后可按 Esc 关闭并返回术语按钮。浮层位置随视口调整。

中英文定义维护在 `web/src/locales/{en,zh}.json`，来源和正文匹配别名维护在 `web/src/logic/glossary.ts`。说明卡和功能表保留原文大小写和拼写，优先匹配较长的术语。例如 `FcγRIIIa` 整体打开 Fcγ 受体释义。`glossary.test.ts`、`i18n.test.ts`、`contrast.test.ts` 和 `search-glossary.spec.ts` 分别覆盖词条、语言资源、对比度和交互。

## 页面数据

在 `pipeline/` 下运行 `uv run python -m abs_pipeline.export`，生成 `web/src/data/igg.json`（残基、编号、位点、铰链及亚型差异）和 `web/public/igg1.cif`（重新定向的 1HZH 坐标，Fc 在下、Fab 分列两侧）。两份文件分别采用纯 JSON 和 mmCIF 格式。`test_export.py::test_committed_files_are_current` 逐文件对比入库内容与管线输出。
