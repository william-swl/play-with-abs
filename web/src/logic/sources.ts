export const sources = {
  cdr: [
    "IMGT",
    "https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html",
  ],
  fr: [
    "IMGT",
    "https://www.imgt.org/IMGTScientificChart/Numbering/IMGTIGVLsuperfamily.html",
  ],
  ss: ["PDB 1HZH", "https://www.rcsb.org/structure/1HZH"],
  fcrn: ["Shields 2001", "https://doi.org/10.1074/jbc.M009483200"],
  fcgr: ["Shields 2001", "https://doi.org/10.1074/jbc.M009483200"],
  c1q: ["Idusogie 2000", "https://doi.org/10.4049/jimmunol.164.8.4178"],
  diff: [
    "UniProt",
    "https://www.uniprot.org/uniprotkb?query=%28accession%3AP01857%20OR%20accession%3AP01859%20OR%20accession%3AP01860%20OR%20accession%3AP01861%29",
  ],
  glycan: [
    "Vidarsson 2014",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/",
  ],
} as const;

export const isoformSource = [
  "Wypych 2008",
  "https://doi.org/10.1074/jbc.M709987200",
] as const;

export const subclassReferences = ["P01857", "P01859", "P01860", "P01861"].map(
  (accession) => ({
    accession,
    url: `https://www.uniprot.org/uniprotkb/${accession}/entry`,
  }),
);
