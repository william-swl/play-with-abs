# Fc 工程改造预设

[English](../engineering.md)

展开 3D 视图上方的**工程改造预设**。切换预设会选中对应的教学亚型，游标定位到 H 链列出的第一个 EU 位点，镜头聚焦相应结构域或 N297 糖链连接位点。3D 视图使用 1HZH IgG1 的实验坐标定位和标记位点，亚型示意图和说明卡展示所选改造。[已确认原型](../../.specs/prototype/engineering.html) · [PDB 1HZH](https://www.rcsb.org/structure/1HZH)

## 预设与依据

| 预设 | 教学亚型与 EU 位点 | 文献效应与临床案例 |
|---|---|---|
| S228P | IgG4 · S228P | 脯氨酸稳定核心铰链的重链间二硫键并抑制 Fab 臂交换。示意图标注 P228，换臂控件锁定在两半相连的状态。帕博利珠单抗采用此突变。[Angal 等，1993](https://pubmed.ncbi.nlm.nih.gov/8417368/) · [Scapin 等，2015](https://pubmed.ncbi.nlm.nih.gov/26595420/) |
| LALA | IgG1 · L234A / L235A | 降低下铰链与 Fcγ 受体的相互作用，所引实验中未检出 C1q 结合；残余 FcγR 结合随受体和测试条件变化。Prolgolimab 采用 LALA。[Schlothauer 等，2016](https://doi.org/10.1093/protein/gzw040) · [MIRACULUM](https://pubmed.ncbi.nlm.nih.gov/33872982/) |
| LALA-PG | IgG1 · L234A / L235A / P329G | 所引人 IgG1 实验报告 FcγR 和 C1q 结合消失，并保留 FcRn 相互作用。格菲妥单抗在 IgG1 来源的 Fc 中采用这三处突变。[Schlothauer 等，2016](https://doi.org/10.1093/protein/gzw040) · [WHO INN 名录，第 40 页](https://www.who.int/docs/default-source/international-nonproprietary-names-%28inn%29/rl83.pdf#page=40) |
| YTE | IgG1 · M252Y / S254T / T256E | 增强酸性条件下的 FcRn 结合，可延长血清半衰期。尼塞韦单抗是采用 YTE 的 IgG1 实例。[Dall’Acqua 等，2006](https://pubmed.ncbi.nlm.nih.gov/16793771/) · [FDA Beyfortus 标签](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/761328s012lbl.pdf) |
| LS | IgG1 · M428L / N434S | 所引实验中两处 CH3 突变增强酸性条件下的 FcRn 结合，可延长半衰期。瑞利珠单抗在 IgG2/4 杂合骨架中采用 LS，其抗原结合区改造也有助于循环利用。[Zalevsky 等，2010](https://pubmed.ncbi.nlm.nih.gov/20081867/) · [FDA Ultomiris 化学审评](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2018/761108Orig1s000ChemR.pdf#page=9) |
| 去岩藻糖基化 | IgG1 · EU N297 糖链 | 去除核心岩藻糖可增强 FcγRIIIa 结合，并提高 ADCC 活性。奥妥珠单抗采用低岩藻糖含量的糖型。[Ferrara 等，2011](https://doi.org/10.1073/pnas.1108455108) · [FDA Gazyva 审评](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2013/125486orig1s000cdtl.pdf#page=12) |

[功能对比表](functions.md)保留天然 IgG 的原始值。所选亚型列中，↑ 和 ↓ 概括文献中的效应方向，≈ 表示所引实验中相互作用相近。符号为定性摘要，效应大小随抗体骨架、受体变体和测试条件变化。半衰期箭头概括所引实验条件下的变化方向。

## 离线验证与视图行为

1. [参考数据](../../data/ref/engineering.json)记录教学亚型、EU 位点、改造前后残基、功能表标记、来源和临床案例。去岩藻糖基化记录 N297，氨基酸替换字段为空，因为变动发生在糖链上。管线验证 N297 的糖链注释以及每个位点在 H、K 链上的坐标。
2. 改造前残基按相应亚型的 UniProt 参考序列校验。Fc 下铰链按 P238 及其之前的 EU 位点对齐。IgG4 的 EU 226–229 为 P230 前面的 `CPSC`。S228P 以 IgG4 的 S228 为起点，1HZH IgG1 的同源位置为 P228。
3. 数据导出至 `web/src/data/igg.json`。3D 在两条重链的每个位点都绘制圆点，因为工程化 Fc 是同源二聚体，H 链和 K 链同时携带该替换；文字标签放在 H 链上，若同时开启了结合伙伴，则放在伙伴实际接触的那条链上。卡通和表面视图同时高亮对应区域。去岩藻糖基化时，琥珀色标出参考糖链，示意图用叉号表示去除核心分支。
4. URL 参数 `eng` 恢复分享链接中的预设。`?eng=s228p` 等简写链接使用预设的亚型和焦点。无效预设回到天然模式。切换到不适用的亚型会清除预设。选择**天然**可返回当前亚型的天然视图。
5. 预设栏默认展开。开启预设时右栏显示两张卡：刚选完预设时工程卡在上；之后任何一次选中（结构域、二硫键、差异位点、搜索结果、3D 点选）都会把选中卡放到上面，预设卡保留在下方。

已知答案和无效数据检查见 [test_engineering.py](../../pipeline/tests/test_engineering.py)，导出一致性见 [test_export.py](../../pipeline/tests/test_export.py)。状态和 URL 行为见 [state.test.ts](../../web/src/state.test.ts) 与 [url.test.ts](../../web/src/logic/url.test.ts)。示意图、双语、对比度和浏览器验证见 [diagram.test.ts](../../web/src/logic/diagram.test.ts)、[i18n.test.ts](../../web/src/i18n.test.ts)、[contrast.test.ts](../../web/src/contrast.test.ts) 与 [engineering.spec.ts](../../web/e2e/engineering.spec.ts)。
