"""Fit and annotate Fc binding partners. Rules and provenance: docs/complexes.md."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import NamedTuple

import gemmi

from .chains import annotate, entity_sequence, load

FIT_RANGE = range(236, 441)
CONTACT_DISTANCE = 4.5


@dataclass(frozen=True)
class Reference:
    pdb: str
    doi: str
    fc: tuple[str, str]
    partner: tuple[str, ...]
    landmarks: tuple[int, ...]
    anchor: int
    assembly: str | None = None
    # Branched chains of the partner that carry the mechanism, exported for display only.
    glycans: tuple[str, ...] = ()


REFERENCES = {
    "fcrn": Reference(
        "4N0U",
        "10.1074/jbc.M113.537563",
        ("E1", "E2"),
        ("A1", "B1"),
        (252, 254, 256, 310, 435),
        310,
        "1",
    ),
    "fcgr3a": Reference(
        "3SGJ",
        "10.1073/pnas.1108455108",
        ("A", "B"),
        ("C",),
        (234, 235, 236, 297, 329),
        234,
        # Chain F is the receptor Asn162 glycan that meets the Fc N297 glycan.
        glycans=("F",),
    ),
    "c1q": Reference(
        "6FCZ",
        "10.1126/science.aao4988",
        ("H", "K"),
        ("A", "B", "C"),
        (270, 322, 329, 331),
        329,
    ),
}


class FcFit(NamedTuple):
    rmsd: float
    count: int
    mapping: tuple[int, int]
    transform: gemmi.Transform


def ca(residue: gemmi.Residue) -> gemmi.Position:
    return residue.find_atom("CA", "*").pos


def fit_fc(
    target: list[dict[int, gemmi.Residue]],
    source: list[dict[int, gemmi.Residue]],
) -> FcFit:
    candidates = []
    for mapping in ((0, 1), (1, 0)):
        fixed, moving = [], []
        for ref, i in zip(target, mapping):
            for eu in FIT_RANGE:
                if eu not in ref or eu not in source[i]:
                    continue
                fixed.append(ca(ref[eu]))
                moving.append(ca(source[i][eu]))
        fit = gemmi.superpose_positions(fixed, moving)
        candidates.append(FcFit(fit.rmsd, len(fixed), mapping, fit.transform))
    best = min(candidates, key=lambda fit: round(fit.rmsd, 6))
    if best.count < 350 or best.rmsd > 3:
        raise ValueError(f"Unexpected Fc overlap: {best.count} Cα, RMSD {best.rmsd:.3f} Å")
    return best


def partner_structure(
    model: gemmi.Model,
    reference: Reference,
    extra: tuple[str, ...] = (),
) -> gemmi.Structure:
    """The named protein chains, plus any listed glycan chains, with author IDs preserved."""
    st = gemmi.Structure()
    st.name = reference.pdb
    selected = gemmi.Model(1)
    for name in (*reference.partner, *extra):
        chain = gemmi.Chain(name)
        residues = model[name].get_polymer() if name in reference.partner else model[name]
        for residue in residues:
            chain.add_residue(residue.clone())
        selected.add_chain(chain)
    st.add_model(selected)
    st.setup_entities()
    return st


def glycan_site(structure: gemmi.Structure, reference: Reference, chain: str) -> str:
    """The partner residue covalently linked to a listed glycan chain."""
    for connection in structure.connections:
        if connection.type != gemmi.ConnectionType.Covale:
            continue
        for protein, sugar in (
            (connection.partner1, connection.partner2),
            (connection.partner2, connection.partner1),
        ):
            if sugar.chain_name == chain and protein.chain_name in reference.partner:
                code = gemmi.find_tabulated_residue(protein.res_id.name).one_letter_code.upper()
                return f"{code}{protein.res_id.seqid.num}"
    raise ValueError(f"No partner residue is linked to glycan chain {chain}")


def interface_contacts(
    target: list[dict[int, gemmi.Residue]],
    source: list[dict[int, gemmi.Residue]],
    fit: FcFit,
    partner: gemmi.Model,
) -> list[dict]:
    """Measure protein heavy-atom contacts in the deposited complex."""
    search = gemmi.NeighborSearch(partner, gemmi.UnitCell(), CONTACT_DISTANCE).populate(False)
    contacts = []
    for chain, fixed, i in zip("HK", target, fit.mapping):
        for eu, observed in sorted(source[i].items()):
            if eu < 231 or eu not in fixed:
                continue
            closest = min(
                (
                    atom.pos.dist(mark.pos)
                    for atom in observed
                    for mark in search.find_atoms(atom.pos, radius=CONTACT_DISTANCE)
                ),
                default=float("inf"),
            )
            if closest <= CONTACT_DISTANCE:
                contacts.append({"chain": chain, "eu": eu, "distance": round(closest, 2)})
    return contacts


def overlay(
    reference: Reference,
    chains: dict[str, list[dict]],
    place: Callable[[gemmi.Position], list[float]],
) -> tuple[dict, gemmi.Structure]:
    target = [{r["eu"]: r["res"] for r in chains[c] if r["eu"] is not None} for c in "HK"]
    deposited = load(reference.pdb).clone()
    deposited.remove_hydrogens()
    deposited.remove_alternative_conformations()
    model = deposited[0]
    if reference.assembly:
        assembly = next(a for a in deposited.assemblies if a.name == reference.assembly)
        model = gemmi.make_assembly(assembly, model, gemmi.HowToNameCopiedChain.AddNumber)

    source = []
    for name in reference.fc:
        original = name[:-1] if reference.assembly else name
        annotated = annotate(model[name], entity_sequence(reference.pdb, original))
        source.append(
            {
                eu: res
                for eu, res in zip(annotated.eu, annotated.residues)
                if eu is not None and res.find_atom("CA", "*")
            }
        )
    fit = fit_fc(target, source)
    protein = partner_structure(model, reference)
    contacts = interface_contacts(target, source, fit, protein[0])
    partner = partner_structure(model, reference, reference.glycans)
    partner_ca = [
        gemmi.Position(*fit.transform.apply(ca(residue)))
        for chain in protein[0]
        for residue in chain
        if residue.find_atom("CA", "*")
    ]
    landmarks = []
    for eu in reference.landmarks:
        # Pick the closer member of the symmetric residue pair for the display.
        _, chain = min(
            (min(ca(fixed[eu]).dist(p) for p in partner_ca), chain)
            for chain, fixed in zip("HK", target)
            if eu in fixed
        )
        landmarks.append({"chain": chain, "eu": eu})

    points = [place(point) for point in partner_ca]
    points.extend(place(ca(r)) for fixed in target for eu, r in fixed.items() if eu >= 231)
    points.extend(
        place(gemmi.Position(*fit.transform.apply(atom.pos)))
        for name in reference.glycans
        for residue in model[name]
        for atom in residue
    )
    center = [round(sum(axis) / len(points), 3) for axis in zip(*points)]
    radius = max(gemmi.Position(*point).dist(gemmi.Position(*center)) for point in points)
    for chain in partner[0]:
        for residue in chain:
            for atom in residue:
                atom.pos = gemmi.Position(*place(gemmi.Position(*fit.transform.apply(atom.pos))))
    sugars = []
    for name in reference.glycans:
        atoms = [
            (atom.pos.x, atom.pos.y, atom.pos.z) for residue in partner[0][name] for atom in residue
        ]
        sugars.append(
            {
                "chain": name,
                "site": glycan_site(deposited, reference, name),
                "at": [round(sum(axis) / len(atoms), 1) for axis in zip(*atoms)],
            }
        )
    return {
        "pdb": reference.pdb,
        "paper": f"https://doi.org/{reference.doi}",
        "rmsd": round(fit.rmsd, 2),
        "count": fit.count,
        "contacts": contacts,
        "landmarks": landmarks,
        "anchor": reference.anchor,
        "center": center,
        "radius": round(radius + 4, 2),
        **({"sugars": sugars} if sugars else {}),
    }, partner
