"""Per-residue numbering and the sites the viewer points out. Rules and sources: docs/features.md."""

import json

from .chains import chain_of
from .imgt import OUT as IMGT_FILE

CDR = {"CDR1": (27, 38), "CDR2": (56, 65), "CDR3": (105, 117)}  # IMGT definition

# Reference letters from human framework examples, indexed by IMGT position.
# A dot keeps a variable letter hidden. See docs/features.md for the examples and sources.
FRAMEWORK = {
    "VH": {
        "vhStart": (1, "..QL"),
        "cys23": (23, "C"),
        "vhW41": (41, "W.RQ"),
        "vhCdr2": (50, "LEW.."),
        "hydrophobic89": (89, "L"),
        "cys104": (102, "YYC"),
        "vhJ": (118, "WG.GT"),
        "vhEnd": (125, "TVSS"),
    },
    "VL": {  # Vκ, the light-chain class represented by the structure
        "vlStart": (1, "....TQSP"),
        "cys23": (23, "C"),
        "vlW41": (41, "WYQQ"),
        "vlCdr2": (52, "L.IY"),
        "vlFr3": (75, "RFSGSG"),
        "hydrophobic89": (89, "L"),
        "cys104": (102, "YYC"),
        "vlJ": (118, "FG.GT"),
        "vlEnd": (123, "K.EIK"),
    },
}
FRAMEWORK_POSITIONS = {
    domain: {
        str(start + offset): (letter if letter != "." else None, motif)
        for motif, (start, letters) in motifs.items()
        for offset, letter in enumerate(letters)
    }
    for domain, motifs in FRAMEWORK.items()
}

SITES = {  # human IgG1, EU numbering, heavy chain only
    "fcrn": (253, 254, 310, 435, 436),
    "fcgr": (234, 235, 236, 237, 265, 327, 329),
    "c1q": (270, 322, 329, 331),
    "glycan": (297,),
}

# (numbering, position) -> (partner chain role, numbering, position)
BONDS = {
    "heavy": {
        ("imgt", "23"): ("same", "imgt", "104"),
        ("eu", 144): ("same", "eu", 200),
        ("eu", 220): ("light", "eu", 214),
        ("eu", 226): ("heavy", "eu", 226),
        ("eu", 229): ("heavy", "eu", 229),
        ("eu", 261): ("same", "eu", 321),
        ("eu", 367): ("same", "eu", 425),
    },
    "kappa": {
        ("imgt", "23"): ("same", "imgt", "104"),
        ("eu", 134): ("same", "eu", 194),
        ("eu", 214): ("heavy", "eu", 220),
    },
}
PARTNERS = {
    "H": {"heavy": "K", "light": "L"},
    "K": {"heavy": "H", "light": "M"},
    "L": {"heavy": "H"},
    "M": {"heavy": "K"},
}


def cdr_of(imgt: str | None) -> str | None:
    if imgt is None:
        return None
    n = int(imgt.rstrip("ABCDEFGHIJ"))
    return next((name for name, (a, b) in CDR.items() if a <= n <= b), None)


def annotate_features(chain: str) -> list[dict]:
    """One record per modelled residue of a 1HZH chain."""
    ann = chain_of("1HZH", chain)
    imgt = json.loads(IMGT_FILE.read_text())[chain]
    out = []
    for res, eu, domain in zip(ann.residues, ann.eu, ann.domain):
        variable = domain in ("VH", "VL")
        pos = imgt.get(str(res.label_seq)) if variable else None
        fr, motif = FRAMEWORK_POSITIONS.get(domain, {}).get(pos, (None, None))
        out.append(
            {
                "res": res,
                "n": res.label_seq,
                "domain": domain,
                "eu": None if variable else eu,
                "imgt": pos,
                "cdr": cdr_of(pos),
                "fr": fr,
                "motif": motif,
                "sites": [k for k, v in SITES.items() if ann.kind == "heavy" and eu in v],
                "bond": None,
            }
        )
    return out


def with_bonds(chains: dict[str, list[dict]]) -> dict[str, list[dict]]:
    """Attach to each bonding cysteine its partner: chain, residue and number."""

    def find(chain: str, system: str, position) -> dict:
        return next(r for r in chains[chain] if r[system] == position and _in(r, system))

    def _in(r: dict, system: str) -> bool:
        return system == "imgt" or r["domain"] not in ("VH", "VL")

    for name, records in chains.items():
        kind = "heavy" if name in "HK" else "kappa"
        for (system, position), (role, psys, ppos) in BONDS[kind].items():
            here = next((r for r in records if r[system] == position), None)
            if here is None:  # unobserved in this chain (K lacks EU 223-225)
                continue
            other = name if role == "same" else PARTNERS[name][role]
            there = find(other, psys, ppos)
            here["bond"] = {
                "chain": other,
                "n": there["n"],
                "label": f"{psys.upper()} {ppos}",
                "intra": role == "same",
            }
    return chains


def all_chains() -> dict[str, list[dict]]:
    return with_bonds({c: annotate_features(c) for c in "HKLM"})
