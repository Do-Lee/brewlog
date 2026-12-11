import { expect, test } from "@playwright/test";

test("creates a bean, opens its detail and deletes it", async ({ page }) => {
  await page.goto("/beans");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("원두");

  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill("테스트 원두");
  await page.getByLabel("로스터").fill("테스트 로스터");
  await page.getByRole("button", { name: "저장" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "테스트 원두",
  );
  await expect(page.getByText("테스트 로스터").first()).toBeVisible();

  await page.getByRole("button", { name: "삭제" }).click();
  await page.getByRole("button", { name: "정말 삭제" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("원두");
});
