"""IMGT numbering of the 1HZH variable domains with ANARCII, written to data/ref/.

ANARCII needs PyTorch, so this runs by hand and its output is committed:
    uv run --group numbering python -m abs_pipeline.imgt
"""

import json

from .chains import entity_sequence
from .refs import REF_DIR

OUT = REF_DIR / "1HZH_imgt.json"


def number(scheme: str = "imgt") -> dict[str, dict[str, str]]:
    """chain -> {label_seq: assigned position, with insertion letter}."""
    from anarcii import Anarcii

    model = Anarcii(cpu=True, verbose=False)
    out = {}
    for chain in "HKLM":
        seq = entity_sequence("1HZH", chain)
        assignment = model.number([(chain, seq)])
        hit = (assignment if scheme == "imgt" else model.to_scheme(scheme))[chain]
        positions, i = {}, hit["query_start"]
        for (num, insert), aa in hit["numbering"]:
            if aa == "-":
                continue
            assert seq[i] == aa
            positions[str(i + 1)] = f"{num}{insert.strip()}"
            i += 1
        out[chain] = positions
    return out


if __name__ == "__main__":
    OUT.write_text(json.dumps(number(), indent=1) + "\n")
