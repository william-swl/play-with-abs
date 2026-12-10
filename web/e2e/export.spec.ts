import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function save(page: Page, name: RegExp) {
  const open = page.getByRole("button", { name: "Export", exact: true });
  if ((await open.getAttribute("aria-expanded")) === "false")
    await open.click();
  const download = page.waitForEvent("download", { timeout: 25000 });
  await page.getByRole("button", { name }).click();
  const file = await download;
  expect(await file.failure()).toBeNull();
  return {
    filename: file.suggestedFilename(),
    bytes: await readFile(await file.path()),
  };
}

async function imageContent(page: Page, bytes: Buffer) {
  return page.evaluate(async (encoded) => {
    const blob = await fetch("data:image/png;base64," + encoded).then(
      (response) => response.blob(),
    );
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    function countPixels(x0: number, x1: number, y0: number, y1: number) {
      let count = 0;
      for (let y = y0; y < y1; y += 2) {
        for (let x = x0; x < x1; x += 2) {
          const i = (y * canvas.width + x) * 4;
          if (
            data[i + 3] &&
            Math.abs(data[i] - data[0]) +
              Math.abs(data[i + 1] - data[1]) +
              Math.abs(data[i + 2] - data[2]) >
              45
          )
            count++;
        }
      }
      return count;
    }
    return {
      scene: countPixels(
        0,
        canvas.width,
        Math.floor(canvas.height / 4),
        Math.floor(canvas.height * 0.75),
      ),
      lowerLeft: countPixels(0, 112, canvas.height - 112, canvas.height),
    };
  }, bytes.toString("base64"));
}

test("presentation fallback preserves the cursor and exports the active IgG4 schematic", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Element.prototype, "requestFullscreen", {
      value: undefined,
    }),
  );
  await page.route("**/igg1.cif", (route) => route.fulfill({ status: 503 }));
  await page.goto("./?eng=s228p");
  const present = page.getByRole("button", { name: "Present", exact: true });
  const readout = page.locator(".readout strong");
  await expect(readout).toHaveText("EU 228");
  await expect(page.getByRole("table")).toBeVisible();
  const regularSize = await page.locator(".view").boundingBox();
  await present.click();
  await expect(
    page.getByRole("button", { name: "Exit presentation" }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Subclass" })).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  expect((await page.locator(".view").boundingBox())!.width).toBeGreaterThan(
    regularSize!.width,
  );

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Download 3D PNG/ }),
  ).toBeDisabled();
  await page.getByRole("button", { name: /Preview schematic SVG/ }).click();
  const preview = page.getByRole("dialog", { name: "Schematic SVG" });
  await expect(preview.getByRole("img", { name: /IgG4.*S228P/ })).toBeVisible();
  const promise = page.waitForEvent("download");
  await preview
    .getByRole("button", { name: "Download SVG", exact: true })
    .click();
  const svg = await promise;
  expect(svg.suggestedFilename()).toBe("IgG4-own-s228p.svg");
  const content = await readFile(await svg.path(), "utf8");
  expect(content).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(content).toContain(">P228</text>");
  expect(content).not.toMatch(/var\(--|<image|oklch\(/);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(present).toBeVisible();
  await expect(readout).toHaveText("EU 228");
  await expect(page).toHaveURL(/eng=s228p/);
});

test("exports line and WebGL PNGs with 2× stage dimensions, geometry and optional caption", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?partner=fcrn&eng=yte&rep=cartoon");
  await expect(page.locator(".partner-tag")).toContainText("4N0U", {
    timeout: 50_000,
  });
  const size = async () =>
    page
      .locator(".view")
      .evaluate((node: HTMLElement) => [
        node.clientWidth * 2,
        node.clientHeight * 2,
      ]);
  const cartoonSize = await size();
  const cartoon = await save(page, /Download 3D PNG/);
  expect(cartoon.filename).toBe("IgG1-1HZH-cartoon-2x.png");
  expect([
    cartoon.bytes.readUInt32BE(16),
    cartoon.bytes.readUInt32BE(20),
  ]).toEqual(cartoonSize);
  const cartoonPixels = await imageContent(page, cartoon.bytes);
  expect(cartoonPixels.scene).toBeGreaterThan(1000);
  expect(cartoonPixels.lowerLeft).toBe(0);

  await page.keyboard.press("Escape");
  await page
    .getByRole("group", { name: "Binding partner" })
    .getByRole("button", { name: "None", exact: true })
    .click();
  await page.getByRole("button", { name: "Line", exact: true }).click();
  const line = await save(page, /Download 3D PNG/);
  expect(line.filename).toBe("IgG1-1HZH-line-2x.png");
  expect([line.bytes.readUInt32BE(16), line.bytes.readUInt32BE(20)]).toEqual(
    await size(),
  );
  expect((await imageContent(page, line.bytes)).scene).toBeGreaterThan(1000);
  await page
    .getByRole("checkbox", { name: "Include figure caption" })
    .uncheck();
  const bare = await save(page, /Download 3D PNG/);
  expect(bare.bytes.equals(line.bytes)).toBe(false);
});
