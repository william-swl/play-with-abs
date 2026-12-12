import { expect, test } from "@playwright/test";

test("jumps to N297 with the keyboard and restores the focused structure view", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?sub=IgG4");
  const search = page.getByRole("combobox", { name: "Quick jump" });
  const residue = page.getByRole("slider", { name: "Residue" });
  const structure = page.getByRole("img", { name: /Rotatable IgG1 structure/ });
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await expect(page.getByRole("option")).toHaveCount(4);
  await search.fill("invalid position");
  await expect(page.locator(".jump-empty")).toContainText("No matching sites");
  await search.fill("N297");
  await search.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toContainText(
    "N297 glycan",
  );
  await search.press("Enter");

  await expect(search).toHaveAttribute("aria-expanded", "false");
  await expect(residue).toHaveAttribute("aria-valuetext", "EU 297");
  await expect(
    page.getByRole("heading", { name: "IgG4 N297 glycan" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/pos=307/);
  await expect(page).toHaveURL(/sel=glycan/);
  await expect(structure).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("slider", { name: "Depth" })).toHaveValue("45");

  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.reload();
  await expect(residue).toHaveAttribute("aria-valuetext", "EU 297");
  await expect(
    page.getByRole("heading", { name: "IgG4 N297 glycan" }),
  ).toBeVisible();
  await expect(page.getByRole("slider", { name: "Depth" })).toHaveValue("45");
});

test("groups IMGT matches, opens and dismisses bilingual glossary popovers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 820 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./");
  const englishSearch = page.getByRole("combobox", { name: "Quick jump" });
  await page.keyboard.press("Control+k");
  await englishSearch.fill("IMGT 104");
  await expect(
    page.getByRole("group", { name: "Residues", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("option")).toHaveText([
    "IMGT 104 · Kabat 92H · VH",
    "IMGT 104 · Kabat 88L · VL",
  ]);
  await englishSearch.press("ArrowUp");
  await expect(page.getByRole("option", { selected: true })).toContainText(
    "L · VL",
  );
  await englishSearch.press("Enter");
  await expect(page).toHaveURL(/chain=L/);
  await expect(page).toHaveURL(/sel=jump-residue/);
  await expect(page.getByRole("heading", { name: "IMGT 104" })).toBeVisible();
  const table = page.getByRole("table");
  const term = table.getByRole("button", { name: "FcRn", exact: true });
  const dialog = page.getByRole("dialog", { name: "FcRn" });

  await term.hover();
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Vidarsson 2014" }),
  ).toHaveAttribute("href", /PMC4202688/);
  await term.click();
  await table.getByRole("button", { name: "C1q", exact: true }).hover();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close definition" }).click();
  await expect(dialog).toBeHidden();
  await expect(term).toBeFocused();
  await term.press("Enter");
  await expect(
    dialog.getByRole("button", { name: "Close definition" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(term).toBeFocused();

  await page.getByRole("button", { name: "中文", exact: true }).click();
  await page.getByRole("button", { name: "浅色", exact: true }).click();
  const chineseSearch = page.getByRole("combobox", { name: "快速跳转" });
  await page.keyboard.press("Meta+k");
  await chineseSearch.fill("糖基化");
  await expect(page.getByRole("option")).toContainText("N297 糖链");
  await chineseSearch.press("Escape");
  await expect(chineseSearch).toHaveAttribute("aria-expanded", "false");

  await term.focus();
  await term.press("Enter");
  await expect(dialog).toContainText("酸性内体");
  const rect = (await dialog.boundingBox())!;
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.y).toBeGreaterThanOrEqual(0);
  expect(rect.x + rect.width).toBeLessThanOrEqual(1024);
  expect(rect.y + rect.height).toBeLessThanOrEqual(820);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
