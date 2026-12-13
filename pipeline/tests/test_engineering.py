"""Known answers and failure cases for docs/engineering.md."""

import json

import pytest

from abs_pipeline.engineering import engineering_presets
from abs_pipeline.export import render_data


def test_exported_presets_use_reference_residues_and_curated_effects():
    data = json.loads(render_data())
    presets = data["engineering"]
    assert {
        key: (preset["sub"], [(s["eu"], s["from"], s["to"]) for s in preset["sites"]])
        for key, preset in presets.items()
    } == {
        "s228p": ("IgG4", [(228, "S", "P")]),
        "lala": ("IgG1", [(234, "L", "A"), (235, "L", "A")]),
        "lala-pg": ("IgG1", [(234, "L", "A"), (235, "L", "A"), (329, "P", "G")]),
        "yte": ("IgG1", [(252, "M", "Y"), (254, "S", "T"), (256, "T", "E")]),
        "ls": ("IgG1", [(428, "M", "L"), (434, "N", "S")]),
        "afucosylation": ("IgG1", [(297, "N", None)]),
    }
    assert data["hinge"]["IgG4"].endswith("CPSCP")
    assert next(r["aa"] for r in data["chains"]["H"] if r.get("eu") == 228) == "P"
    assert presets["s228p"]["effects"] == {}
    assert presets["lala"]["effects"]["c1q"] == "down"
    assert presets["lala-pg"]["effects"]["c1q"] == "down"
    assert presets["lala-pg"]["effects"]["fcrn"] == "similar"
    for key in ("yte", "ls"):
        assert presets[key]["effects"] == {"fcrn": "up", "halfLife": "up"}
    assert presets["afucosylation"]["effects"] == {"fcgriiiaF158": "up", "fcgriiiaV158": "up"}
    assert presets["s228p"]["sources"][0]["url"].endswith("/8417368/")
    assert {preset["case"]["name"] for preset in presets.values()} == {
        "Pembrolizumab",
        "Prolgolimab",
        "Glofitamab",
        "Nirsevimab",
        "Ravulizumab",
        "Obinutuzumab",
    }


@pytest.fixture
def dataset():
    return json.loads(render_data())


@pytest.mark.parametrize(
    ("preset", "section", "values", "error"),
    [
        ("s228p", "sites", [{"eu": 999, "from": "S", "to": "P"}], "missing in the reference"),
        ("s228p", "sites", [{"eu": 228, "from": "P", "to": "S"}], "IgG4 reference letter"),
        ("s228p", "sites", [{"eu": 228, "from": "S", "to": "SS"}], "invalid replacement"),
        ("afucosylation", "sites", [{"eu": 297, "from": "N", "to": "Q"}], "N297 glycan"),
        ("ls", "effects", {"fcgri": "unknown"}, "invalid function effect"),
        ("yte", "effects", {"serumShare": "up"}, "invalid function effect"),
        ("yte", "sources", [{"citation": "Bad", "url": "https://"}], "invalid citation"),
        ("lala", "case", {"name": " ", "source": {}}, "invalid citation"),
    ],
)
def test_invalid_curated_data_is_rejected(tmp_path, dataset, preset, section, values, error):
    presets = dataset["engineering"]
    presets[preset][section] = values
    path = tmp_path / "engineering.json"
    path.write_text(json.dumps(presets), encoding="utf-8")
    with pytest.raises(ValueError, match=error):
        engineering_presets(dataset["chains"], dataset["hinge"], dataset["functions"], path)
