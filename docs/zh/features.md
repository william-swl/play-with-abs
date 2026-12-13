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

## Kabat 编号与 CDR 对照

可变区始终并列显示 IMGT 和 Kabat 编号，例如 `IMGT 111B · Kabat 100A`，不再提供切换。恒定区使用 EU。搜索 Kabat 编号可用体系名（`Kabat 100A`）或链前缀（`H100A`、`L27`），两者都定位到 H 链的 IMGT 111B。测试见 `numbering.test.ts`、`search.test.ts`、`numbering-fold.spec.ts`。

CDR 对照的上下两行按 1HZH 全链残基序号对齐。每组显示两套 CDR 定义的并集及两端各最多两个有坐标的残基。点击编号可移动游标。VH 的 Kabat 范围是 31–35、50–65、95–102，Vκ 的范围是 24–34、50–56、89–97。插入位点按其数字部分归入对应范围。保守位一行中，IMGT C23、W41、C104 在 VH 对应 Kabat C22、W36、C92，在 Vκ 对应 C23、W35、C88。[IMGT 与 Kabat 对照](https://www.imgt.org/IMGTScientificChart/Numbering/IMGT-Kabat_part1.html) · [IMGT 编号](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html)

在 `pipeline/` 运行 `uv run --locked --group numbering python -m abs_pipeline.numbering` 可重新生成 `data/ref/1HZH_kabat.json`。锁定版本的 ANARCII 将 1HZH 中各条已编号的链转换成 Kabat，并保留全链残基序号。离线导出校验 H、K、L、M 两种体系覆盖的序号一致。可变域继续使用位点编号及指定的人源框架参考字母。[ANARCII 论文](https://doi.org/10.1038/s42003-026-10186-z)

`pipeline/tests/test_numbering_fold.py` 和 `web/src/logic/numbering.test.ts` 验证已知编号与对照范围。`search.test.ts`、`url.test.ts` 和 `numbering-fold.spec.ts` 覆盖检索、分享链接及浏览器交互。

## 功能位点（人 IgG1，EU，重链）

| 类别 | 位点 | 来源 |
|---|---|---|
| FcRn 结合 | 253、254、310、435、436 | [Shields 2001](https://doi.org/10.1074/jbc.M009483200)；253/310/435 另见 [PMC9568614](https://pmc.ncbi.nlm.nih.gov/articles/PMC9568614) |
| Fcγ 受体结合 | 234–237、265、327、329 | [Shields 2001](https://doi.org/10.1074/jbc.M009483200) |
| C1q 结合 | 270、322、329、331 | [Idusogie 2000](https://doi.org/10.4049/jimmunol.164.8.4178) |
| N297 糖基化 | 297 | [Vidarsson 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/) |

这是**代表性位点，不是完整的接触面**。核对状态（2026-12-12）：两篇原文都需订阅，未能读到全文。[Idusogie 2000 摘要](https://pubmed.ncbi.nlm.nih.gov/10754313/)明确写出 D270、K322、P329、P331 的丙氨酸替换显著降低 C1q 结合和补体激活，E318、K320 影响很小或没有影响，与上表 C1q 位点一致。Shields 2001 摘要未列出具体残基，FcRn 和 Fcγ 受体位点依据二次引用（253/310/435 见 PMC9568614），尚未逐表对照原文。网站不使用两篇文献的单个残基效应数值。位点按 IgG1 标注；其他亚型的结合强弱见页面的功能表。

## 二硫键

| 链 | 配对 |
|---|---|
| 重链 | IMGT 23–104；EU 144–200、261–321、367–425（链内）；220 → 轻链 214；226、229 → 另一条重链同号 |
| κ 轻链 | IMGT 23–104；EU 134–194（链内）；214 → 重链 220 |

测试要求：文件里记录的每条二硫键都在上表中；上表比文件多出的只有 C229 一条。

## 行进提示

游标在 CDR 内时显示 IMGT 范围；位于二硫键的任一半胱氨酸时标注两端，并说明链内或链间连接。EU C229 的配对按参考 IgG1 显示，并注明 1HZH 未记录这条键。功能位点按上方表格标注，位于多个类别（如 EU 329）时各显示一条提示。播放滑块上方的位点标记合并为一行，按 CDR、二硫键、FcRn、效应、FR 着色，图例在序列字母旁；同属多类的残基取此顺序中的第一类。“效应”包括 Fcγ、C1q 和糖基化。提示链接沿用上文对应来源。

3D 视图左下角始终显示当前残基的 IMGT 或 EU 编号、结构域、氨基酸字母或 FR 参考标记（其余可变区显示隐藏提示），以及 N 端起算序号和全链总数。加载中或结构加载失败时，读数仍随滑块更新，此时上方的提示不再接收指针事件，以免盖住加载与重试控件。位点注释在固定读数栏上方叠放，内容超出可用高度时可滚动。游标从 N 端开始，切换重链/轻链时同样回到 N 端。序列条、镜头跟随、残基步进按钮和播放速率集中在播放栏底部；序列条每个字母都是可点击的按钮，步进按钮每次移动一个残基。布局和回退状态见 `web/e2e/walk.spec.ts`。

基准速度为每秒 20 个已建模残基。进度每帧增加 `经过秒数 × 20 × 速率`，速率为 0.5×、1×、2× 或 4×。读数取进度的整数部分。功能位点、CDR 和镜头切换都不暂停进度。到 C 端停止并恢复全貌。示例：重链序号 307 为 EU N297，显示糖基化提示；轻链序号 135 为 EU C134，显示与 EU C194 的域内键。未播放时切换镜头跟随只影响之后的播放行为，不会取消当前的聚焦。在 3D 中点选另一条重链 K 或轻链 M 后，焦点留在该链上，之后拖动滑块会沿该链跟随同一残基，而不会跳回 H 或 L。测试见 `web/src/logic/{hints,walk}.test.ts` 与 `web/src/state.test.ts`。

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

按已建模残基的索引从 N 到 C 在 OKLab 中插值得到渐变色。晕染前沿与移动的游标同步：游标走过的残基显示渐变色，只有游标正前往的那个残基逐渐混入，混合权重为 `t²(3−2t)`，其中 `t = clamp(1 − (索引 − 进度), 0, 1)`。例如进度为 4.5 时，残基 4 全色、残基 5 混合一半、残基 6 仍为灰色。播放滑块已走过的部分沿用同一 N→C 渐变，因此不再单独显示图例。开启系统减少动态效果时，权重在当前残基之后直接归零。线条、卡通和表面共用此规则，测试见 `walk.test.ts`、`color.test.ts`、`trace.test.ts`。

景深控制以相机目标为中心，前后对称裁切。最小半厚度为 4 Å 或焦点球半径的四分之一（取较大者，且不超过全景半厚度）。在 15% 到 100% 间按归一化深度值的平方插值到全景半厚度。结构域聚焦默认 60%，残基和差异位点默认 45%，退出聚焦恢复 100%。**重置视角**只恢复镜头取景和全景深，Ig 折叠隔离、结合伙伴和工程预设保持用户留下的状态。线条与标签使用 Mol* 同一组裁剪平面，超出切片的点不可选。测试见 `focus.test.ts`、`trace.test.ts`、`state.test.ts` 与 `e2e/walk.spec.ts`。

- **线条**：取连续进度的小数部分作为相邻 α 碳坐标的线性插值权重，先在 3D 空间插值，再投影到画布。端点、选中残基聚焦和系统减少动态效果时落在对应整数残基。圆点半径是同一深度和缩放下活跃链线宽的 0.8 倍，外沿有 1.25 px 背景色细边。插值点在切片外时不绘制。
- **卡通**：在 Mol* 飘带上为当前整数残基着色，高亮随几何一起受光、遮挡和裁剪。
- **表面**：在 Mol* 分子表面上为归属当前残基的斑块着色，并在其 α 碳投影画无文字的 8 px 提示点。提示点可透过几何继续指示背面的位点，并与景深切片同步隐藏。

三种游标共享深浅主题的 `--color-3d-cursor`，二硫键配对与链的 N/C 端保留标注，不再显示固定刻度。卡通和表面不加轮廓描边，在残基或主题变化时更新颜色并同步到 WebGL。测试见 `trace.test.ts`（插值、实心点与裁剪）、`contrast.test.ts`（主题颜色）和 `e2e/walk.spec.ts`（模式、标签、点击聚焦和网格换色）。

## Ig 折叠解剖

开启 **Ig 折叠**并选择结构域后，线条、卡通或表面视图用两种颜色区分 β 折叠片。镜头聚焦该域，游标落在核心色氨酸，并标记成键的两个半胱氨酸及其硫原子之间的连线。在同一域内移动游标可继续查看折叠；把游标拖出该域或切到表面显示也不会退出折叠。只有用户主动关闭、选择不属于当前折叠的结构域、开始播放，或打开工程预设/结合伙伴时才退出。`fold=CH2` 等分享参数可还原结构域和焦点。

典型 V-set 有 9 条命名 β 链，第一片是 A、B、E、D，第二片是 G、F、C、C′、C″ 和 A 的 A′ 片段。典型 C1-set 有 7 条命名 β 链，第一片是 A、B、E、D，第二片是 G、F、C。结构着色使用实际提交的片段，因此一个命名 β 链可以对应多段结构，或出现短的附加片段。[IMGT 结构域说明](https://www.imgt.org/IMGTindex/Domain.php) · [Ig 折叠综述](https://pmc.ncbi.nlm.nih.gov/articles/PMC4022342/)

| 结构域 | 1HZH 参考链 | 第一片 / 第二片的 PDB sheet ID | 二硫键 / 核心色氨酸 |
|---|---|---|---|
| VH | H | A、C / B | IMGT C23–C104 / W41 |
| Vκ | L | R / S | IMGT C23–C104 / W41 |
| CH1 | H | D / E | EU C144–C200 / W158 |
| CH2 | H | F / G | EU C261–C321 / W277 |
| CH3 | H | H / I | EU C367–C425 / W381 |
| Cκ | L | T / U | EU C134–C194 / W148 |

管线将 `_struct_sheet_range` 中提交的作者编号匹配到有坐标的链序号，合并重复区间。核对 Cys、Trp 的残基身份及 1.8–2.4 Å 的硫原子距离后，应用与 3D 视图相同的旋转和位移。`test_numbering_fold.py`、`color.test.ts`、`state.test.ts`、`url.test.ts` 和 `numbering-fold.spec.ts` 分别验证保守位、折叠片、硫原子距离、着色以及可分享的域焦点。[PDB 1HZH](https://www.rcsb.org/structure/1hzh)

## 结构域与铰链边界

按 [IMGT 可变区编号](https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html) 与 EU 恒定区编号划分，保守序列锚点见 `pipeline/src/abs_pipeline/chains.py`。1HZH 重链 H 的 VH 末端为 IMGT 128，CH1 为 EU 118–215、铰链为 EU 216–230、CH2 为 EU 231–340、CH3 为 EU 341–447。轻链 L 的 VL 末端为 IMGT 127，Cκ 为 EU 108–214。H 链上 CH1、铰链、CH2、CH3 首位的 N 端顺序号依次为 128、226、241、351；L 链 Cκ 从序号 109 开始。测试见 `pipeline/tests/test_export.py::test_exported_domain_boundaries`。

## IgG2 二硫键异构体

A（A/A）两侧都有直接的轻链–重链二硫键，铰链含四条重链间键。A/B 的一侧、B（B/B）的两侧改为 Fab 与上铰链相连，分别保留三条、两条重链间键。发生移位的一侧中，轻链 C 端半胱氨酸与本侧重链的一个上铰链半胱氨酸成键，CH1 的半胱氨酸与对侧重链的上铰链半胱氨酸成键；因此 B 异构体两臂使用同一组上铰链行，图中左右对称。图只表示连接类别和受影响的侧数；两个上铰链半胱氨酸与 Fab 肽段的先后配对存在亚变体，具体配对以原文为准。示例：A/B 保留一侧直接 H–L 键，另一侧画两条连向上铰链的线。来源：[Wypych 2008](https://pubmed.ncbi.nlm.nih.gov/18339624/)、[Dillon 2008](https://pubmed.ncbi.nlm.nih.gov/18339626/)、[Lightle 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2867015/)。测试见 `web/src/logic/diagram.test.ts`。

## IgG4 换臂示意

交换前：两条重链间二硫键（C226、C229）。半分子：同一条链的 C226 与 C229 成链内键，链间无键。交换后：与另一个 IgG4 的半分子组合，重链间二硫键型与交换前相同。S228 使链内键容易形成，R409 使 CH3 间作用变弱。来源：[Vidarsson 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/)。图为示意。测试见 `web/src/logic/diagram.test.ts`。

## 亚型铰链和差异位点

铰链是 UniProt 序列中 CH1（98 个残基）之后、EU 231 之前的一段。差异位点是铰链以外、IGHG1–4 与 IgG1 REM 之间不全相同的 EU 位置。重链间二硫键数取参考铰链的 Cys 数，IgG1 扣除连轻链的 C220，得 2/4/11/2（IgG2 对应 A/A）。示意图中铰链高度使用 `14 + 1.7 × 残基数`，保留长短顺序并压缩比例。选其他亚型时，只在重链游标的 EU 位点给出与 IgG1 参考序列的差异，例如 IgG4 K409→R 或 IgG2 缺失 G236；3D 仍采用 1HZH。测试见 `pipeline/tests/test_export.py`、`web/src/logic/diagram.test.ts` 和 `web/src/logic/hints.test.ts`。

差异对齐沿用管线的 EU 结构域边界，按 CH1、CH2、CH3 分组。每列显示 IgG1（KDL 参考）、IgG2–4 与 IgG1 REM，与 KDL 不同处着色，缺失残基以减号表示。示例：EU 131 属于 CH1、IgG2 缺失的 EU 236 属于 CH2、EU 409 属于 CH3。点击一列后把重链游标定位到 1HZH 的同一 EU 编号，保留当前比较亚型。测试见 `pipeline/tests/test_export.py::test_difference_groups_use_eu_domain_boundaries` 和 `web/e2e/comparison.spec.ts`。

## 快速跳转

用 `/`、`⌘K` 或 `Ctrl+K` 聚焦搜索框。方向键浏览候选，Enter 跳转，Esc 收起。索引基于 1HZH 导出的参考重链 H、轻链 L 中有坐标的残基和注释。查询忽略大小写、空格、连字符形式及全半角差异。精确别名优先于前缀匹配，最多显示十个结果。索引规则和键盘交互见 `web/src/logic/search.test.ts` 与 `web/e2e/search-glossary.spec.ts`。

- **残基编号。** `EU297` 定位到对应残基。查 `IMGT 104` 会列出 H、L 两个候选；`111A` 等插入后缀可直接输入。恒定区可按 IgG1 参考残基字母检索，例如 `N297`。可变区使用导出数据中的位点编号。
- **结构域与 CDR。** `CH2` 等结构域复用现有选中逻辑，游标定位到该域第一个有坐标的残基，与播放栏结构域按钮一致。`CDR-H3` 定位到重链 CDR3 中第一个有注释且有坐标的残基。`CDR3` 同时列出重链和轻链。
- **功能位点。** 关键词定位到现有注释中的代表位点。`N297` 打开糖链卡，`FcRn` 定位 H 链 EU 310，`FcγR` 定位 H 链 EU 234，`C1q` 定位 H 链 EU 322。其他注释位置可按[功能位点](#功能位点人-igg1eu重链)表中的 EU 编号查找。
- **二硫键。** 可查 `二硫键`、`S–S` 或 `C226` 等端点。重轻链之间的同一连接只列一次。卡片显示导出的键配对，并保留 EU C229 的参考注释。
- **工程预设与结合伙伴。** `LALA`、`LALA-PG`、`YTE`、`LS`、`S228P`、`去岩藻糖基化` 以及 `P329G` 等具体替换会打开对应预设；`FcRn`、`FcγRIIIa`、`C1q` 以及 `3SGJ` 等 PDB 编号会打开对应的 3D 复合物。这两类结果排在最前，残基与位点结果仍列在其后。

跳转会停止播放并保留当前 IgG 亚型。分享链接记录链、游标和选中对象，打开链接会恢复焦点和说明卡。解码时核对位点实际携带的注释。测试见 `web/src/state.test.ts` 和 `web/src/logic/url.test.ts`。

## 术语浮层

带虚线下划线的术语可以悬停查看简释，也可以点击、按 Enter 或空格打开。释义附来源。键盘打开后可按 Esc 关闭并返回术语按钮。浮层位置随视口调整。

中英文定义维护在 `web/src/locales/{en,zh}.json`，来源和正文匹配别名维护在 `web/src/logic/glossary.ts`。说明卡和功能表保留原文大小写和拼写，优先匹配较长的术语。例如 `FcγRIIIa` 整体打开 Fcγ 受体释义。`glossary.test.ts`、`i18n.test.ts`、`contrast.test.ts` 和 `search-glossary.spec.ts` 分别覆盖词条、语言资源、对比度和交互。

## 页面数据

在 `pipeline/` 下运行 `uv run python -m abs_pipeline.export`，生成 `web/src/data/igg.json`（残基、编号、位点、铰链及亚型差异）和 `web/public/igg1.cif`（重新定向的 1HZH 坐标，Fc 在下、Fab 分列两侧）。两份文件分别采用纯 JSON 和 mmCIF 格式。`test_export.py::test_committed_files_are_current` 逐文件对比入库内容与管线输出。

## 演示与导出

点击**演示模式**后，当前 3D 舞台和残基读数放大，保留播放、游标、重置视角和导出入口。切换前后的镜头、游标、显示方式、工程位点和结合伙伴保持一致。浏览器支持时进入原生全屏，否则铺满当前窗口。点击**退出演示**或按 Escape 返回工作区。

### PNG

点击**导出 → 下载 3D PNG · 2×**保存当前舞台。800 × 600 CSS 像素的舞台对应 1600 × 1200 像素的图片，尺寸独立于屏幕像素密度。Mol* 按该分辨率离屏渲染当前卡通、表面或结合伙伴，线条直接按同样分辨率绘制。图片按屏幕位置和当前主题合成可见的残基标记、投影文字和 Ig 折叠二硫键连线。浏览器控件和读数栏留在页面上。

勾选**附图注**时，图片标注当前亚型、3D 显示方式、工程预设、已显示的结合伙伴和 PDB 1HZH 来源。各亚型和工程预设的 3D 视图均使用同一 1HZH 参考坐标。3D 加载失败时仍可导出 SVG。

### SVG

点击**导出 → 预览示意图 SVG**可核对当前亚型示意图，再下载独立文件。导出保留 IgG2 二硫键异构体和 IgG4 换臂状态。IgG4 包含铰链放大图，S228P 激活时保留 P228 标注。路径、矩形和文字均为独立可编辑元素。文件保留原图变换，读取当前主题实际生效的填充、描边和字体值，并将颜色转为内联 sRGB，可独立打开并插入演示文稿或绘图软件。

`web/src/logic/export.test.ts` 校验双语图注及 SVG 的独立性。`web/e2e/export.spec.ts` 验证演示模式降级和退出、游标保持、S228P SVG，以及线条和 WebGL 视图下载的 2× 尺寸、非背景像素和图注选项。
