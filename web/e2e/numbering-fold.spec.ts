import { expect, test } from "@playwright/test";

test("Kabat search and the comparison align observations and retain dual readout on reload", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?fold=VH&num=both");
  const readout = page.locator(".readout strong");
  await expect(readout).toHaveText("IMGT 41 · Kabat 36");

  const group = page.getByRole("group", { name: "Readout numbering" });
  await group.getByRole("button", { name: "Kabat", exact: true }).click();
  await expect(readout).toHaveText("Kabat 36");

  const comparison = page.getByRole("region", { name: "CDR boundaries" });
  await expect(comparison.locator(".cdr-window")).toHaveCount(4);
  await comparison
    .getByRole("button", { name: "Kabat 100A", exact: true })
    .click();
  await expect(readout).toHaveText("Kabat 100A");
  await expect(page).toHaveURL(/fold=VH/);
  await expect(page).toHaveURL(/num=kabat/);
  await page.reload();
  await expect(readout).toHaveText("Kabat 100A");

  const domain = page.getByRole("combobox", { name: "Domain", exact: true });
  await domain.selectOption("CH2");
  await expect(readout).toHaveText("EU 277");
  await expect(group).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "C1-set Ig fold" }),
  ).toBeVisible();

  await page.keyboard.press("/");
  const search = page.getByRole("combobox", { name: "Quick jump" });
  await search.fill("kabat 100a");
  await expect(
    page.getByRole("listbox", { name: "Quick jump" }).getByRole("option"),
  ).toHaveCount(1);
  await search.press("Enter");
  await expect(readout).toHaveText("IMGT 111B · Kabat 100A");
  await expect(page).not.toHaveURL(/fold=/);

  await page.getByRole("button", { name: "中文", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "CDR 边界对照" }),
  ).toBeVisible();
  const chineseComparison = page.getByRole("region", { name: "CDR 边界对照" });
  await chineseComparison
    .getByRole("button", { name: "对照 Vκ", exact: true })
    .click();
  await chineseComparison
    .getByRole("button", { name: "Kabat W35", exact: true })
    .click();
  await expect(readout).toHaveText("IMGT 41 · Kabat 35");
});

test("the real viewer projects the disulfide and core anchors in line and cartoon modes", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?fold=VH&num=both");
  await expect(page.getByRole("img", { name: /Rotatable IgG1/ })).toBeVisible({
    timeout: 45_000,
  });
  const trace = page.locator(".view .trace");
  const bridge = page.locator(".fold-bridge");
  await expect(trace).toBeVisible();
  await expect(bridge).toBeVisible();
  await expect(page.locator(".fold-cys span")).toHaveText(["C23", "C104"]);
  await expect(page.locator(".fold-trp span")).toHaveText("W41");

  await page.getByRole("button", { name: "Cartoon", exact: true }).click();
  await expect(trace).toBeHidden();
  await expect(bridge).toBeVisible();
  await page
    .getByRole("combobox", { name: "Domain", exact: true })
    .selectOption("CH2");
  await expect(page.locator(".fold-cys span")).toHaveText(["C261", "C321"]);
  await expect(page.locator(".fold-trp span")).toHaveText("W277");
  await expect(page.locator(".fold-bridge")).toBeVisible();
  await page.getByRole("button", { name: "Ig fold", exact: true }).click();
  await expect(page.locator(".fold-bridge")).toHaveCount(0);
  await expect(page).not.toHaveURL(/fold=/);
  expect(errors).toEqual([]);
});
