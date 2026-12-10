"""Download experimental mmCIF references listed in docs/structures.md and docs/complexes.md."""

import subprocess
import sys
from pathlib import Path

RAW_DIR = Path(__file__).resolve().parents[3] / "data" / "raw"

PDB_IDS = ["1HZH", "4N0U", "3SGJ", "6FCZ"]


def fetch(pdb_id: str, out_dir: Path = RAW_DIR) -> Path:
    out = out_dir / f"{pdb_id}.cif.gz"
    if out.exists():
        return out
    out_dir.mkdir(parents=True, exist_ok=True)
    url = f"https://files.rcsb.org/download/{pdb_id}.cif.gz"
    subprocess.run(
        ["curl", "-fsSL", "--retry", "5", "--retry-all-errors", "-o", str(out), url], check=True
    )
    return out


if __name__ == "__main__":
    for pid in PDB_IDS:
        print(fetch(pid), file=sys.stderr)
