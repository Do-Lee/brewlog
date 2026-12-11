import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function pick(page: Page, label: string, option: RegExp) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option }).first().click();
}

async function createBean(page: Page, name: string) {
  await page.goto("/beans");
  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill(name);
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    name.slice(0, 10),
  );
}

test("long bean name does not break layout at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const longName =
    "에티오피아 구지 프리미엄 워시드 싱글 오리진 원두 ABCDEFGHIJKLMNOPQRSTUVWXYZ ☕🫘";
  await createBean(page, longName);
  await page.screenshot({ path: "docs/qa/2026-12-11-adv/long-name-320.png" });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("numeric assault renders no NaN or negative values on detail: negative, zero and text values never render NaN", async ({
  page,
}) => {
  await createBean(page, "수치 테스트 원두");
  await page.goto("/logs/new");
  await pick(page, "원두", /수치 테스트 원두/);
  await pick(page, "레시피", /클래식/);
  await page.getByLabel("원두 (g)").fill("-5");
  await page.getByLabel("물 (g)").fill("0");
  await page.getByLabel("수온 (°C)").fill("abc");
  await page.getByLabel("실제 컵 (ml)").fill("-100");
  await page.getByRole("button", { name: "저장" }).click();
  await page.waitForURL(/\/logs$/);
  await page.locator('a[href^="/logs/"]').first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toContain("NaN");
  expect(bodyText).not.toContain("Infinity");
  expect(bodyText).not.toContain("-5 g");
});

test("double submit creates exactly one log creates exactly one log", async ({ page }) => {
  await createBean(page, "중복 테스트 원두");
  await page.goto("/logs/new");
  await pick(page, "원두", /중복 테스트 원두/);
  await pick(page, "레시피", /클래식/);
  await page.getByLabel("실제 컵 (ml)").fill("420");
  const save = page.getByRole("button", { name: "저장" });
  await save.click();
  await save.click({ timeout: 2000 }).catch(() => undefined);
  await page.goto("/logs");
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(1);
});

test("quick log input survives reload (draft)", async ({ page }) => {
  await createBean(page, "초안 테스트 원두");
  await page.goto("/logs/new");
  await page.getByLabel("실제 컵 (ml)").fill("333");
  await page.reload();
  await expect(page.getByLabel("실제 컵 (ml)")).toHaveValue("333");
});

test("deleting a bean leaves its logs readable leaves its logs readable", async ({ page }) => {
  await createBean(page, "삭제될 원두");
  await page.goto("/logs/new");
  await pick(page, "원두", /삭제될 원두/);
  await pick(page, "레시피", /클래식/);
  await page.getByLabel("실제 컵 (ml)").fill("420");
  await page.getByRole("button", { name: "저장" }).click();
  await page.goto("/beans");
  await page.getByRole("link", { name: /삭제될 원두/ }).click();
  await page.getByRole("button", { name: "삭제" }).click();
  await page.getByRole("button", { name: "정말 삭제" }).click();
  await page.goto("/logs");
  await page.locator('a[href^="/logs/"]').first().click();
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toContain("undefined");
  expect(bodyText).not.toContain("NaN");
});

test("200% text at 390px keeps timer start reachable at 390px keeps timer start reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/timer");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: "docs/qa/2026-12-11-adv/timer-zoom200.png" });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const start = page.getByRole("button", { name: "시작" });
  await start.scrollIntoViewIfNeeded();
  await expect(start).toBeVisible();
});

test("recipe form input survives reload (draft)", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByLabel("이름").fill("초안 레시피");
  await page.reload();
  await expect(page.getByLabel("이름")).toHaveValue("초안 레시피");
});
