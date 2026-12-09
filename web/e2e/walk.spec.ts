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
    await expect(page.getByRole("slider", { name: "Residue" })).toHaveAttribute(
      "aria-valuetext",
      "EU 297",
    );
    const visible = rendered && name === "Line";
    if (visible) await expect(trace).toBeVisible();
    else await expect(trace).toBeHidden();
  }
});

test("speed settings drive uniform progress and persist across reloads", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1500));
  await page.goto("./?chain=H&pos=20");
  const residue = page.getByRole("slider", { name: "Residue" });
  const play = page.getByRole("button", { name: "Play", exact: true });
  const pause = page.getByRole("button", { name: "Pause", exact: true });
  const group = page.getByRole("group", { name: "Playback speed" });
  await expect(group.getByRole("button", { name: "1×" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  for (const [speed, expected] of [
    ["0.5×", 24],
    ["1×", 29],
    ["2×", 39],
    ["4×", 60],
  ] as const) {
    await residue.fill("19");
    const rate = group.getByRole("button", { name: speed, exact: true });
    await rate.click();
    await play.click();
    await page.clock.runFor(520);
    await pause.click();
    const position = Number(await residue.inputValue());
    expect(Math.abs(position - expected)).toBeLessThanOrEqual(2);
  }
  await page.reload();
  await expect(group.getByRole("button", { name: "4×" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await residue.fill("450");
  await play.click();
  await page.clock.runFor(160);
  await expect(play).toBeVisible();
  await expect(residue).toHaveValue("456");
  await expect(page.locator("#viewer-depth")).toHaveValue("100");
});

test("shows human framework letters and both kinds of variable-region hints", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?chain=H&pos=22");
  const residue = page.getByRole("slider", { name: "Residue" });
  await expect(residue).toHaveAttribute("aria-valuetext", "IMGT 23");
  await expect(page.locator(".readout")).toContainText("FR reference");
  await expect(page.locator('.letters .cur[data-kind="fr"]')).toHaveText("C");
  await expect(page.locator(".tip[data-kind=fr] .motif")).toHaveText("C23");
  await expect(page.locator(".tip[data-kind=ss]")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Source IMGT", exact: true }),
  ).toHaveAttribute("href", /IMGTIGVLsuperfamily/);

  await residue.press("ArrowRight");
  await expect(page.locator(".letters .cur")).toHaveText("•");
  await expect(page.locator(".readout")).toContainText(
    "variable-region residue not shown",
  );

  await page.goto("./?chain=L&pos=36");
  await page.getByRole("button", { name: "中文" }).click();
  await expect(page.locator(".readout")).toContainText("FR 参考");
  await expect(page.locator(".tip[data-kind=fr] .motif")).toHaveText("WYQQ");
});

test("depth cuts the scene and labels, and focus restores the correct depth", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?chain=H&pos=307");
  const structure = page.getByRole("img", { name: /Rotatable IgG1 structure/ });
  await expect(structure).toBeVisible({ timeout: 45_000 });
  const depth = page.getByRole("slider", { name: "Depth" });
  const residue = page.getByRole("slider", { name: "Residue" });
  const trace = page.locator("canvas.trace");
  const pixels = () =>
    trace.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect(depth).toHaveValue("100");
  const full = await pixels();
  await depth.fill("15");
  await expect(depth).toHaveAttribute("aria-valuetext", "15%");
  await expect.poll(pixels).not.toBe(full);
  await expect
    .poll(() => page.locator(".mark[hidden]").count())
    .toBeGreaterThan(0);

  await page.getByRole("button", { name: "VH", exact: true }).click();
  await expect(depth).toHaveValue("60");
  await expect(residue).toHaveAttribute("aria-valuetext", "IMGT 128");
  const cursor = page.locator(".mark.is-cursor");
  await expect(cursor.locator("i")).toBeVisible();
  const position = await cursor.evaluate((el) => {
    const dot = el.querySelector("i")!.getBoundingClientRect();
    return { x: dot.x + dot.width / 2, y: dot.y + dot.height / 2 };
  });
  await page.mouse.click(position.x, position.y);
  await expect(depth).toHaveValue("45");
  await expect(residue).toHaveAttribute("aria-valuetext", "IMGT 128");

  await page.getByRole("button", { name: "EU 409", exact: true }).click();
  await expect(depth).toHaveValue("45");
  await expect(residue).toHaveAttribute("aria-valuetext", "EU 409");
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect(depth).toHaveAttribute("aria-valuetext", "Full");
  await expect.poll(() => page.locator(".mark[hidden]").count()).toBe(0);
});
