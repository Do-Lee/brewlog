import { expect, test } from "@playwright/test";

test("keeps what was typed across a reload", async ({ page }) => {
  await page.goto("/beans/new");
  await page.getByLabel("이름").fill("초안 원두");
  await page.getByLabel("로스터").fill("초안 로스터");

  // A reload stands in for the session-expiry round trip.
  await page.reload();

  await expect(page.getByLabel("이름")).toHaveValue("초안 원두");
  await expect(page.getByLabel("로스터")).toHaveValue("초안 로스터");
});
