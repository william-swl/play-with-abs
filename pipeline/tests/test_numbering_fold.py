"""Known answers for the schemes and Ig fold described in docs/features.md."""

import json
from math import dist

import pytest

from abs_pipeline.export import render_data
from abs_pipeline.numbering import kabat_cdr, read_kabat, validate_kabat


def test_kabat_landmarks_and_insertions_are_on_the_same_modeled_residue():
    data = json.loads(render_data())
    expected = {
        "H": {"23": "22", "41": "36", "104": "92", "111A": "100", "111B": "100A"},
        "L": {"23": "23", "41": "35", "104": "88"},
    }
    for chain, corresponding in expected.items():
        by_imgt = {r.get("imgt"): r for r in data["chains"][chain]}
        assert {n: by_imgt[n]["kabat"] for n in corresponding} == corresponding
    for chain in "HKLM":
        for residue in data["chains"][chain]:
            assert ("kabat" in residue) == ("imgt" in residue)
            if "kabat" in residue:
                assert "aa" not in residue
    h66 = next(r for r in data["chains"]["H"] if r.get("imgt") == "66")
    assert "cdr" not in h66 and h66["kabatCdr"] == "CDR2"


@pytest.mark.parametrize(
    ("chain", "position", "want"),
    [
        ("H", "35B", "CDR1"),
        ("K", "36", None),
        ("H", "100J", "CDR3"),
        ("L", "34A", "CDR1"),
        ("M", "35", None),
        ("M", "89", "CDR3"),
    ],
)
def test_kabat_insertion_letters_use_their_base_position(chain, position, want):
    assert kabat_cdr(chain, position) == want


def test_kabat_reference_rejects_missing_positions():
    mapping = read_kabat()
    mapping["positions"]["H"].pop("1")
    with pytest.raises(ValueError, match="Invalid Kabat positions on chain H"):
        validate_kabat(mapping)


def test_six_domain_models_use_observed_sheet_segments_and_sulfur_coordinates():
    data = json.loads(render_data())
    assert data["foldTopology"]["v"]["count"] == 9
    assert data["foldTopology"]["c1"]["count"] == 7
    assert data["foldTopology"]["v"]["faces"][1] == ["A′", "G", "F", "C", "C′", "C″"]
    reference = {
        "VH": ("H", "v", "23", "104", "41"),
        "VL": ("L", "v", "23", "104", "41"),
        "CH1": ("H", "c1", 144, 200, 158),
        "CH2": ("H", "c1", 261, 321, 277),
        "CH3": ("H", "c1", 367, 425, 381),
        "CL": ("L", "c1", 134, 194, 148),
    }
    assert data["folds"].keys() == reference.keys()
    for domain, (chain, kind, cysteine_a, cysteine_b, trp) in reference.items():
        model = data["folds"][domain]
        domain_residues = {r["n"]: r for r in data["chains"][chain] if r["d"] == domain}
        assert (model["chain"], model["kind"]) == (chain, kind)
        actual = [domain_residues[n] for n in [*model["bond"], model["trp"]]]
        assert [r.get("eu") or r["imgt"] for r in actual] == [cysteine_a, cysteine_b, trp]
        assert actual[0]["bond"]["intra"] and actual[0]["bond"]["n"] == actual[1]["n"]
        assert 1.8 <= dist(*model["bridge"]) <= 2.4
        covered = []
        for ranges in model["sheets"]:
            assert ranges and len(ranges) == len({tuple(row) for row in ranges})
            covered.append({n for start, end in ranges for n in range(start, end + 1)})
        assert covered[0].isdisjoint(covered[1])
        assert covered[0] | covered[1] <= domain_residues.keys()
    assert [3, 6] in data["folds"]["VH"]["sheets"][0]
    assert [34, 39] in data["folds"]["VH"]["sheets"][1]
