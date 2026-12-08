"""Published and sequence-derived rows for the IgG subclass comparison."""

import json
import re
from pathlib import Path

from .refs import REF_DIR
from .subclasses import SUBS

VALUE = re.compile(r"\++(?:/\++)?|−|\d+(?:–\d+)?%?")
SEQUENCE_SOURCE = {
    "citation": "UniProt P01857, P01859, P01860, P01861",
    "url": (
        "https://www.uniprot.org/uniprotkb?"
        "query=%28accession%3AP01857%20OR%20accession%3AP01859"
        "%20OR%20accession%3AP01860%20OR%20accession%3AP01861%29"
    ),
}


def function_rows(
    hinge: dict[str, str],
    hh_bonds: dict[str, int],
    reference: Path = REF_DIR / "fc_functions.json",
) -> list[dict]:
    published = json.loads(reference.read_text(encoding="utf-8"))
    for row in published:
        values = row["values"]
        if len(values) != len(SUBS) or any(
            not isinstance(value, str) or not VALUE.fullmatch(value) for value in values
        ):
            raise ValueError(f"Invalid function values for {row['key']}: {values!r}")
        source = row["source"]
        if not source["citation"] or not source["url"] or source["table"] != 1:
            raise ValueError(f"Invalid function source for {row['key']}")
    return [
        {"key": "hinge", "values": [len(hinge[sub]) for sub in SUBS], "source": SEQUENCE_SOURCE},
        {"key": "hhBonds", "values": [hh_bonds[sub] for sub in SUBS], "source": SEQUENCE_SOURCE},
        *published,
    ]
