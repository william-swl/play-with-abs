"""Fc fits, source contacts and distributed partner models. See docs/complexes.md."""

import gzip
import json

import gemmi
import pytest

from abs_pipeline.complexes import CONTACT_DISTANCE, REFERENCES
from abs_pipeline.export import PARTNERS_DIR, render_data, render_partner
from abs_pipeline.features import all_chains


@pytest.fixture(scope="module")
def partners():
    return json.loads(render_data())["partners"]


@pytest.mark.parametrize(
    ("key", "pdb", "rmsd", "expected"),
    [
        ("fcrn", "4N0U", 1.76, {("H", 252), ("H", 310), ("H", 435)}),
        ("fcgr3a", "3SGJ", 2.39, {("H", 235), ("K", 236), ("H", 297)}),
        ("c1q", "6FCZ", 2.38, {("H", 322), ("H", 329), ("H", 331)}),
    ],
)
def test_alignment_and_source_contacts(partners, key, pdb, rmsd, expected):
    model = partners[key]
    assert model["pdb"] == pdb
    assert model["count"] == 410
    assert model["rmsd"] == pytest.approx(rmsd, abs=0.01)
    assert all(0 < site["distance"] <= CONTACT_DISTANCE for site in model["contacts"])
    assert expected <= {(site["chain"], site["eu"]) for site in model["contacts"]}


def test_reference_landmarks_follow_resolved_coordinates(partners):
    target = {c: {r["eu"] for r in all_chains()[c]} for c in "HK"}
    for key, model in partners.items():
        assert [item["eu"] for item in model["landmarks"]] == list(REFERENCES[key].landmarks)
        assert model["anchor"] in REFERENCES[key].landmarks
        assert all(site["eu"] in target[site["chain"]] for site in model["landmarks"])
    c1q = partners["c1q"]
    assert {"chain": "K", "eu": 270} in c1q["landmarks"]
    assert 270 not in {item["eu"] for item in c1q["contacts"]}


@pytest.mark.parametrize(
    ("key", "expected_chains", "first_ca"),
    [
        ("fcrn", [("A1", 264), ("B1", 99)], (-4.437, -49.793, -60.920)),
        ("fcgr3a", [("C", 169), ("F", 5)], (13.719, 30.709, 16.598)),
        ("c1q", [("A", 133), ("B", 132), ("C", 129)], (60.554, -13.194, -33.234)),
    ],
)
def test_generated_partner_files(key, expected_chains, first_ca):
    path = PARTNERS_DIR / f"{key}.cif"
    assert path.read_text(encoding="utf-8") == render_partner(key)
    assert len(gzip.compress(path.read_bytes(), mtime=0)) <= 150_000
    model = gemmi.read_structure(str(path))[0]
    assert [(chain.name, len(chain)) for chain in model] == expected_chains
    protein = (chain for chain in model if chain.name not in REFERENCES[key].glycans)
    assert all(len(chain.get_polymer()) == len(chain) for chain in protein)
    observed = model[0][0].find_atom("CA", "*").pos
    assert tuple(observed) == pytest.approx(first_ca, abs=0.001)


def test_receptor_glycan_is_exported_for_display_only(partners):
    """3SGJ chain F is the FcγRIIIa Asn162 glycan; it never enters the contact list."""
    assert [item["chain"] for item in partners["fcgr3a"]["sugars"]] == ["F"]
    sugar = partners["fcgr3a"]["sugars"][0]
    assert sugar["site"] == "N162"
    assert len(sugar["at"]) == 3
    assert partners["fcrn"].get("sugars") is None
    assert partners["c1q"].get("sugars") is None
    assert all(site["eu"] != 162 for site in partners["fcgr3a"]["contacts"])
