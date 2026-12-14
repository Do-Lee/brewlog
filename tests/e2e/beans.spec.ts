import { expect, test } from "@playwright/test";

test("creates a bean, opens its detail and deletes it", async ({ page }) => {
  await page.goto("/beans");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("원두");

  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill("테스트 원두");
  await page.getByLabel("로스터").fill("테스트 로스터");
  // Pick a roaster flavor on the form; it must survive on the detail screen.
  await page.getByText(/향미 고르기/).click();
  await page.getByRole("button", { name: /과일/ }).first().click();
  await page.getByLabel("레몬").check();
  await page.getByRole("button", { name: "저장" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "테스트 원두",
  );
  await expect(page.getByText("테스트 로스터").first()).toBeVisible();
  await expect(page.getByText("과일 · 레몬")).toBeVisible();

  // Editing and removing the chip clears it from the detail screen.
  await page.getByRole("button", { name: "편집" }).click();
  await page.getByText(/향미 고르기/).click();
  await expect(page.getByText("과일 · 레몬")).toBeVisible();
  await page.getByRole("button", { name: "과일 · 레몬 제거" }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText("로스터 표기 향미",{exact:true})).toHaveCount(0);
  await expect(page.getByText(/레몬/)).toHaveCount(0);

  await page.getByRole("button", { name: "삭제" }).click();
  await page.getByRole("button", { name: "정말 삭제" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("원두");
});
