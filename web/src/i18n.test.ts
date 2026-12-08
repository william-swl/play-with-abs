import { expect, test } from "vitest";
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
