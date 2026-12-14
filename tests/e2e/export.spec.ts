import { readFile } from "node:fs/promises";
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

test("an older backup cannot overwrite a newer bean", async ({ page }) => {
  await page.goto("/beans/new");
  await page.getByLabel(/^이름/).fill("최신 원두");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("최신 원두");
  const id = page.url().split("/").pop();
  await page.goto("/settings/data");
  const old = "2020-01-01T00:00:00Z";
  await page.locator("#import-file").setInputFiles({
    name: "old.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      schemaVersion: 1, exportedAt: old,
      tables: { beans: [{ id, name: "이전 원두",
        status: "active", isPrimary: false, bagSizeG: null, notes: null,
        roaster: null, origin: null, process: null, roastLevel: null,
        roastDate: null, openedAt: null, version: 1, localOwnerId: "guest", userId: null,
        updatedAt: old, createdAt: old, deletedAt: null }] },
    })),
  });
  await expect(page.getByText(/충돌이 있어/)).toBeVisible();
  await expect(page.getByRole("button", { name: "가져오기" })).toHaveCount(0);
  await page.goto("/beans");
  await expect(page.getByText("최신 원두")).toBeVisible();
});

test("a real download with starter recipes and child records can be restored", async ({ page, context }) => {
  await page.goto("/beans/new");
  await page.getByLabel(/^이름/).fill("복원용 원두");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("복원용 원두");
  await page.goto("/logs/new");
  await page.getByLabel("실제 컵 (ml)").fill("320");
  await page.getByRole("button", { name: "저장" }).click();
  await page.locator('a[href^="/logs/"]').first().click();
  await page.getByRole("button", { name: "테이스팅 추가" }).click();
  await page.getByRole("button", { name: /과일/ }).first().click();
  await page.getByLabel("레몬").check();
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page).toHaveURL(/\/logs\/[^/]+$/);
  await expect(page.getByText("내 평가", { exact: true })).toBeVisible();
  await expect(page.getByText("과일 · 레몬")).toBeVisible();
  await page.goto("/settings/data");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "내보내기" }).click();
  const file = test.info().outputPath("backup.json");
  await (await pending).saveAs(file);
  const { tables } = JSON.parse(await readFile(file, "utf8"));
  expect(tables.tastings).toHaveLength(1);
  expect(tables.flavor_notes).toMatchObject([{ tastingId: tables.tastings[0].id, detailKey: "lemon" }]);
  const fresh = await context.browser()!.newPage({ baseURL: new URL(page.url()).origin });
  try {
    await fresh.goto("/settings/data");
    await fresh.locator("#import-file").setInputFiles(file);
    await fresh.getByLabel("덮어쓰기를 이해했어요").check({ timeout: 5000 });
    await fresh.getByRole("button", { name: "가져오기" }).click();
    await expect(fresh.getByText(/개를 가져왔어요/)).toBeVisible();
    await fresh.goto("/logs");
    await fresh.locator('a[href^="/logs/"]').first().click();
    await expect(fresh.getByText("과일 · 레몬")).toBeVisible();
    await expect(fresh.getByText("320 ml")).toBeVisible();
  } finally {
    await fresh.close();
  }
});
