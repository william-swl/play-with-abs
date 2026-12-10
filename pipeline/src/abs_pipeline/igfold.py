"""The deposited 1HZH sheet faces, and the canonical IMGT fold diagram used as a legend."""

from .chains import load

# Sheet IDs from 1HZH _struct_sheet_range, grouped by face for the canonical H/L pair.
# Some deposits split a strand or sheet into separate ranges, e.g. sheets A and C of VH.
FACES = {
    "VH": ("H", ("A", "C"), ("B",), "41"),
    "VL": ("L", ("R",), ("S",), "41"),
    "CH1": ("H", ("D",), ("E",), 158),
    "CH2": ("H", ("F",), ("G",), 277),
    "CH3": ("H", ("H",), ("I",), 381),
    "CL": ("L", ("T",), ("U",), 148),
}
TOPOLOGY = {
    "v": {"count": 9, "faces": [["A", "B", "E", "D"], ["A′", "G", "F", "C", "C′", "C″"]]},
    "c1": {"count": 7, "faces": [["A", "B", "E", "D"], ["G", "F", "C"]]},
}


def fold_domains(chains, place) -> dict:
    sheets = {sheet.name: sheet.strands for sheet in load("1HZH").sheets}
    items = {}
    for domain, (chain, face_a, face_b, trp_number) in FACES.items():
        records = [r for r in chains[chain] if r["domain"] == domain]
        label_by_author = {r["res"].seqid: r["n"] for r in records}
        residues = {r["n"]: r["res"] for r in records}
        faces = []
        for ids in (face_a, face_b):
            ranges = {
                (
                    label_by_author[strand.start.res_id.seqid],
                    label_by_author[strand.end.res_id.seqid],
                )
                for name in ids
                for strand in sheets[name]
                if strand.start.chain_name == strand.end.chain_name == chain
                and strand.start.res_id.seqid in label_by_author
                and strand.end.res_id.seqid in label_by_author
            }
            if not ranges:
                raise ValueError(f"Missing reference sheet in {domain}")
            faces.append(sorted(ranges))

        bridge = next(r for r in records if r["bond"] and r["bond"]["intra"])
        pair = [bridge["n"], bridge["bond"]["n"]]
        trp = next(r for r in records if trp_number in (r["eu"], r["imgt"]))
        if trp["res"].name != "TRP" or any(residues[n].name != "CYS" for n in pair):
            raise ValueError(f"Unexpected core anchors for {domain}")
        sulfur = [residues[n].find_atom("SG", "*").pos for n in pair]
        if not 1.8 <= sulfur[0].dist(sulfur[1]) <= 2.4:
            raise ValueError(f"Unexpected disulfide distance for {domain}")
        items[domain] = {
            "chain": chain,
            "kind": "v" if domain in ("VH", "VL") else "c1",
            "sheets": faces,
            "bond": pair,
            "bridge": [place(p) for p in sulfur],
            "trp": trp["n"],
        }
    return items
