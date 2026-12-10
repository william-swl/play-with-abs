import { isoformSource, sources } from "./sources";

const review = sources.glycan;
export const glossarySources = {
  fab: review,
  fc: review,
  cdr: sources.cdr,
  fr: sources.fr,
  adcc: review,
  cdc: review,
  fcrn: review,
  fcgr: review,
  c1q: review,
  allotype: review,
  glycosylation: review,
  disulfideIsomer: isoformSource,
  fabArmExchange: review,
} as const;

export type TermKey = keyof typeof glossarySources;

const aliases: Record<TermKey, readonly string[]> = {
  fab: ["Fab"],
  fc: ["Fc"],
  cdr: ["CDR", "CDRs"],
  fr: ["FR", "FR1", "FR2", "FR3", "FR4", "framework region", "框架区"],
  adcc: ["ADCC"],
  cdc: ["CDC"],
  fcrn: ["FcRn"],
  fcgr: [
    "Fcγ receptor",
    "Fcγ receptors",
    "FcγR",
    "Fcγ 受体",
    "FcγRI",
    "FcγRIIa",
    "FcγRIIb/c",
    "FcγRIIIa",
  ],
  c1q: ["C1q"],
  allotype: ["allotype", "allotypes", "同种异型"],
  glycosylation: ["glycosylation", "糖基化"],
  disulfideIsomer: ["disulfide isomer", "disulfide isomers", "二硫键异构体"],
  fabArmExchange: [
    "Fab-arm exchange",
    "Fab arm exchange",
    "Fab 臂交换",
    "换臂",
  ],
};

const lookup = new Map(
  (Object.keys(aliases) as TermKey[]).flatMap((key) =>
    aliases[key].map((spelling) => [spelling.toLowerCase(), key] as const),
  ),
);
const letters = "[\\p{Script=Latin}\\p{Script=Greek}\\d]";
const words = [...lookup.keys()]
  .sort((a, b) => b.length - a.length)
  .map((word) =>
    /\p{Script=Han}/u.test(word)
      ? word
      : `(?<!${letters})${word}(?!${letters})`,
  );
const pattern = new RegExp(words.join("|"), "giu");

export function glossaryParts(
  text: string,
): { text: string; term?: TermKey }[] {
  const result: { text: string; term?: TermKey }[] = [];
  let offset = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > offset)
      result.push({ text: text.slice(offset, match.index) });
    result.push({ text: match[0], term: lookup.get(match[0].toLowerCase()) });
    offset = match.index + match[0].length;
  }
  if (offset < text.length) result.push({ text: text.slice(offset) });
  return result;
}
