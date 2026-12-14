import { expect, test } from "@playwright/test";
import { APP_ROUTES } from "./routes";

test("English persists across all routes, keeps author text and switches back", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
  await page.screenshot({ path: test.info().outputPath("settings-en.png") });
  for (const path of APP_ROUTES) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (path === "/recipes") await expect(page.getByText("Classic iced pour-over")).toBeVisible();
    if (path === "/timer") await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
    const content = await page.getByRole("main").innerText();
    expect.soft(path === "/settings" ? content.replace("한국어", "") : content, path).not.toMatch(/[가-힣]/);
    for (const width of [320, 360, 390, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect.soft(overflow, path + " " + width).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 320, height: 844 });
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path + " zoom").toBeLessThanOrEqual(0);
  }
  await page.goto("/beans/new");
  await page.getByLabel(/^Name/).fill("나의 원두");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("나의 원두");
  await page.goto("/settings");
  await page.getByRole("button", { name: "한국어" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await page.goto("/beans");
  await expect(page.getByText("나의 원두")).toBeVisible();
});
