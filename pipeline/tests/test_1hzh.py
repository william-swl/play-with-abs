"""Known-answer tests for 1HZH. Documented in docs/structures.md."""

import pytest

from abs_pipeline import refs
from abs_pipeline.chains import chain_of, entity_sequence, load


def test_resolution():
    assert load("1HZH").resolution == pytest.approx(2.7, abs=0.005)


def test_numbering_known_answers():
    """.specs/roadmap.md §4: H:314 = EU N297; H:114 = EU A118."""
    a = chain_of("1HZH", "H")
    by_auth = {r.seqid.num: (r.name, e) for r, e in zip(a.residues, a.eu)}
    assert by_auth[314] == ("ASN", 297)
    assert by_auth[114] == ("ALA", 118)
    assert by_auth[113][1] is None  # last VH residue has no EU number


@pytest.mark.parametrize("chain", ["H", "K"])
def test_constant_region_differs_from_uniprot_only_at_eu_215(chain):
    seq = entity_sequence("1HZH", chain)
    start = seq.index("ASTKGPSVFPL")  # EU 118
    uniprot = refs.read_fasta(refs.SUBCLASS_UNIPROT["IgG1"])
    constant = seq[start:]
    # UniProt's canonical P01857 is the membrane isoform; secreted IgG1 ends at EU 447 with ...PGK
    uniprot = uniprot[: 446 - 118] + "GK"
    assert len(constant) == len(uniprot)
    diffs = [(118 + i, u, s) for i, (u, s) in enumerate(zip(uniprot, constant)) if u != s]
    assert diffs == [(215, "V", "A")]
    assert chain_of("1HZH", chain).subclass == "IgG1"


def test_allotype_is_kdl():
    a = chain_of("1HZH", "H")
    by_eu = {e: r.name for r, e in zip(a.residues, a.eu)}
    assert [by_eu[e] for e in (214, 356, 358)] == ["LYS", "ASP", "LEU"]


def test_missing_residues():
    full = len(entity_sequence("1HZH", "H"))
    h, k = chain_of("1HZH", "H"), chain_of("1HZH", "K")
    assert len(h.residues) == full  # H is complete
    eus = [e for e in k.eu if e is not None]
    assert eus[-1] == 444
    assert set(range(118, 445)) - set(eus) == set(range(132, 139)) | set(range(223, 226))
    assert sum(d == "VH" for d in k.domain) == sum(d == "VH" for d in h.domain)


@pytest.mark.parametrize("heavy,light", [("H", "L"), ("K", "M")])
def test_heavy_light_disulfide(heavy, light):
    sg = [
        next(r for r, e in zip(a.residues, a.eu) if e == eu).find_atom("SG", "*").pos
        for a, eu in ((chain_of("1HZH", heavy), 220), (chain_of("1HZH", light), 214))
    ]
    assert sg[0].dist(sg[1]) < 2.3


def test_one_of_two_glycans_has_fucose():
    sugars = {"NAG", "BMA", "MAN", "GAL", "FUC", "FUL"}
    glycans = [
        [r.name for r in c if r.name in sugars]
        for c in load("1HZH")[0]
        if any(r.name in sugars for r in c)
    ]
    assert len(glycans) == 2
    assert sorted(any(n in ("FUC", "FUL") for n in g) for g in glycans) == [False, True]


def test_which_heavy_chain_carries_which_glycan():
    # web/src/viewer/viewer.ts keeps glycan A opaque with heavy chain H while other chains are faded
    model = load("1HZH")[0]
    asn = {c: next(r for r in model[c] if r.label_seq == 307) for c in "HK"}
    for sugar, heavy in (("A", "H"), ("B", "K")):
        c1 = model[sugar][0].find_atom("C1", "*").pos
        nearest = min("HK", key=lambda c: c1.dist(asn[c].find_atom("ND2", "*").pos))
        assert nearest == heavy
