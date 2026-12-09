"""Subclass known answers, and the committed page data matches the pipeline."""

import json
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


def test_inter_heavy_disulfide_counts():
    assert json.loads(render_data())["hhBonds"] == {"IgG1": 2, "IgG2": 4, "IgG3": 11, "IgG4": 2}


def test_exported_domain_boundaries():
    chains = json.loads(render_data())["chains"]
    for chain, expected in {
        "H": [
            ("VH", (1, "1"), (127, "128")),
            ("CH1", (128, 118), (225, 215)),
            ("hinge", (226, 216), (240, 230)),
            ("CH2", (241, 231), (350, 340)),
            ("CH3", (351, 341), (457, 447)),
        ],
        "L": [("VL", (1, "1"), (108, "127")), ("CL", (109, 108), (215, 214))],
    }.items():
        for domain, first, last in expected:
            records = [
                (r["n"], r.get("eu", r.get("imgt"))) for r in chains[chain] if r["d"] == domain
            ]
            assert (records[0], records[-1]) == (first, last)


def test_export_hides_model_letters_in_variable_domains():
    for records in json.loads(render_data())["chains"].values():
        for r in records:
            if r["d"] in ("VH", "VL"):
                assert "aa" not in r
                if "cdr" in r:
                    assert "fr" not in r and "motif" not in r
            else:
                assert "aa" in r and "fr" not in r and "motif" not in r
        by_imgt = {r["imgt"]: r for r in records if "imgt" in r}
        assert by_imgt["23"]["fr"] == "C"
        assert "fr" not in by_imgt["120"]


def test_difference_groups_use_eu_domain_boundaries():
    by_eu = {row["eu"]: row["d"] for row in hinges_and_differences()[1]}
    assert {eu: by_eu[eu] for eu in (131, 236, 409)} == {131: "CH1", 236: "CH2", 409: "CH3"}
    assert set(by_eu.values()) == {"CH1", "CH2", "CH3"}
