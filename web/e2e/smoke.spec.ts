import { expect, test } from "@playwright/test";

test("loads the structure or shows a usable error without page errors", async ({
  page,
}) => {
  // Mol* can take longer to render its first frame with software WebGL on CI.
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "IgG subclasses" }),
  ).toBeVisible();
  const structure = page.getByRole("img", { name: /Rotatable IgG1 structure/ });
  const retry = page.getByRole("button", { name: "Load again" });
  await expect(structure.or(retry)).toBeVisible({ timeout: 45_000 });
  if (await structure.isVisible()) {
    await expect(
      page.getByRole("button", { name: "Reset view" }),
    ).toBeEnabled();
  } else {
    await expect(page.getByRole("alert")).toHaveText(
      "The structure did not load.",
    );
  }
  expect(errors).toEqual([]);
});

test("persists language and theme across reloads", async ({ page }) => {
  // The separate viewer smoke test covers loading and rendering the structure.
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await page.getByRole("button", { name: "中文" }).click();
  await page.getByRole("button", { name: "浅色" }).click();
  await page.reload();

  await expect(page.getByRole("heading", { name: "IgG 亚型" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "中文", pressed: true }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
  await page.getByRole("button", { name: "深色" }).click();
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
});

test("covers a narrow window with a notice and keeps the app state underneath", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./");
  await page.getByRole("button", { name: "IgG3", exact: true }).click();
  await page.setViewportSize({ width: 1000, height: 800 });
  const notice = page.getByText(
    "Open this page in a window at least 1024 px wide.",
  );
  await expect(notice).toBeVisible();
  await expect(
    page.getByText("请在宽度不小于 1024 px 的窗口中打开。"),
  ).toBeVisible();
  // The desktop app is still mounted, so widening the window restores the view.
  await expect(page.locator("[inert]")).toHaveCount(1);

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(notice).toHaveCount(0);
  await expect(page.locator("[inert]")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "IgG3", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("shows the loading state and retries a failed structure request", async ({
  page,
}) => {
  let failRequest!: () => void;
  const pending = new Promise<void>((resolve) => {
    failRequest = resolve;
  });
  await page.route("**/igg1.cif", async (route) => {
    await pending;
    await route.fulfill({ status: 503 });
  });
  await page.goto("./");
  await expect(
    page.getByRole("status").filter({ hasText: "Loading structure" }),
  ).toBeVisible();
  failRequest();
  await expect(page.getByRole("alert")).toHaveText(
    "The structure did not load.",
  );
  await page.unroute("**/igg1.cif");

  const response = page.waitForResponse((response) =>
    response.url().endsWith("/igg1.cif"),
  );
  await page.getByRole("button", { name: "Load again" }).click();
  expect((await response).ok()).toBe(true);
  await expect(page.locator("canvas.structure")).toHaveAttribute(
    "tabindex",
    "0",
    { timeout: 45_000 },
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("shows a recoverable viewer error when WebGL is unavailable", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
      apply(target, canvas, args) {
        return String(args[0]).includes("webgl")
          ? null
          : Reflect.apply(target, canvas, args);
      },
    });
  });

  await page.goto("./");
  await expect(page.getByRole("alert")).toHaveText(
    "The structure did not load.",
  );
  await expect(page.getByRole("button", { name: "Load again" })).toBeEnabled();
  expect(errors).toEqual([]);
});

test("credits data sources, licenses and the renderer in the footer", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./");
  const footer = page.getByRole("contentinfo");
  for (const [name, href] of [
    ["PDB 1HZH", "https://www.rcsb.org/structure/1HZH"],
    ["CC0 1.0", "https://www.rcsb.org/pages/usage-policy"],
    ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"],
    ["doi:10.1093/nar/gkab314", "https://doi.org/10.1093/nar/gkab314"],
    ["MIT", "https://github.com/william-swl/play-with-abs/blob/main/LICENSE"],
  ])
    await expect(
      footer.getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
  await expect(footer).toContainText("P01857, P01859, P01860, P01861");
  await expect(footer).toContainText("v1.0.0");

  await page.getByRole("button", { name: "中文" }).click();
  await expect(
    footer.getByRole("heading", { name: "数据与致谢" }),
  ).toBeVisible();
});

test("the 2D page works before the Mol* chunk arrives", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requested = false;
  await page.route(/\/assets\/viewer-[\w-]+\.js$/, async (route) => {
    requested = true;
    await held;
    await route.continue();
  });
  await page.goto("./");
  await page.getByRole("button", { name: "IgG3", exact: true }).click();
  await page.getByRole("button", { name: "Hinge", exact: true }).click();
  await expect(page.getByRole("heading", { name: "IgG3 Hinge" })).toBeVisible();
  await page.getByRole("button", { name: "EU 409", exact: true }).click();
  await expect(page).toHaveURL(/sel=eu409/);
  expect(requested).toBe(true);
  await expect(page.locator("canvas.structure")).toHaveAttribute(
    "tabindex",
    "-1",
  );

  release();
  await expect(page.locator("canvas.structure")).toHaveAttribute(
    "tabindex",
    "0",
    { timeout: 45_000 },
  );
});
