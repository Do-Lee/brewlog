import { expect, test } from "@playwright/test";

test("saves a quick log and lists it", async ({ page }) => {
  // A log needs a bean, so create one first.
  await page.goto("/beans");
  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill("테스트 원두");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "테스트 원두",
  );

  await page.goto("/logs/new");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("빠른 기록");
  await page.getByLabel("실제 컵 (ml)").fill("420");
  await page.getByRole("button", { name: "저장" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("기록");
  await expect(
    page.getByText("아직 기록이 없어요. 첫 브루를 남겨 보세요."),
  ).toHaveCount(0);

  // Open the saved log and add a tasting with one flavor.
  await page.locator('a[href^="/logs/"]').first().click();
  await page.getByRole("button", { name: "테이스팅 추가" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("테이스팅");
  await page.locator("details.flavor-section summary").first().click();
  await page
    .locator('details.flavor-section input[type="checkbox"]')
    .first()
    .check();
  await page.getByRole("button", { name: "저장", exact: true }).click();

  await expect(page).toHaveURL(/\/logs\/[^/]+$/);
  await expect(page.getByText("내 평가", { exact: true })).toBeVisible();
});

test("timer starts, pauses and moves to the next step", async ({ page }) => {
  // Correct but can be slow when the width matrix runs in parallel.
  test.slow();
  await page.goto("/timer");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "브루 타이머",
  );

  await page.getByRole("button", { name: "시작" }).click();
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();
  await page.getByRole("button", { name: "일시정지" }).click();

  await page.getByRole("button", { name: "다음 단계" }).click();
  await expect(page.getByText(/단계로 이동했어요/)).toBeVisible();
});
