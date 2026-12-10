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

test("engineering shares restore compact links, reject invalid IDs and normalize a locked hinge", () => {
  const compact = decodeView("?eng=s228p&sub=IgG1&arms=swapped");
  expect(compact).toMatchObject({
    sub: "IgG4",
    chain: "H",
    sel: "hinge",
    arms: "own",
    eng: "s228p",
  });
  expect(chains.H[compact.pos].eu).toBe(228);
  expect(decodeView(encodeView(compact).toString())).toEqual(compact);

  const manual = decodeView(
    "?eng=ls&sub=IgG1&chain=L&sel=CL&pos=135&rep=surface",
  );
  expect(manual).toMatchObject({
    sub: "IgG1",
    chain: "L",
    sel: "CL",
    pos: 134,
    rep: "surface",
    eng: "ls",
  });
  expect(decodeView(encodeView(manual).toString())).toEqual(manual);
  const invalid = decodeView("?sub=IgG3&eng=__proto__");
  expect(invalid).toMatchObject({ sub: "IgG3", eng: null });
  expect(encodeView(invalid, "?eng=__proto__").has("eng")).toBe(false);
});

test("shares a domain fold and numbering preferences and validates invalid or competing modes", () => {
  const fold = decodeView("?fold=VL&num=both&rep=surface");
  expect(fold).toMatchObject({
    fold: "VL",
    chain: "L",
    sel: "VL",
    num: "both",
    rep: "cartoon",
  });
  expect(chains.L[fold.pos].kabat).toBe("35");
  expect(decodeView(encodeView(fold).toString())).toEqual(fold);
  for (const query of [
    "?fold=hinge&num=invalid",
    "?fold=__proto__",
    "?fold=CH2&eng=yte",
  ]) {
    const view = decodeView(query);
    expect(view).toMatchObject({ fold: null, num: "imgt" });
    expect(encodeView(view, query).has("fold")).toBe(false);
  }
});

test("shares a partner, Fc position and IgG1 engineering preset", () => {
  const view = decodeView("?partner=fcrn&eng=yte&fold=VH&rep=cartoon");
  expect(view).toMatchObject({
    partner: "fcrn",
    fold: null,
    eng: "yte",
    sub: "IgG1",
    chain: "H",
  });
  expect(chains.H[view.pos].eu).toBe(310);
  const selected = decodeView("?partner=fcgr3a&eng=lala&pos=307");
  expect(chains.H[selected.pos].eu).toBe(297);
  expect(decodeView(encodeView(selected).toString())).toEqual(selected);
});

test("drops unknown or incompatible partners from shared state", () => {
  for (const query of [
    "?partner=__proto__",
    "?partner=c1q&sub=IgG3",
    "?partner=fcrn&eng=s228p",
  ]) {
    const view = decodeView(query);
    expect(view.partner).toBeNull();
    expect(encodeView(view, query).has("partner")).toBe(false);
  }
});
