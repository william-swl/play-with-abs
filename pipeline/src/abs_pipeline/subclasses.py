"""Hinge sequences of IgG1-4 and the constant-region positions where they differ."""

from . import refs
from .chains import heavy_domain

SUBS = list(refs.SUBCLASS_UNIPROT)
ALLOTYPE_REM = {214: "R", 356: "E", 358: "M"}  # IgG1 REM, compared with the KDL reference


def hinges_and_differences() -> tuple[dict[str, str], list[dict]]:
    """Hinge per subclass, and the EU positions (hinge excluded) that are not identical."""
    hinge, by_eu = {}, {}
    for sub in SUBS:
        seq = refs.read_fasta(refs.SUBCLASS_UNIPROT[sub])
        # first residue of CH2 (EU 231); IgG2 has no EU 236, so it has one residue fewer before P238
        ch2 = seq.index(refs.FC_ANCHOR) - 7 + (1 if sub == "IgG2" else 0)
        hinge[sub] = seq[refs.CH1_LEN : ch2]
        numbers = [e for e in range(231, 448) if not (sub == "IgG2" and e == 236)]
        fc = seq[ch2 : ch2 + len(numbers) - 2] + "GK"  # secreted C terminus
        ch1 = {refs.CH1_START_EU + i: aa for i, aa in enumerate(seq[: refs.CH1_LEN])}
        by_eu[sub] = {**ch1, **dict(zip(numbers, fc))}
    rows = [by_eu[s] for s in SUBS] + [{**by_eu["IgG1"], **ALLOTYPE_REM}]
    differences = [
        {"eu": e, "d": heavy_domain(e), "aa": [row.get(e, "-") for row in rows]}
        for e in range(refs.CH1_START_EU, refs.FC_END_EU + 1)
        if len({row.get(e, "-") for row in rows}) > 1
    ]
    return hinge, differences


def inter_heavy_bonds(hinge: dict[str, str]) -> dict[str, int]:
    """Reference form; the first hinge cysteine of IgG1 (EU 220) binds the light chain."""
    return {sub: sequence.count("C") - (sub == "IgG1") for sub, sequence in hinge.items()}
