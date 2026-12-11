import { expect, test } from "@playwright/test";

test("local records keep working while offline", async ({ page, context }) => {
  await page.goto("/beans");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("원두");

  await context.setOffline(true);
  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill("오프라인 원두");
  await page.getByRole("button", { name: "저장" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "오프라인 원두",
  );
  await context.setOffline(false);
});
