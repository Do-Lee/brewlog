import { expect, test } from "@playwright/test";

test("home renders the app shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("BrewLog");
});
