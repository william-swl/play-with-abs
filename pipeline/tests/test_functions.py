"""Known answers and data validation documented in docs/functions.md."""

import json

import pytest

from abs_pipeline import refs
from abs_pipeline.export import render_data
from abs_pipeline.functions import function_rows
from abs_pipeline.subclasses import hinges_and_differences, inter_heavy_bonds


def test_function_table_known_values_and_sources():
    rows = json.loads(render_data())["functions"]
    by_key = {row["key"]: row for row in rows}
    assert [row["key"] for row in rows][:2] == ["hinge", "hhBonds"]
    assert by_key["hinge"]["values"] == [15, 12, 62, 12]
    assert by_key["hhBonds"]["values"] == [2, 4, 11, 2]
    assert by_key["halfLife"]["values"] == ["21", "21", "7–21", "21"]
    assert by_key["serumShare"]["values"] == ["60%", "32%", "4%", "4%"]
    assert by_key["fcrn"]["values"] == ["+++", "+++", "++/+++", "+++"]
    assert by_key["c1q"]["values"] == ["++", "+", "+++", "−"]
    assert all(row["source"]["citation"] and row["source"]["url"] for row in rows)
    assert all(row["source"]["table"] == 1 for row in rows[2:])


@pytest.mark.parametrize("values", [["+", "+", "+"], ["+", "unknown", "++", "−"]])
def test_invalid_function_values_are_rejected(tmp_path, values):
    rows = json.loads((refs.REF_DIR / "fc_functions.json").read_text(encoding="utf-8"))
    rows[0]["values"] = values
    fixture = tmp_path / "fc_functions.json"
    fixture.write_text(json.dumps(rows), encoding="utf-8")
    hinge, _ = hinges_and_differences()
    with pytest.raises(ValueError, match="fcgri"):
        function_rows(hinge, inter_heavy_bonds(hinge), fixture)
