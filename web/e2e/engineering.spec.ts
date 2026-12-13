import { expect, test } from "@playwright/test";

test("S228P selects IgG4, renders the engineered hinge and restores its share link", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?sub=IgG4&arms=half");
  const half = page.getByRole("button", { name: "Half", exact: true });
  await expect(half).toHaveAttribute("aria-pressed", "true");
  const preset = page.getByRole("button", { name: "S228P", exact: true });
  await preset.click();

  await expect(preset).toHaveAttribute("aria-pressed", "true");
  await expect(half).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Before", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".closeup .eng-hinge")).toHaveText("P228");
  await expect(page.locator(".closeup .eng-hinge-point")).toHaveCount(2);
  await expect(page.getByRole("slider", { name: "Residue" })).toHaveAttribute(
    "aria-valuetext",
    "EU 228",
  );
  await expect(page.locator("#viewer-depth")).toHaveValue("60");
  await expect(page).toHaveURL(/eng=s228p/);
  await expect(
    page.getByRole("img", { name: /Rotatable IgG1 structure/ }),
  ).toBeVisible({ timeout: 45_000 });
  await expect(page.locator(".eng-mark span")).toHaveText("S228P");
  await expect(page.locator(".eng-mark i")).toHaveCount(2);

  await page.getByRole("button", { name: "LALA", exact: true }).click();
  // Each site is marked on both heavy chains.
  await expect(page.locator(".eng-mark")).toHaveCount(4);
  await page.getByRole("button", { name: "LALA-PG", exact: true }).click();
  await expect(page.locator(".eng-mark")).toHaveCount(6);
  await expect(page.locator(".eng-mark span")).toHaveText("L234A");
  await preset.click();
  await expect(page).toHaveURL(/eng=s228p/);

  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.reload();
  await expect(preset).toHaveAttribute("aria-pressed", "true");
  await expect(half).toBeDisabled();
  await expect(page.locator(".card h2").first()).toHaveText(
    "Stabilized IgG4 hinge",
  );
  await page.getByRole("button", { name: "Natural", exact: true }).click();
  await expect(half).toBeEnabled();
  await expect(page).not.toHaveURL(/eng=/);
});

test("effects and clinical sources follow the preset while the natural values stay visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 820 });
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?eng=lala-pg");
  const table = page.getByRole("table");
  const c1q = table
    .getByRole("row", { name: /C1q binding/ })
    .locator("td.is-col");
  await expect(c1q).toContainText("++");
  await expect(c1q.locator("[data-effect=down]")).toBeVisible();
  await expect(
    table
      .getByRole("row", { name: /FcRn.*pH below/ })
      .locator("[data-effect=similar]"),
  ).toBeVisible();
  await expect(table.locator("td:not(.is-col) .eng-effect")).toHaveCount(0);
  await expect(page.locator(".card .eng-site")).toContainText(
    "L234A / L235A / P329G",
  );

  await page.locator(".card").first().getByText("Background").click();
  await expect(page.getByText(/Glofitamab \(Columvi\)/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "WHO INN List 83" }),
  ).toHaveAttribute("href", /who\.int/);
  await page
    .getByRole("button", { name: "Afucosylation", exact: true })
    .click();
  await expect(page.locator("svg .eng-fucose-cut")).toHaveCount(2);
  await expect(page.getByRole("slider", { name: "Residue" })).toHaveAttribute(
    "aria-valuetext",
    "EU 297",
  );
  await expect(table.locator(".eng-effect")).toHaveCount(2);
  await expect(table.locator(".eng-effect[data-effect=up]")).toHaveCount(2);
  await page.getByRole("button", { name: "中文", exact: true }).click();
  await expect(page.locator(".card h2").first()).toHaveText(
    "去除 N297 糖链核心岩藻糖",
  );
  await expect(
    page.getByRole("button", { name: "去岩藻糖基化", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "IgG3", exact: true }).click();
  await expect(page).not.toHaveURL(/eng=/);
  await expect(table.locator(".eng-effect")).toHaveCount(0);
});
