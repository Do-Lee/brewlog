import { expect, test } from "@playwright/test";

test("lists the seeded recipes and opens a detail", async ({ page }) => {
  await page.goto("/recipes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("레시피");

  await page.getByText("Hoffmann V60").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Hoffmann V60",
  );
  await expect(page.getByText("단계")).toBeVisible();
  await expect(page.getByRole("button", { name: "타이머 준비" })).toBeVisible();
});

test("a target survives reload and editing without becoming a measurement", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByLabel(/^이름/).fill("목표량 테스트");
  await page.getByLabel("목표 컵 (ml)").fill("321");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText("321 ml")).toBeVisible();
  await page.reload();
  await expect(page.getByText("321 ml")).toBeVisible();
  await page.goto(page.url() + "/edit");
  await expect(page.getByLabel("목표 컵 (ml)")).toHaveValue("321");
});
