import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
});

test("restores an IgG4 half-molecule from a share link", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await expect(page.locator(".card")).toHaveText(
    "Pick a domain, a bond or a column to read about it.",
  );
  await page.getByRole("button", { name: "IgG4", exact: true }).click();
  await page.getByRole("button", { name: "Half", exact: true }).click();
  const shared = await context.newPage();
  await shared.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await expect(page).toHaveURL(/arms=half/);
  await shared.goto(page.url());
  await expect(
    shared.getByRole("button", { name: "IgG4", exact: true, pressed: true }),
  ).toBeVisible();
  await expect(
    shared.getByRole("button", { name: "Half", exact: true, pressed: true }),
  ).toBeVisible();
  await expect(shared.locator("figcaption")).toContainText("C226 and C229");
  await expect(shared.locator(".closeup .loop")).toHaveCount(2);
});

test("keeps IgG2 schematic, chain ruler, residue cursor and card in sync", async ({
  page,
}) => {
  await page.goto("./?sub=IgG2");
  const ch2 = page
    .getByRole("button", { name: "IgG2 CH2", exact: true })
    .first();
  await ch2.focus();
  await ch2.press("Enter");
  await expect(ch2).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "IgG2 CH2" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "CH2", exact: true, pressed: true }),
  ).toBeVisible();
  await expect(page.getByRole("slider", { name: "Residue" })).toHaveAttribute(
    "aria-valuetext",
    "EU 340",
  );

  const table = page.getByRole("navigation", { name: "Subclass" });
  for (const [variant, count] of [
    ["A/B", "3"],
    ["B", "2"],
    ["A", "4"],
  ]) {
    await table.getByRole("button", { name: variant, exact: true }).click();
    await expect(table.locator(".col[data-current=true] .facts")).toContainText(
      "bonds " + count,
    );
  }
  await page.getByRole("button", { name: "Light chain", exact: true }).click();
  await page.getByRole("button", { name: "CL", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "IgG2 CL", exact: true, pressed: true }),
  ).toHaveCount(2);
  await expect(page.locator(".card .seqline")).toContainText("κ ");
  await expect(page.locator(".card .seqline")).toContainText("λ ");
});
