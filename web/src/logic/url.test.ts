import { expect, test } from "vitest";
import { chains } from "../data/types";
import { decodeView, encodeView } from "./url";

test("share links use residue numbers and preserve a light-chain cartoon", () => {
  const view = decodeView("?chain=L&pos=135&rep=cartoon");
  expect(view).toEqual({ chain: "L", pos: 134, rep: "cartoon" });
  const params = encodeView(view, "?other=1");
  expect(params.get("pos")).toBe("135");
  expect(params.get("other")).toBe("1");
  expect(decodeView(params.toString())).toEqual(view);
});

test("invalid fields fall back independently", () => {
  expect(decodeView("?chain=X&pos=abc&rep=ribbon")).toEqual({
    chain: "H",
    pos: chains.H.length - 1,
    rep: "line",
  });
  expect(decodeView("?chain=L&pos=9999&rep=surface")).toEqual({
    chain: "L",
    pos: chains.L.length - 1,
    rep: "surface",
  });
});
