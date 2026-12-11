import { expect, test } from "@playwright/test";

test("skip link is the first tab stop and targets main", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => ({
    text: document.activeElement?.textContent?.trim(),
    href: document.activeElement?.getAttribute("href"),
  }));
  expect(first.text).toContain("Skip to content");
  if (browserName !== "webkit") {
    expect(first.href).toBe("#astryx-app-shell-main");
  }

  await page.keyboard.press("Enter");
  if (browserName !== "webkit") {
    // WebKit (Safari) does not move focus to a fragment target; Chrome does.
    const activeId = await page.evaluate(() => document.activeElement?.id);
    expect(activeId).toBe("astryx-app-shell-main");
  }
});

test("keyboard activates navigation", async ({ page }) => {
  await page.goto("/");
  const beans = page.getByRole("link", { name: "Beans" }).first();
  await beans.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("원두");
});

test("deep link reloads and back returns to the previous screen", async ({
  page,
}) => {
  await page.goto("/recipes");
  await page.getByText("Hoffmann V60").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Hoffmann V60",
  );

  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("레시피");

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("레시피");
});
