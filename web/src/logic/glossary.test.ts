import { expect, test } from "vitest";
import en from "../locales/en.json";
import zh from "../locales/zh.json";
import { glossaryParts, glossarySources } from "./glossary";

test("each term has a definition in both languages and an HTTPS source", () => {
  const keys = Object.keys(glossarySources).sort();
  expect(Object.keys(en.glossary.terms).sort()).toEqual(keys);
  expect(Object.keys(zh.glossary.terms).sort()).toEqual(keys);
  for (const [key, [citation, url]] of Object.entries(glossarySources)) {
    const term = key as keyof typeof en.glossary.terms;
    for (const language of [en, zh]) {
      expect(language.glossary.terms[term].name.trim()).not.toBe("");
      expect(language.glossary.terms[term].body.trim()).not.toBe("");
    }
    expect(citation.trim()).not.toBe("");
    expect(new URL(url).protocol).toBe("https:");
  }
});

test("preserves original wording, matches longest receptor names and skips substrings", () => {
  const text = "FcγRIIIa, Fc, FcRn and FcεRI activate different pathways.";
  const parts = glossaryParts(text);
  expect(parts.map(({ text }) => text).join("")).toBe(text);
  expect(parts.filter(({ term }) => term)).toEqual([
    { text: "FcγRIIIa", term: "fcgr" },
    { text: "Fc", term: "fc" },
    { text: "FcRn", term: "fcrn" },
  ]);
});

test("recognizes Chinese aliases and English plurals", () => {
  const parts = glossaryParts(
    "同种异型、二硫键异构体、Fab 臂交换；FR3 supports CDRs.",
  );
  expect(parts.flatMap(({ term }) => (term ? [term] : []))).toEqual([
    "allotype",
    "disulfideIsomer",
    "fabArmExchange",
    "fr",
    "cdr",
  ]);
});
