# 编号与提示位点

记录日期：2026-12-07。范围见 [`.specs/roadmap.md`](../.specs/roadmap.md)。实现：`pipeline/src/abs_pipeline/{imgt,features,subclasses}.py`。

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

播放在二硫键或功能位点停留 900 ms，CDR 160 ms，其余残基 50 ms。镜头跟随进入新结构域时至少等待 800 ms；到 C 端停止并回到全貌。示例：重链序号 307 为 EU N297，显示糖基化提示并停留 900 ms；轻链序号 135 为 EU C134，显示与 EU C194 的域内键。测试见 `web/src/logic/{hints,walk}.test.ts` 与 `web/src/state.test.ts`。

## IgG4 换臂示意

交换前：两条重链间二硫键（C226、C229）。半分子：同一条链的 C226 与 C229 成链内键，链间无键。交换后：与另一个 IgG4 的半分子组合，重链间二硫键型与交换前相同。S228 使链内键容易形成，R409 使 CH3 间作用变弱。来源：[Vidarsson 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/)。图为示意。

## 亚型铰链和差异位点

铰链是 UniProt 序列中 CH1（98 个残基）之后、EU 231 之前的一段。差异位点是铰链以外、IGHG1–4 与 IgG1 REM 之间不全相同的 EU 位置。测试：`pipeline/tests/test_export.py`。

## 页面数据

在 `pipeline/` 下运行 `uv run python -m abs_pipeline.export`，生成 `web/src/data/igg.json`（残基、编号、位点、铰链及亚型差异）和 `web/public/igg1.cif`（重新定向的 1HZH 坐标，Fc 在下、Fab 分列两侧）。两份文件分别采用纯 JSON 和 mmCIF 格式。`test_export.py::test_committed_files_are_current` 逐文件对比入库内容与管线输出。
