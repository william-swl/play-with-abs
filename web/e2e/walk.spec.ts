import { expect, test } from "@playwright/test";

test("restores a shared chain, residue and display while the structure is unavailable", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?chain=L&pos=135&rep=cartoon");
  const slider = page.getByRole("slider", { name: "Residue" });
  const readout = page.locator(".view .readout");
  await expect(page.getByRole("alert")).toHaveText(
    "The structure did not load.",
  );
  await expect(slider).toHaveAttribute("aria-valuetext", "EU 134");
  await expect(readout).toHaveText("EU 134 CL C residue 135 of 215");
  await expect(page.locator(".walk .readout")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Cartoon", pressed: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/EU 134 ↔ EU 194, within this domain/),
  ).toBeVisible();
  const annotated = await readout.boundingBox();
  const tip = await page.locator(".view .tip").boundingBox();
  expect(tip!.y + tip!.height).toBeLessThan(annotated!.y);
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "EU 135");
  await expect(readout).toHaveText("EU 135 CL L residue 136 of 215");
  await expect(page.locator(".view .tip")).toHaveCount(0);
  expect(await readout.boundingBox()).toEqual(annotated);
  await expect(page).toHaveURL(/pos=136/);
});

test("switches all three displays and keeps the selected residue", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.addInitScript(() => {
    // Detect a fresh mesh color upload without relying on lighting or screenshots.
    const gl = WebGL2RenderingContext.prototype;
    const upload = gl.texImage2D;
    gl.texImage2D = function (...args: unknown[]) {
      const pixels = args.at(-1);
      if (pixels instanceof Uint8Array) {
        for (let i = 0; i + 2 < pixels.length; i += 3) {
          if (
            pixels[i] === 254 &&
            pixels[i + 1] === 18 &&
            pixels[i + 2] === 167
          ) {
            document.documentElement.dataset.cursorUploaded = "true";
            break;
          }
        }
      }
      Reflect.apply(upload, this, args);
    };
  });
  await page.goto("./?chain=H&pos=22");
  const structure = page.getByRole("img", { name: /Rotatable IgG1 structure/ });
  await expect(structure).toBeVisible({ timeout: 45_000 });
  const trace = page.locator("canvas.trace");
  const point = page.locator(".mark.surface-point");
  const residue = page.getByRole("slider", { name: "Residue" });
  const depth = page.getByRole("slider", { name: "Depth" });
  await expect(trace).toBeVisible();
  for (const name of ["Cartoon", "Surface", "Line"]) {
    const display = page.getByRole("button", { name, exact: true });
    await display.click();
    await expect(display).toHaveAttribute("aria-pressed", "true");
    await expect(residue).toHaveAttribute(
      "aria-valuetext",
      "IMGT 23 · Kabat 22",
    );
    if (name === "Line") await expect(trace).toBeVisible();
    else await expect(trace).toBeHidden();
    if (name === "Surface") {
      await expect(point.locator("i")).toBeVisible();
      await expect(point.locator("span")).toHaveCount(0);
    } else {
      await expect(point).toHaveCount(0);
    }
    await expect(page.locator(".mark.is-cursor")).toHaveCount(0);
    await expect(page.locator(".mark.is-partner span")).toHaveText(
      "↔ IMGT 104",
    );
    await expect(page.locator(".mark.is-end span")).toHaveText(["N", "C"]);
    await expect(page.locator(".mark.is-tick")).toHaveCount(0);
    if (name === "Surface") {
      await residue.fill("0");
      await depth.fill("15");
      await expect(point).toHaveAttribute("hidden", "");
      await depth.fill("100");
      await expect(point.locator("i")).toBeVisible();
      await residue.fill("21");
      await expect(residue).toHaveAttribute(
        "aria-valuetext",
        "IMGT 23 · Kabat 22",
      );
      await page.addStyleTag({
        content: ':root[data-mode="light"] { --color-3d-cursor: #fe12a7; }',
      });
      await page.getByRole("button", { name: "Light", exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute(
        "data-cursor-uploaded",
        "true",
      );
    }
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
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?chain=H&pos=22");
  const residue = page.getByRole("slider", { name: "Residue" });
  await expect(residue).toHaveAttribute("aria-valuetext", "IMGT 23 · Kabat 22");
  await expect(page.locator(".readout")).toContainText("FR reference");
  await expect(page.locator('.letters .cur[data-kind="fr"]')).toHaveText("C");
  await expect(page.locator(".tip[data-kind=fr] .motif")).toHaveText("C23");
  await expect(page.locator(".tip[data-kind=ss]")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Source IMGT", exact: true }),
  ).toHaveAttribute("href", /IMGTIGVLsuperfamily/);

  await residue.press("ArrowRight");
  await expect(page.locator(".letters .cur")).toHaveText("");
  await expect(page.locator(".readout")).toContainText(
    "variable-region residue not shown",
  );

  await page.goto("./?chain=L&pos=36");
  for (const [language, marker, light, dark] of [
    ["EN", "FR reference", "Light", "Dark"],
    ["中文", "FR 参考", "浅色", "深色"],
  ]) {
    await page.getByRole("button", { name: language, exact: true }).click();
    for (const theme of [light, dark]) {
      await page.getByRole("button", { name: theme, exact: true }).click();
      await expect(page.locator(".readout")).toContainText(marker);
      await expect(page.locator(".tip[data-kind=fr] .motif")).toHaveText(
        "WYQQ",
      );
      const readout = (await page.locator(".readout").boundingBox())!;
      const view = (await page.locator(".view").boundingBox())!;
      expect(readout.x).toBeGreaterThan(view.x);
      expect(readout.x + readout.width).toBeLessThan(view.x + view.width / 2);
      expect(view.y + view.height - (readout.y + readout.height)).toBeCloseTo(
        8,
      );
    }
  }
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
  await expect(residue).toHaveAttribute("aria-valuetext", "IMGT 1 · Kabat 1");
  // move the cursor into the middle of VH, clear of the readout and its hints
  await residue.fill("60");
  await expect(depth).toHaveValue("60");
  const middle = await residue.getAttribute("aria-valuetext");
  const cursorPosition = () =>
    trace.evaluate((canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext("2d")!;
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const sample = document.createElement("canvas").getContext("2d")!;
      sample.fillStyle =
        getComputedStyle(canvas).getPropertyValue("--color-3d-cursor");
      sample.fillRect(0, 0, 1, 1);
      const [red, green, blue] = sample.getImageData(0, 0, 1, 1).data;
      let n = 0;
      let x = 0;
      let y = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] !== red || data[i + 1] !== green || data[i + 2] !== blue)
          continue;
        x += ((i / 4) % canvas.width) + 0.5;
        y += Math.floor(i / 4 / canvas.width) + 0.5;
        n++;
      }
      if (n === 0) return null;
      const box = canvas.getBoundingClientRect();
      return {
        x: box.x + (x / n / canvas.width) * box.width,
        y: box.y + (y / n / canvas.height) * box.height,
      };
    });
  await expect.poll(cursorPosition).not.toBeNull();
  const position = (await cursorPosition())!;
  await page.mouse.click(position.x, position.y);
  await expect(depth).toHaveValue("45");
  await expect(residue).toHaveAttribute("aria-valuetext", middle!);

  await page.getByRole("button", { name: "EU 409", exact: true }).click();
  await expect(depth).toHaveValue("45");
  await expect(residue).toHaveAttribute("aria-valuetext", "EU 409");
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect(depth).toHaveAttribute("aria-valuetext", "Full");
  await expect.poll(() => page.locator(".mark[hidden]").count()).toBe(0);
});

test("camera and playback controls keep their place across modes, with sites in one row", async ({
  page,
}) => {
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./");
  const reset = page.getByRole("button", { name: "Reset view" });
  const follow = page.getByRole("button", { name: "Follow camera" });
  const where = async () => [
    await reset.boundingBox(),
    await follow.boundingBox(),
  ];
  const before = await where();
  await page.getByRole("button", { name: "Ig fold" }).click();
  await expect(
    page.getByRole("combobox", { name: "Domain", exact: true }),
  ).toBeVisible();
  expect(await where()).toEqual(before);
  await page.getByRole("button", { name: "Ig fold" }).click();
  await page
    .getByRole("group", { name: "Binding partner" })
    .getByRole("button", { name: "FcRn", exact: true })
    .click();
  expect(await where()).toEqual(before);
  // the speed choice sits directly under Play, the site marks in a single row
  const play = (await page
    .getByRole("button", { name: "Play" })
    .boundingBox())!;
  const speed = (await page
    .getByRole("group", { name: "Playback speed" })
    .boundingBox())!;
  expect(speed.y).toBeGreaterThan(play.y);
  expect(Math.abs(speed.x - play.x)).toBeLessThan(2);
  await expect(page.locator(".walk svg.sites")).toHaveCount(1);
});
