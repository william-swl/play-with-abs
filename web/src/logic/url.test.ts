import { expect, test } from "vitest";
import { chains } from "../data/types";
import { decodeView, encodeView } from "./url";

test("share links use residue numbers and preserve a light-chain cartoon", () => {
  const view = decodeView("?chain=L&pos=135&rep=cartoon");
  expect(view).toMatchObject({ chain: "L", pos: 134, rep: "cartoon" });
  const params = encodeView(view, "?other=1");
  expect(params.get("pos")).toBe("135");
  expect(params.get("other")).toBe("1");
  expect(decodeView(params.toString())).toEqual(view);
});

test("invalid fields fall back independently", () => {
  expect(decodeView("?chain=X&pos=abc&rep=ribbon")).toMatchObject({
    chain: "H",
    pos: chains.H.length - 1,
    rep: "line",
  });
  expect(decodeView("?chain=L&pos=9999&rep=surface")).toMatchObject({
    chain: "L",
    pos: chains.L.length - 1,
    rep: "surface",
  });
});

test("subclass, selection and both variants round-trip independently", () => {
  const view = decodeView("?sub=IgG4&sel=CL&iso=AB&arms=half");
  expect(view).toMatchObject({
    sub: "IgG4",
    sel: "CL",
    iso: "AB",
    arms: "half",
  });
  expect(decodeView(encodeView(view).toString())).toEqual(view);
  expect(decodeView("?sub=IgG5&sel=foo&iso=C&arms=x")).toMatchObject({
    sub: "IgG1",
    sel: null,
    iso: "A",
    arms: "own",
  });
});

test("shares only EU selections that exist in the difference alignment", () => {
  const view = decodeView("?sub=IgG4&chain=H&pos=419&sel=eu409");
  expect(view.sel).toBe("eu409");
  expect(decodeView(encodeView(view).toString())).toEqual(view);
  expect(decodeView("?sel=eu100").sel).toBeNull();
  expect(decodeView("?sel=eu0409").sel).toBeNull();
});

test("ignores jump selections that do not belong to the restored residue", () => {
  expect(decodeView("?chain=H&pos=307&sel=jump-fcrn").sel).toBeNull();
  expect(decodeView("?chain=H&pos=307&sel=jump-example").sel).toBeNull();
  expect(decodeView("?chain=H&pos=9999&sel=jump-residue").sel).toBeNull();
  expect(decodeView("?chain=H&pos=320&sel=jump-fcrn").sel).toBe("jump-fcrn");
});
