"""UniProt constant-region references, keyed by EU number.

EU numbering of the constant regions used here (Edelman 1969; IMGT "EU" columns):

- CH1: 118-215, 98 residues, contiguous in IgG1-4.
- Hinge: 216-230 (IgG1 only is used; other subclasses have different hinge lengths).
- CH2: 231-340, CH3: 341-447. IgG2 has no residue at EU 236.
"""

from pathlib import Path

REF_DIR = Path(__file__).resolve().parents[3] / "data" / "ref"

SUBCLASS_UNIPROT = {"IgG1": "P01857", "IgG2": "P01859", "IgG3": "P01860", "IgG4": "P01861"}

CH1_START_EU = 118
CH1_LEN = 98
FC_ANCHOR = "PSVFLFPPKPKD"  # starts at EU 238 (P238) in IgG1-4
FC_ANCHOR_EU = 238
FC_END_EU = 447
# EU numbers of the residues before P238 in the CH2 N-terminus (APELLGG...). IgG2 lacks 236.
LOWER_HINGE_EU = {
    "IgG1": [231, 232, 233, 234, 235, 236, 237],
    "IgG2": [231, 232, 233, 234, 235, 237],
    "IgG3": [231, 232, 233, 234, 235, 236, 237],
    "IgG4": [231, 232, 233, 234, 235, 236, 237],
}


def read_fasta(accession: str) -> str:
    lines = (REF_DIR / f"{accession}.fasta").read_text().splitlines()
    return "".join(line.strip() for line in lines if not line.startswith(">"))


def heavy_reference(subclass: str) -> dict[int, str]:
    """EU number -> amino acid for CH1 (118-215) and CH2-CH3 from P238 to K447."""
    seq = read_fasta(SUBCLASS_UNIPROT[subclass])
    ref = {CH1_START_EU + i: aa for i, aa in enumerate(seq[:CH1_LEN])}
    start = seq.index(FC_ANCHOR)
    for i, aa in enumerate(seq[start:]):
        if FC_ANCHOR_EU + i <= FC_END_EU:
            ref[FC_ANCHOR_EU + i] = aa
    # UniProt's canonical sequence is the membrane-bound isoform; secreted IgG ends ...SLSLS[PL]GK.
    ref[FC_END_EU - 1], ref[FC_END_EU] = "G", "K"
    return ref
