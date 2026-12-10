import { expect, test } from "vitest";
import { engineering, functions } from "./data/types";
import en from "./locales/en.json";
import zh from "./locales/zh.json";

function keys(value: object): string[] {
  return Object.entries(value)
    .flatMap(([key, child]) => [
      key,
      ...(child && typeof child === "object"
        ? keys(child).map((path) => `${key}.${path}`)
        : []),
    ])
    .sort();
}

test("English and Chinese translations have the same keys at every level", () => {
  expect(keys(zh)).toEqual(keys(en));
});

test("every function row has its own label in both languages", () => {
  const keys = functions.map(({ key }) => key).sort();
  expect(Object.keys(en.functionRows).sort()).toEqual(keys);
  expect(Object.keys(zh.functionRows).sort()).toEqual(keys);
});

test("every exported engineering preset has both language resources", () => {
  const ids = Object.keys(engineering).sort();
  expect(Object.keys(en.engineering.presets).sort()).toEqual(ids);
  expect(Object.keys(zh.engineering.presets).sort()).toEqual(ids);
});
