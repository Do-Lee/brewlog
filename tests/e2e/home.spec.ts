import { expect, test } from "@playwright/test";

test("choose a recipe, start explicitly and return to the active timer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("홈");
  await expect(page.getByRole("link", { name: /Hoffmann V60/ })).toBeVisible();
  await page.getByRole("button", { name: "레시피 고르기" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("추출할 레시피");
  await page.getByRole("link", { name: /Hoffmann V60/ }).first().click();
  await expect(page).toHaveURL(/\/timer\?recipe=.+/);
  await expect(page.locator(".digital-value")).toHaveText("00:12");
  await expect(page.locator("[data-stream]")).toHaveCount(0);
  await page.getByRole("button", { name: "시작", exact: true }).click();
  await expect(page.locator("[data-stream]")).toHaveCount(1);
  await page.goBack();
  await page.getByRole("button", { name: /추출 이어보기 · Hoffmann V60/ }).click();
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();
});

test("home shows the saved cup and links to its detail", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "빠른 기록" }).click();
  await page.getByLabel("원두 이름").fill("Sidamo");
  await page.getByRole("button", { name: "한 잔 기록하기" }).click();
  await expect(page.getByRole("link", { name: /Sidamo/ })).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("총 1잔 · 사용 중인 원두 1종")).toBeVisible();
  await page.getByRole("link", { name: /Sidamo/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sidamo");
});
