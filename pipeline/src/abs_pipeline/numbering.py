"""Regenerate the committed Kabat map with uv run --group numbering python -m abs_pipeline.numbering."""

import json
import re
from pathlib import Path

from .imgt import OUT as IMGT_PATH
from .imgt import number
from .refs import REF_DIR

KABAT_PATH = REF_DIR / "1HZH_kabat.json"
KABAT_CDRS = {
    "H": {"CDR1": [31, 35], "CDR2": [50, 65], "CDR3": [95, 102]},
    "L": {"CDR1": [24, 34], "CDR2": [50, 56], "CDR3": [89, 97]},
}


def validate_kabat(data: dict) -> dict:
    imgt = json.loads(IMGT_PATH.read_text(encoding="utf-8"))
    if data["cdr"] != KABAT_CDRS or set(data["positions"]) != set(imgt):
        raise ValueError("Unexpected Kabat CDR definitions or reference chains")
    for chain, positions in data["positions"].items():
        labels = list(positions.values())
        if (
            positions.keys() != imgt[chain].keys()
            or len(set(labels)) != len(labels)
            or not all(re.fullmatch(r"[1-9][0-9]*[A-Z]*", label) for label in labels)
        ):
            raise ValueError(f"Invalid Kabat positions on chain {chain}")
    return data


def read_kabat(path: Path = KABAT_PATH) -> dict:
    return validate_kabat(json.loads(path.read_text(encoding="utf-8")))


def kabat_cdr(chain: str, position: str | None) -> str | None:
    if position is None:
        return None
    base = int(position.rstrip("ABCDEFGHIJKLMNOPQRSTUVWXYZ"))
    ranges = KABAT_CDRS["H" if chain in "HK" else "L"]
    return next((cdr for cdr, (start, end) in ranges.items() if start <= base <= end), None)


if __name__ == "__main__":
    data = validate_kabat({"positions": number("kabat"), "cdr": KABAT_CDRS})
    KABAT_PATH.write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8")
