"""Annotate the polymer chains of an antibody structure: EU number, domain, chain type.

Anchors (conserved motifs) locate the constant regions; everything else follows by counting.
Author residue numbers are never used for numbering because they carry insertion codes and
differ between depositions.
"""

from dataclasses import dataclass
from functools import cache

import gemmi

from . import refs
from .fetch import RAW_DIR

# Anchors sit a few residues inside each constant domain, so a domain whose first residues are
# unobserved is still found. `*_OFFSET` is the number of residues between the domain start and the
# anchor in the entity sequence.
CH1_ANCHOR = "PSVFPL"  # P123-L128 of CH1 in IgG1-4; CH1 starts 5 residues earlier (A118)
CH1_OFFSET = 5
KAPPA_ANCHOR = "PSVFIFPPSDEQ"  # P113; Ckappa starts 5 residues earlier (R108)
KAPPA_OFFSET = 5
KAPPA_EU_START = 108


@dataclass
class Annotated:
    chain: gemmi.Chain
    kind: str  # "heavy" | "kappa"
    subclass: str | None  # IgG1..IgG4 for heavy chains
    residues: list[gemmi.Residue]
    eu: list[int | None]  # EU number per residue (None if not numbered)
    domain: list[str]  # VH VL CH1 hinge CH2 CH3 CL


def _heavy_domain(eu: int) -> str:
    if eu < 118:
        return "VH"
    if eu <= 215:
        return "CH1"
    if eu <= 230:
        return "hinge"
    return "CH2" if eu <= 340 else "CH3"


def _classify_subclass(seq: str, eu: list[int | None]) -> str:
    """Pick the subclass whose UniProt reference has the most identities over the numbered residues."""
    best, best_score = "", -1
    for sub in refs.SUBCLASS_UNIPROT:
        ref = refs.heavy_reference(sub)
        score = sum(1 for aa, n in zip(seq, eu) if n is not None and ref.get(n) == aa)
        if score > best_score:
            best, best_score = sub, score
    return best


def _number_heavy(seq: str) -> tuple[str, list[int | None], list[str]]:
    """Subclass, EU number and domain for every position of the full entity sequence."""
    n = len(seq)
    ch1, fc = seq.find(CH1_ANCHOR), seq.find(refs.FC_ANCHOR)
    ch1_start = ch1 - CH1_OFFSET if ch1 >= 0 else None
    eu: list[int | None] = [None] * n
    for i in range(n):
        if ch1_start is not None and 0 <= i - ch1_start < refs.CH1_LEN:
            eu[i] = refs.CH1_START_EU + i - ch1_start
        if fc >= 0 and i >= fc:
            eu[i] = refs.FC_ANCHOR_EU + i - fc
    subclass = _classify_subclass(seq, eu)
    for i in range(n):
        if fc >= 0 and i < fc:
            diff = i - fc
            num = refs.FC_ANCHOR_EU + diff - (1 if subclass == "IgG2" and diff <= -2 else 0)
            if (
                num >= 231
                and (num >= 238 or num in refs.LOWER_HINGE_EU[subclass])
                or subclass == "IgG1"
                and 216 <= num < 231
            ):
                eu[i] = num
        elif ch1_start is not None and eu[i] is None and subclass == "IgG1" and i > ch1_start:
            num = refs.CH1_START_EU + i - ch1_start
            if num <= 230:
                eu[i] = num
    domain = []
    for i in range(n):
        if ch1_start is not None and i < ch1_start:
            domain.append("VH")
        elif eu[i] is not None:
            domain.append(_heavy_domain(eu[i]))
        else:
            domain.append("hinge")
    return subclass, eu, domain


def annotate(chain: gemmi.Chain, full_sequence: str) -> Annotated:
    """EU numbers and domains of the modelled residues.

    Numbering is done on the full entity sequence (`full_sequence`, one-letter code, including
    residues without coordinates) and mapped back by `label_seq`. Unobserved residues therefore
    leave gaps and cannot change how a chain is classified.
    """
    residues = list(chain.get_polymer())
    idx = [r.label_seq - 1 for r in residues]  # 0-based index into the full sequence
    seq = full_sequence

    if seq.find(CH1_ANCHOR) >= 0 or seq.find(refs.FC_ANCHOR) >= 0:
        subclass, eu_full, dom_full = _number_heavy(seq)
        return Annotated(
            chain,
            "heavy",
            subclass,
            residues,
            [eu_full[i] for i in idx],
            [dom_full[i] for i in idx],
        )

    kappa = seq.find(KAPPA_ANCHOR)
    if kappa >= 0:
        start = kappa - KAPPA_OFFSET
        eu = [KAPPA_EU_START + i - start if i >= start else None for i in idx]
        domain = ["CL" if i >= start else "VL" for i in idx]
        return Annotated(chain, "kappa", None, residues, eu, domain)

    raise ValueError(f"chain {chain.name}: no constant-region anchor found")


@cache
def load(pdb: str) -> gemmi.Structure:
    st = gemmi.read_structure(str(RAW_DIR / f"{pdb}.cif.gz"))
    st.setup_entities()
    return st


def entity_sequence(pdb: str, chain: str) -> str:
    """Full sequence of a chain's entity, including residues without coordinates."""
    st = load(pdb)
    entity = st.get_entity_of(st[0][chain].get_polymer())
    return gemmi.one_letter_code(entity.full_sequence)


def chain_of(pdb: str, chain: str) -> Annotated:
    return annotate(load(pdb)[0][chain], entity_sequence(pdb, chain))
