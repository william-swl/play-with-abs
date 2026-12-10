"""Write the site's residue JSON and oriented mmCIF under web/.

uv run python -m abs_pipeline.export
"""

import json
from pathlib import Path

import gemmi

from . import refs
from .chains import load
from .complexes import REFERENCES, overlay
from .engineering import engineering_presets
from .features import all_chains
from .functions import function_rows
from .igfold import TOPOLOGY, fold_domains
from .numbering import kabat_cdr, read_kabat
from .subclasses import hinges_and_differences, inter_heavy_bonds

OUT_DIR = Path(__file__).resolve().parents[3] / "web"
DATA_PATH = OUT_DIR / "src" / "data" / "igg.json"
STRUCTURE_PATH = OUT_DIR / "public" / "igg1.cif"
PARTNERS_DIR = OUT_DIR / "public" / "partners"


def _mean(positions: list[gemmi.Position]) -> gemmi.Vec3:
    total = gemmi.Vec3(0, 0, 0)
    for p in positions:
        total += gemmi.Vec3(p.x, p.y, p.z)
    return total / len(positions)


def orientation(chains: dict[str, list[dict]]):
    """A rotation that puts the Fc at the bottom and the two Fab arms left and right."""

    def centre(names: str, domain: str) -> gemmi.Vec3:
        return _mean(
            [
                r["res"].find_atom("CA", "*").pos
                for c in names
                for r in chains[c]
                if r["domain"] == domain
            ]
        )

    origin = _mean([r["res"].find_atom("CA", "*").pos for c in chains.values() for r in c])
    left, right = centre("H", "VH"), centre("K", "VH")
    up = ((left + right) / 2 - centre("HK", "CH3")).normalized()
    across = right - left
    x = (across - up * across.dot(up)).normalized()
    z = x.cross(up)

    def apply(p: gemmi.Position) -> list[float]:
        v = gemmi.Vec3(p.x, p.y, p.z) - origin
        return [round(v.dot(axis), 3) for axis in (x, up, z)]

    return apply


def render_data() -> str:
    chains = all_chains()
    place = orientation(chains)
    kabat = read_kabat()
    out = {}
    for name, records in chains.items():
        out[name] = []
        for r in records:
            res = r["res"]
            variable = r["domain"] in ("VH", "VL")
            kabat_number = kabat["positions"][name].get(str(r["n"])) if variable else None
            item = {
                "n": r["n"],
                "d": r["domain"],
                "xyz": [round(v, 1) for v in place(res.find_atom("CA", "*").pos)],
                "eu": r["eu"],
                "imgt": r["imgt"],
                "kabat": kabat_number,
                "kabatCdr": kabat_cdr(name, kabat_number),
                # Variable-region letters come from the human framework reference only.
                "aa": None
                if variable
                else gemmi.find_tabulated_residue(res.name).one_letter_code.upper(),
                "fr": r["fr"],
                "motif": r["motif"],
                "cdr": r["cdr"],
                "sites": r["sites"],
                "bond": r["bond"],
            }
            out[name].append({k: v for k, v in item.items() if v not in (None, [])})
    hinge, differences = hinges_and_differences()
    hh_bonds = inter_heavy_bonds(hinge)
    functions = function_rows(hinge, hh_bonds)
    data = {
        "hinge": hinge,
        "hhBonds": hh_bonds,
        "diff": differences,
        "functions": functions,
        "chains": out,
        "cl": {"kappa": refs.read_fasta("P01834"), "lambda": refs.read_fasta("P0DOY2")},
        "engineering": engineering_presets(out, hinge, functions),
        "kabatCdrs": kabat["cdr"],
        "folds": fold_domains(chains, place),
        "foldTopology": TOPOLOGY,
        "partners": {key: overlay(ref, chains, place)[0] for key, ref in REFERENCES.items()},
    }
    return json.dumps(data, separators=(",", ":")) + "\n"


def render_structure() -> str:
    """The oriented 1HZH coordinates as mmCIF, without the deposition metadata."""
    place = orientation(all_chains())
    st = load("1HZH").clone()
    st.remove_waters()
    st.name = "IgG1"
    for chain in st[0]:
        for residue in chain:
            for atom in residue:
                atom.pos = gemmi.Position(*place(atom.pos))
    return encode_mmcif(st)


def encode_mmcif(st: gemmi.Structure) -> str:
    groups = gemmi.MmcifOutputGroups(False)
    for name in (
        "atoms",
        "entity",
        "entity_poly",
        "entity_poly_seq",
        "chem_comp",
        "struct_asym",
        "conn",
    ):
        setattr(groups, name, True)
    return st.make_mmcif_document(groups).as_string()


def render_partner(key: str) -> str:
    chains = all_chains()
    _, partner = overlay(REFERENCES[key], chains, orientation(chains))
    return encode_mmcif(partner)


if __name__ == "__main__":
    outputs = {
        DATA_PATH: render_data(),
        STRUCTURE_PATH: render_structure(),
        **{PARTNERS_DIR / f"{key}.cif": render_partner(key) for key in REFERENCES},
    }
    for path, content in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
