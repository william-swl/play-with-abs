**English** | [中文](zh/functions.md)

# IgG Subclass Function Comparison Table

## Sources and Transcription

Following the entries selected in the prototype, the function table orders columns as IgG1, IgG2, IgG3, and IgG4 and transcribes Fcγ receptor binding, C1q binding, FcRn binding, serum half-life, and relative serum IgG abundance from Table 1 of [Vidarsson 2014, Table 1](https://www.frontiersin.org/journals/immunology/articles/10.3389/fimmu.2014.00520/full#T1). Each row records its citation in `data/ref/fc_functions.json`. Fcγ receptor rows use the qualitative binding scale from the source table (monovalent association constants appear separately in the paper). More plus signs indicate stronger relative binding or activity within a row; a minus sign indicates weak or undetected binding.

Transcribed qualitative ratings and serum percentages match the prototype. Half-life preserves the paper's 21 days for IgG1 and 7 days or ~21 days for IgG3; the UI abbreviates IgG3 as `7–21` with a note that half-life depends on allotype. IgG3 hinge length, inter-heavy disulfide count, and FcRn binding also vary by allotype. Relative serum shares are 60%, 32%, 4%, and 4%.

## Computed Rows and Validation

Hinge residue counts are derived from the reference hinge sequences, and inter-heavy disulfide counts use the pipeline-computed `hhBonds`: 15/12/62/12 residues and 2/4/11/2 bonds across IgG1–4 respectively (the IgG2 value of 4 corresponds to the A/A isoform). See [Numbering and Annotated Sites](features.md#subclass-hinges-and-difference-sites) for reference sequences, boundaries, and counting rules.

`pipeline/src/abs_pipeline/functions.py` validates that every row has four values and a source, allowing plus/minus/slash qualitative ratings, integers, ranges, or percentages. `export.py` combines the computed rows with the transcribed rows when writing `web/src/data/igg.json`. Known-answer and invalid-input cases are tested in `pipeline/tests/test_functions.py`, and committed-file parity is checked by `pipeline/tests/test_export.py::test_committed_files_are_current`.
