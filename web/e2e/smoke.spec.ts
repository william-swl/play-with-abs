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

test("shows both notices and omits the viewer and controls on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("./");
  await expect(
    page.getByText("Open this page in a window at least 1024 px wide."),
  ).toBeVisible();
  await expect(
    page.getByText("请在宽度不小于 1024 px 的窗口中打开。"),
  ).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(0);
  await expect(page.getByRole("button")).toHaveCount(0);

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("button", { name: "中文" })).toBeVisible();
  await expect(
    page.getByText("请在宽度不小于 1024 px 的窗口中打开。"),
  ).toHaveCount(0);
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
