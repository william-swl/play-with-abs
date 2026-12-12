import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const lang of ["en", "zh"] as const)
  for (const theme of ["light", "dark"] as const)
    test(`has no axe violations (${lang}, ${theme})`, async ({ page }) => {
      await page.addInitScript(
        ([l, t]) => {
          localStorage.setItem("lang", l);
          localStorage.setItem("mode", t);
        },
        [lang, theme],
      );
      await page.goto("./");
      await expect(page.locator("canvas.structure")).toHaveAttribute(
        "tabindex",
        "0",
        { timeout: 45_000 },
      );
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        lang === "zh" ? "zh-CN" : "en",
      );
      await expect(page.locator("html")).toHaveAttribute("data-mode", theme);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`,
        ),
      ).toEqual([]);
    });

test("starts with the empty card and selects schematic parts by keyboard", async ({
  page,
}) => {
  await page.goto("./");
  const card = page.locator(".card");
  await expect(card).toContainText(
    "Pick a domain, a bond or a column to read about it.",
  );

  const hinge = page
    .getByRole("button", { name: "IgG3 Hinge", exact: true })
    .first();
  await hinge.focus();
  await expect(hinge).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(hinge).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "IgG3 Hinge" })).toBeVisible();

  const glycan = page.getByRole("button", { name: "IgG3 N297 glycan" }).first();
  await glycan.focus();
  await page.keyboard.press(" ");
  await expect(glycan).toHaveAttribute("aria-pressed", "true");
  await expect(hinge).toHaveAttribute("aria-pressed", "false");
});

test("rotates the focused 3D view with arrow keys", async ({ page }) => {
  await page.goto("./");
  const canvas = page.locator("canvas.structure");
  await expect(canvas).toHaveAttribute("tabindex", "0", { timeout: 45_000 });
  await canvas.focus();
  await expect(canvas).toBeFocused();
  const before = await canvas.screenshot();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => (await canvas.screenshot()).equals(before))
    .toBe(false);
});

test("reaches every control with Tab and shows a focus indicator", async ({
  page,
}) => {
  // hundreds of Tab presses, each followed by a style probe, run slowly on CI runners
  test.setTimeout(120_000);
  await page.goto("./");
  await expect(page.locator("canvas.structure")).toHaveAttribute(
    "tabindex",
    "0",
    { timeout: 45_000 },
  );
  const seen = new Set<string>();
  for (let i = 0; i < 600; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const probe = document.createElement("i");
      probe.style.color = "var(--color-focus)";
      document.body.append(probe);
      const focus = getComputedStyle(probe).color;
      probe.remove();
      const ringed = (node: Element | null): boolean => {
        if (!node || node === document.body) return false;
        const style = getComputedStyle(node);
        return (
          (style.outlineStyle !== "none" &&
            parseFloat(style.outlineWidth) > 0) ||
          ringed(node.parentElement)
        );
      };
      return {
        name:
          el.getAttribute("aria-label") ??
          el.textContent?.trim().slice(0, 30) ??
          "",
        // schematic parts highlight their own strokes, as in the prototype
        visible:
          ringed(el) ||
          [...el.querySelectorAll(".shape, .strand, .bond")].some(
            (shape) => getComputedStyle(shape).stroke === focus,
          ),
      };
    });
    if (!info) continue;
    if (seen.has(info.name) && info.name === "Quick jump") break;
    expect(info.visible, `focus ring on "${info.name}"`).toBe(true);
    seen.add(info.name);
  }
  for (const name of [
    "Quick jump",
    "EN",
    "中文",
    "IgG4 Hinge",
    "Heavy chain",
    "Surface",
    "Reset view",
    "Rotatable IgG1 structure. Drag or use the arrow keys to rotate.",
    "Play",
    "Follow camera",
    "4×",
  ])
    expect([...seen]).toContain(name);
  expect([...seen].some((name) => name.startsWith("EU 409"))).toBe(true);
});
