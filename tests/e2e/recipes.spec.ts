import { expect, test } from "@playwright/test";

test("lists the seeded recipes and opens a detail", async ({ page }) => {
  await page.goto("/recipes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("레시피");

  await page.getByText("Hoffmann V60").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Hoffmann V60",
  );
  await expect(page.getByText("단계")).toBeVisible();
  await expect(page.getByRole("button", { name: "타이머 시작" })).toBeVisible();
});
