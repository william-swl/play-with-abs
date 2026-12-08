"""Subclass known answers, and the committed page data matches the pipeline."""

import re

from abs_pipeline.export import DATA_PATH, STRUCTURE_PATH, render_data, render_structure
from abs_pipeline.subclasses import SUBS, hinges_and_differences


def test_hinges():
    hinge, _ = hinges_and_differences()
    assert [len(hinge[s]) for s in SUBS] == [15, 12, 62, 12]
    # IgG1 has one more cysteine than H-H bonds: C220 goes to the light chain
    assert [hinge[s].count("C") for s in SUBS] == [3, 4, 11, 2]


def test_differences():
    by_eu = {d["eu"]: d["aa"] for d in hinges_and_differences()[1]}
    assert by_eu[131] == ["S", "C", "C", "C", "S"]
    assert by_eu[409] == ["K", "K", "K", "R", "K"]
    assert by_eu[435] == ["H", "H", "R", "H", "H"]


def test_committed_files_are_current():
    assert DATA_PATH.read_text(encoding="utf-8") == render_data()
    assert STRUCTURE_PATH.read_text(encoding="utf-8") == render_structure()


def test_structure_carries_no_antibody_name():
    assert not re.search(r"b12|HIV|gp120|1HZH", render_structure(), re.IGNORECASE)
