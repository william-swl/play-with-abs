import { expect, test } from "@playwright/test";

test("restores a shared chain, residue and display while the structure is unavailable", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?chain=L&pos=135&rep=cartoon");
  const slider = page.getByRole("slider", { name: "Residue" });
  await expect(slider).toHaveAttribute("aria-valuetext", "EU 134");
  await expect(page.locator(".readout")).toHaveText(
    "EU 134, CL, C, residue 135 of 215",
  );
  await expect(
    page.getByRole("button", { name: "Cartoon", pressed: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/EU 134 ↔ EU 194, within this domain/),
  ).toBeVisible();
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "EU 135");
  await expect(page).toHaveURL(/pos=136/);
});

test("switches all three displays and keeps the selected residue", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?chain=H&pos=307");
  const structure = page.getByRole("img", { name: /Rotatable IgG1 structure/ });
  const retry = page.getByRole("button", { name: "Load again" });
  await expect(structure.or(retry)).toBeVisible({ timeout: 45_000 });
  const trace = page.locator("canvas.trace");
  const rendered = await structure.isVisible();
  if (rendered) await expect(trace).toBeVisible();
  for (const name of ["Cartoon", "Surface", "Line"]) {
    const display = page.getByRole("button", { name, exact: true });
    await display.click();
    await expect(display).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      "EU 297",
    );
    const visible = rendered && name === "Line";
    if (visible) await expect(trace).toBeVisible();
    else await expect(trace).toBeHidden();
  }
});
