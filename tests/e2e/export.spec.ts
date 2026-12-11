import { expect, test } from "@playwright/test";

test("exports a JSON backup from data management", async ({ page }) => {
  await page.goto("/settings/data");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "데이터 관리",
  );

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "내보내기" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toContain("brewlog-backup");
});
