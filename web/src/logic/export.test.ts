// @vitest-environment jsdom
import { createInstance } from "i18next";
import { expect, test } from "vitest";
import en from "../locales/en.json";
import zh from "../locales/zh.json";
import { figureCaption, serializeSchematic } from "./export";

test.each([
  ["en", "IgG1 · Cartoon · YTE · FcRn · PDB 1HZH", "IgG4 · Line · PDB 1HZH"],
  ["zh", "IgG1 · 卡通 · YTE · FcRn · PDB 1HZH", "IgG4 · 线条 · PDB 1HZH"],
])(
  "the %s caption shows the mode, active annotations and reference",
  async (lng, withPartner, clean) => {
    const t = await createInstance().init({
      lng,
      resources: { en: { translation: en }, zh: { translation: zh } },
    });
    expect(
      figureCaption(t, { sub: "IgG1", rep: "cartoon", eng: "yte" }, "fcrn"),
    ).toBe(withPartner);
    expect(
      figureCaption(t, { sub: "IgG4", rep: "line", eng: null }, null),
    ).toBe(clean);
  },
);

test("exports vector geometry and a hinge inset with resolved colors, titles and no interactive elements", async () => {
  const scope = document.createElement("div");
  scope.innerHTML = `
    <style>
      .part rect { fill: oklch(0.48 0.14 250); stroke: rgb(30, 50, 150); stroke-width: 2px; }
      .detail text { fill: rgb(120, 90, 0); font-size: 11px; font-family: monospace; }
    </style>
    <svg viewBox="-20 0 340 400">
      <g class="part" role="button" tabindex="0" aria-label="IgG4 CH2">
        <rect x="40" y="120" width="28" height="60" />
        <line class="hit" x1="5" y1="90" x2="45" y2="90" />
      </g>
    </svg>
    <svg class="detail" viewBox="0 0 240 112">
      <text x="20" y="14">P228</text>
    </svg>`;
  document.body.appendChild(scope);
  try {
    const [diagram, hinge] = scope.querySelectorAll("svg");
    const xml = await serializeSchematic(diagram, hinge, "IgG4 · S228P");
    const exported = new DOMParser().parseFromString(xml, "image/svg+xml");
    expect(exported.querySelector("parsererror")).toBeNull();
    expect(exported.documentElement.namespaceURI).toBe(
      "http://www.w3.org/2000/svg",
    );
    expect(exported.querySelector("title")?.textContent).toBe("IgG4 · S228P");
    expect(exported.querySelector("rect")?.getAttribute("fill")).toMatch(
      /^#[0-9a-f]{6}$/,
    );
    expect(exported.querySelector("rect")?.getAttribute("stroke")).toBe(
      "#1e3296",
    );
    expect(exported.querySelector("text")?.textContent).toBe("P228");
    expect(exported.querySelector("text")?.getAttribute("font-size")).toBe(
      "11px",
    );
    expect(
      exported
        .querySelector("svg > g:nth-of-type(2)")
        ?.getAttribute("transform"),
    ).toContain("translate(0 412)");
    expect(
      exported.querySelector(
        "line, [tabindex], [role=button], [class], [style]",
      ),
    ).toBeNull();
    expect(xml).not.toMatch(/var\(--|oklch\(/);
    expect(diagram.querySelector(".hit")).not.toBeNull();
  } finally {
    scope.remove();
  }
});
