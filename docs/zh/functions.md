[English](../functions.md) | **中文**

# IgG 亚型功能对比表

## 来源与转录

功能表沿用原型选取的项目，按 IgG1、IgG2、IgG3、IgG4 的列顺序，从原文 Table 1 转录 Fcγ 受体、C1q、FcRn、半衰期和血清 IgG 亚型占比。每行在 `data/ref/fc_functions.json` 记录来源。Fcγ 受体采用原表的定性结合强度，原表的单价缔合常数另列。加号越多表示该行相对结合或活性越强，减号表示未检出或很弱。[Vidarsson 2014，Table 1](https://www.frontiersin.org/journals/immunology/articles/10.3389/fimmu.2014.00520/full#T1)

对照原型，定性结合和血清占比的转录值一致。半衰期保持原表的 IgG1 21 天与 IgG3 7 天或约 21 天，界面将 IgG3 简写为 `7–21` 并注明取决于同种异型。IgG3 的铰链长度、重链间二硫键数及 FcRn 结合也随同种异型变化。血清相对占比依次为 60%、32%、4%、4%。

## 计算与验证

铰链残基数取参考序列的铰链长度，重链间二硫键数使用管线计算的 `hhBonds`。四个亚型分别为 15/12/62/12 个残基和 2/4/11/2 条键。IgG2 表中四条键对应 A/A 构型。参考序列、边界和计数规则见 [编号与提示位点](features.md#亚型铰链和差异位点)。

`pipeline/src/abs_pipeline/functions.py` 验证每行有四个值和来源，值采用加号、减号、斜线分隔的强度、整数、范围或百分数。`export.py` 将计算行与原文行一起输出至 `web/src/data/igg.json`。已知答案和无效值用例见 `pipeline/tests/test_functions.py`，入库文件一致性见 `pipeline/tests/test_export.py::test_committed_files_are_current`。
