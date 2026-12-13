import { expect, test } from "@playwright/test";

test("partners load on demand and preserve their landmarks, cache and engineering state", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const paths: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/partners/"))
      paths.push(new URL(request.url()).pathname.split("/").at(-1)!);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.getByRole("img", { name: /Rotatable IgG1/ })).toBeVisible({
    timeout: 45_000,
  });
  expect(paths).toEqual([]);
  const toggle = page.getByRole("group", { name: "Binding partner" });
  await toggle.getByRole("button", { name: "FcRn", exact: true }).click();
  await expect(page.locator(".partner-tag")).toHaveText(
    "Rigid Fc alignment · 4N0U · 1.76 Å",
    { timeout: 20_000 },
  );
  await expect(page.locator(".partner-site")).toHaveCount(5);
  const landmarks = page.getByRole("group", { name: "Fc landmarks (EU)" });
  await landmarks.getByRole("button", { name: "H435", exact: true }).click();
  await expect(page.locator(".readout strong")).toHaveText("EU 435");
  await expect(page.locator(".partner-site span")).toHaveText("H435");
  await page.getByRole("button", { name: "YTE", exact: true }).click();
  await expect(page.locator(".partner-tag")).toBeVisible();
  // Three sites, each marked on both heavy chains.
  await expect(page.locator(".eng-mark")).toHaveCount(6);
  await expect(page).toHaveURL(/eng=yte/);

  await toggle.getByRole("button", { name: "None", exact: true }).click();
  await expect(page.locator(".partner-tag")).toHaveCount(0);
  await toggle.getByRole("button", { name: "FcRn", exact: true }).click();
  await expect(page.locator(".partner-tag")).toBeVisible();
  expect(paths).toEqual(["fcrn.cif"]);

  await page.reload();
  await expect(
    toggle.getByRole("button", { name: "FcRn", pressed: true }),
  ).toBeVisible();
  await expect(page.locator(".partner-tag")).toBeVisible({ timeout: 45_000 });
  await page.getByRole("button", { name: "Cartoon", exact: true }).click();
  await expect(page.locator("canvas.trace")).toBeHidden();
  await expect(page.locator(".partner-tag")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a failed or replaced partner request leaves the antibody usable", async ({
  page,
}) => {
  test.setTimeout(90_000);
  let attempts = 0;
  let finishOld: () => void = () => {};
  const oldRequest = new Promise<void>((resolve) => {
    finishOld = resolve;
  });
  await page.route("**/partners/fcgr3a.cif", async (route) => {
    await oldRequest;
    try {
      await route.continue();
    } catch {
      /* A replaced request can already be canceled. */
    }
  });
  await page.route("**/partners/c1q.cif", (route) => {
    attempts++;
    return attempts === 1 ? route.fulfill({ status: 503 }) : route.continue();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const structure = page.getByRole("img", { name: /Rotatable IgG1/ });
  await expect(structure).toBeVisible({ timeout: 45_000 });
  const toggle = page.getByRole("group", { name: "Binding partner" });
  await toggle.getByRole("button", { name: "FcγRIIIa", exact: true }).click();
  const notice = page.locator(".partner-status");
  await expect(notice.getByRole("status")).toHaveText(
    "Loading partner coordinates…",
  );
  await toggle.getByRole("button", { name: "C1q", exact: true }).click();
  finishOld();
  await expect(notice.getByRole("alert")).toHaveText(
    "Partner could not load. The antibody is still available.",
  );
  await expect(structure).toBeVisible();
  await expect(page.locator(".partner-tag")).toHaveCount(0);
  await notice.getByRole("button", { name: "Load again", exact: true }).click();
  await expect(page.locator(".partner-tag")).toHaveText(
    "Rigid Fc alignment · 6FCZ · 2.38 Å",
    { timeout: 20_000 },
  );
  await expect(page).toHaveURL(/partner=c1q/);
  expect(attempts).toBe(2);
  // This pair of neighboring positions needs different label placement when stacked.
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.getByRole("button", { name: "Cartoon", exact: true }).click();
  await page.getByRole("button", { name: "LALA", exact: true }).click();
  const landmark = page.locator(".partner-site span", { hasText: "P329" });
  const engineering = page.locator(".eng-mark span", { hasText: "L234A" });
  await expect(landmark).toBeVisible();
  await expect(engineering).toBeVisible();
  await expect
    .poll(
      async () => {
        const [a, b] = await Promise.all([
          landmark.boundingBox(),
          engineering.boundingBox(),
        ]);
        return (
          a &&
          b &&
          (a.y + a.height <= b.y ||
            b.y + b.height <= a.y ||
            a.x + a.width <= b.x ||
            b.x + b.width <= a.x)
        );
      },
      { timeout: 2500 },
    )
    .toBe(true);

  await toggle.getByRole("button", { name: "FcγRIIIa", exact: true }).click();
  await expect(page.locator(".partner-tag")).toHaveText(
    "Rigid Fc alignment · 3SGJ · 2.39 Å",
    { timeout: 20_000 },
  );
  // The receptor Asn162 glycan is part of the overlay.
  await expect(page.locator(".partner-sugar span")).toHaveText("N162");
});
