import { readFileSync } from "node:fs";
import { displayable, parse, wcagContrast } from "culori";
import { expect, test } from "vitest";

const css = readFileSync(
  new URL("../../.specs/prototype/tokens.css", import.meta.url),
  "utf8",
);
const pairs = ["ink", "ink-2", "muted"].flatMap((text) =>
  ["paper", "paper-2", "paper-3"].map((background) => [text, background]),
);
pairs.push(["accent", "paper"]);
pairs.push(["ink", "cool-soft"]);
pairs.push(
  ["accent-ink", "accent"],
  ["ink", "accent-soft"],
  ["ink-2", "accent-soft"],
);

function colors(selector: string) {
  const tokens = new Map<string, string>();
  for (const [, rule, declarations] of css.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
    if (rule.replace(/\/\*[\s\S]*?\*\//g, "").trim() !== selector) continue;
    for (const [, name, value] of declarations.matchAll(
      /--color-([\w-]+):\s*([^;]+);/g,
    )) {
      tokens.set(name, value.trim());
    }
  }
  return tokens;
}

const dark = colors(":root");
const light = new Map([...dark, ...colors(':root[data-mode="light"]')]);

test.each([
  { mode: "dark", tokens: dark },
  { mode: "light", tokens: light },
])("$mode text color tokens meet WCAG AA", ({ mode, tokens }) => {
  for (const [text, background] of pairs) {
    const foregroundColor = parse(tokens.get(text) ?? "");
    const backgroundColor = parse(tokens.get(background) ?? "");
    expect(foregroundColor, text).toBeDefined();
    expect(backgroundColor, background).toBeDefined();
    expect(
      wcagContrast(foregroundColor!, backgroundColor!),
      `${mode}: ${text} on ${background}`,
    ).toBeGreaterThanOrEqual(4.5);
  }
  const framework = tokens.get("fr")!;
  for (const background of ["paper", "paper-2", "accent-soft"]) {
    expect(
      wcagContrast(framework, tokens.get(background)!),
    ).toBeGreaterThanOrEqual(3);
  }
});

test.each([
  { mode: "dark", tokens: dark, geometry: "3d-unlit" },
  { mode: "light", tokens: light, geometry: "3d-n" },
])(
  "$mode cursor is displayable and contrasts with the scene",
  ({ tokens, geometry }) => {
    const cursor = parse(tokens.get("3d-cursor") ?? "");
    expect(cursor).toBeDefined();
    expect(displayable(cursor!)).toBe(true);
    for (const background of ["paper", geometry]) {
      expect(
        wcagContrast(cursor!, tokens.get(background)!),
        background,
      ).toBeGreaterThanOrEqual(3);
    }
  },
);

test.each([dark, light])(
  "partner swatches contrast with the viewer background",
  (tokens) => {
    for (const color of ["n", "fcrn"]) {
      expect(
        wcagContrast(tokens.get(color)!, tokens.get("paper")!),
      ).toBeGreaterThanOrEqual(3);
    }
  },
);
