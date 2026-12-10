"""Validate and export the curated teaching presets using the site's EU references."""

import json
from pathlib import Path
from urllib.parse import urlparse

from . import refs

AMINO_ACIDS = frozenset("ACDEFGHIKLMNPQRSTVWY")
EFFECTS = {"up", "down", "similar"}


def _reference_letters(sub: str, hinge: dict[str, str]) -> dict[int, str]:
    letters = refs.heavy_reference(sub)
    sequence = refs.read_fasta(refs.SUBCLASS_UNIPROT[sub])
    lower = refs.LOWER_HINGE_EU[sub]
    start = sequence.index(refs.FC_ANCHOR) - len(lower)
    letters.update(zip(lower, sequence[start : start + len(lower)], strict=True))
    if sub == "IgG4":
        # Its core hinge is C226-P227-S228-C229, followed by P230.
        letters.update(zip(range(226, 230), hinge[sub][-5:-1], strict=True))
    return letters


def _valid_source(source: dict) -> bool:
    url = urlparse(source["url"])
    return bool(source["citation"].strip()) and url.scheme == "https" and bool(url.netloc)


def engineering_presets(
    chains: dict,
    hinge: dict[str, str],
    functions: list[dict],
    reference: Path = refs.REF_DIR / "engineering.json",
) -> dict:
    presets = json.loads(reference.read_text(encoding="utf-8"))
    valid_rows = {
        row["key"]
        for row in functions
        if row["key"].startswith("fcgr") or row["key"] in {"c1q", "fcrn", "halfLife"}
    }
    observed = {chain: {r.get("eu"): r for r in chains[chain]} for chain in ("H", "K")}
    for key, preset in presets.items():
        sub = preset["sub"]
        if sub not in refs.SUBCLASS_UNIPROT:
            raise ValueError(f"{key}: invalid subclass {sub}")
        letters = _reference_letters(sub, hinge)
        positions = [site["eu"] for site in preset["sites"]]
        if (
            not positions
            or any(type(eu) is not int for eu in positions)
            or len(set(positions)) != len(positions)
        ):
            raise ValueError(f"{key}: expected distinct EU positions")
        for site in preset["sites"]:
            eu, original, replacement = site["eu"], site["from"], site["to"]
            if not all(eu in chain for chain in observed.values()):
                raise ValueError(f"{key}: EU {eu} is missing in the reference coordinates")
            if letters.get(eu) != original:
                raise ValueError(f"{key}: EU {eu} does not match the {sub} reference letter")
            if key == "afucosylation":
                if (
                    eu != 297
                    or original != "N"
                    or replacement is not None
                    or not all("glycan" in c[eu].get("sites", ()) for c in observed.values())
                ):
                    raise ValueError(f"{key}: expected the annotated N297 glycan")
            elif (
                not isinstance(replacement, str)
                or replacement not in AMINO_ACIDS
                or replacement == original
            ):
                raise ValueError(f"{key}: invalid replacement at EU {eu}")
        if len({observed["H"][eu]["d"] for eu in positions}) != 1:
            raise ValueError(f"{key}: expected sites in the same focus domain")
        if any(
            row not in valid_rows or direction not in EFFECTS
            for row, direction in preset["effects"].items()
        ):
            raise ValueError(f"{key}: invalid function effect")
        if (
            not preset["sources"]
            or not all(_valid_source(source) for source in preset["sources"])
            or not preset["case"]["name"].strip()
            or not _valid_source(preset["case"]["source"])
        ):
            raise ValueError(f"{key}: invalid citation or clinical example")
    return presets
