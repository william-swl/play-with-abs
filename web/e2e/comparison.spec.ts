import { expect, test } from "@playwright/test";

test("alignment selection updates the 3D cursor, ruler, card and share link", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?sub=IgG4&chain=L");
  const site = page.getByRole("button", { name: "EU 409", exact: true });
  await site.click();
  await expect(site).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/sel=eu409/);
  await expect(page).toHaveURL(/pos=419/);
  await expect(page.getByRole("slider", { name: "Residue" })).toHaveAttribute(
    "aria-valuetext",
    "EU 409",
  );
  await expect(
    page.getByRole("heading", { name: "EU 409, CH3" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "CH3", exact: true, pressed: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "IgG4 CH3", exact: true, pressed: true }),
  ).toHaveCount(2);
  await expect(page.locator(".card .seqline")).toContainText("IgG4 R");
  await expect(
    page.getByText("IgG1 K → IgG4 R", { exact: false }),
  ).toBeVisible();

  await page.reload();
  await expect(site).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { name: "EU 409, CH3" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "IgG3", exact: true }).click();
  const table = page.getByRole("table", { name: "What changes in function" });
  await expect(table.getByRole("columnheader", { name: "IgG3" })).toHaveClass(
    "is-col",
  );
  const halfLife = table.getByRole("row", { name: /Half-life, days/ });
  await expect(halfLife.getByRole("cell", { name: "7–21" })).toHaveClass(
    "is-col",
  );
  await expect(
    page.getByRole("link", { name: /Vidarsson 2014, Front Immunol, Table 1/ }),
  ).toHaveAttribute("href", /10\.3389\/fimmu\.2014\.00520\/full#T1$/);
});
