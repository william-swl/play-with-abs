"""Known answers for docs/features.md."""

from itertools import groupby

import pytest

from abs_pipeline.chains import load
from abs_pipeline.features import all_chains, cdr_of


@pytest.fixture(scope="module")
def chains():
    return all_chains()


def one(records, number):
    return next(r["res"].name for r in records if r["imgt"] == number)


@pytest.mark.parametrize("chain", "HKLM")
def test_imgt_conserved_positions(chains, chain):
    r = chains[chain]
    assert [one(r, n) for n in ("23", "41", "104")] == ["CYS", "TRP", "CYS"]
    assert one(r, "118") == ("TRP" if chain in "HK" else "PHE")


def test_numbering_system_follows_domain(chains):
    for records in chains.values():
        for r in records:
            variable = r["domain"] in ("VH", "VL")
            assert (r["imgt"] is not None) == variable
            assert (r["eu"] is None) == variable


@pytest.mark.parametrize("chain", "HL")
def test_each_cdr_is_one_run(chains, chain):
    runs = [k for k, _ in groupby(r["cdr"] for r in chains[chain]) if k]
    assert runs == ["CDR1", "CDR2", "CDR3"]
    assert [cdr_of(n) for n in ("26", "27", "38", "39", "111A", "118")] == [
        None,
        "CDR1",
        "CDR1",
        None,
        "CDR3",
        None,
    ]


def test_functional_sites(chains):
    h = {r["eu"]: r for r in chains["H"] if r["eu"]}
    assert (h[253]["res"].name, h[310]["res"].name, h[435]["res"].name) == ("ILE", "HIS", "HIS")
    assert (h[270]["res"].name, h[322]["res"].name) == ("ASP", "LYS")
    assert h[329]["sites"] == ["fcgr", "c1q"]
    assert h[297]["sites"] == ["glycan"]
    assert not any(r["sites"] for r in chains["L"])


def test_bonds_are_cysteines_and_cover_the_structure(chains):
    ours = set()
    for name, records in chains.items():
        by_n = {r["n"]: r for r in records}
        for n, r in by_n.items():
            if r["bond"]:
                partner = next(x for x in chains[r["bond"]["chain"]] if x["n"] == r["bond"]["n"])
                assert r["res"].name == partner["res"].name == "CYS"
                ours.add(frozenset({(name, n), (r["bond"]["chain"], partner["n"])}))
    st = load("1HZH")
    recorded = {
        frozenset(
            (p.chain_name, st[0].find_cra(p).residue.label_seq) for p in (c.partner1, c.partner2)
        )
        for c in st.connections
        if c.type.name == "Disulf"
    }
    assert recorded <= ours
    # The only bond we show that the file does not record is the second hinge bond, C229.
    extra = ours - recorded
    assert len(extra) == 1
    assert {r["eu"] for r in chains["H"] if r["n"] in {n for _, n in next(iter(extra))}} == {229}
