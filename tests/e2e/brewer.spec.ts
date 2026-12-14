import { expect, test } from "@playwright/test";

test("digital timer tracks the current action and starts the next pour immediately", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/recipes");
  await page.getByText("Hoffmann V60").first().click();
  await page.getByRole("button", { name: "타이머 준비" }).click();
  await expect(page.locator(".digital-value")).toHaveText("00:12");
  await page.clock.install();
  await page.getByRole("button", { name: "시작", exact: true }).click();
  await page.clock.fastForward(12000);
  await expect(page.locator(".action-progress")).toBeVisible();
  await expect(page.locator(".digital-value")).toHaveText("00:03");
  await expect(page.locator(".timer-ring")).toHaveCount(0);
  await expect(page.getByText(/전체 경과 00:12/)).toBeVisible();
  const pausedAt = await page
    .getByRole("button", { name: "일시정지" })
    .boundingBox();
  await page.clock.fastForward(35000);
  await expect(page.locator(".scale-value")).toHaveText("60 g");
  await expect(page.locator(".digital-target")).toContainText("+240 g");
  await expect(page.locator(".digital-target")).toContainText(
    "다음 목표 300 g",
  );
  const nextAt = await page
    .getByRole("button", { name: "다음 붓기 시작" })
    .boundingBox();
  expect(nextAt?.y).toBe(pausedAt?.y);
  await page.getByRole("button", { name: "다음 붓기 시작" }).click();
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible();
  await page.clock.fastForward(3000);
  await page.getByText("기록 및 리셋").click();
  await page.getByRole("button", { name: "기록 작성" }).click();
  await expect(page.getByText("시간 미적용")).toBeVisible();
  await page.getByRole("button", { name: /전체 경과 적용/ }).click();
  await page.getByText("시간 직접 입력").click();
  await expect(page.getByLabel("브루 시간")).toHaveValue(/^00:5\d$/);
});

test("measured mass, grind, time and decimal steps survive reload", async ({
  page,
}) => {
  await page.goto("/beans/new");
  await page.getByLabel(/^이름/).fill("Guji");
  const save = page.getByRole("button", { name: "저장", exact: true });
  await save.click();
  await page.waitForURL(/beans\/(?!new).+/);
  await page.goto("/logs/new");
  await page.getByLabel("브루 시간").fill("2:45");
  await page.getByRole("button", { name: "무게도 기록" }).click();
  await page.getByLabel("추출 음료 무게").fill("240");
  await page.getByLabel("실제 컵").fill("250");
  await page.getByText("세부 측정값").click();
  await page.getByLabel("분쇄 세팅").fill("22 clicks");
  await page.getByRole("textbox", { name: "원두 (g)" }).fill("18");
  await page.getByRole("button", { name: /0.1g 늘리기/ }).click();
  await expect(page.getByRole("textbox", { name: "원두 (g)" })).toHaveValue(
    "18.1",
  );
  await page.getByRole("button", { name: /0.1g 줄이기/ }).click();
  await page.getByLabel("TDS (%)").fill("1.35");
  await save.click();
  await page.locator('a[href^="/logs/"]').first().click();
  await page.waitForURL(/logs\/(?!new).+/);
  await page.reload();
  for (const value of ["240 g", "250 ml", "22 clicks", "18%", "02:45"]) {
    await expect(page.getByText(value, { exact: true }).first()).toBeVisible();
  }
});
