import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/recipes");
  await page.getByText("Hoffmann V60", { exact: true }).first().click();
});
test("bed follows time, freezes on pause, stops at swirl and advances hands-free", async ({
  page,
}) => {
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await tap("타이머 준비");
  await tap("추출 안내 설정");
  await page.getByLabel("단계 자동 진행").check();
  await tap("위에서 보기");
  await page.clock.install();
  await tap("시작");
  const marker = page.locator("[data-pour-position]");
  const first = await marker.getAttribute("transform");
  await page.clock.fastForward(4000);
  await tap("일시정지");
  const paused = await marker.getAttribute("transform");
  expect(paused).not.toBe(first);
  await page.clock.fastForward(7000);
  expect(await marker.getAttribute("transform")).toBe(paused);
  await tap("재개");
  await page.clock.fastForward(8500);
  await expect(marker).toHaveCount(0);
  await expect(
    page.getByText("붓기를 멈추고 스월", { exact: true }),
  ).toBeVisible();
  await page.clock.fastForward(34000);
  await expect(page.locator(".digital-target")).toContainText("300 g");
  await expect(page.locator(".pour-readout")).toContainText("8 g/s");
});
test("saved pattern and active seconds survive reload and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "편집", exact: true }).click();
  await page
    .getByText(/붓는 방법 · 자동/)
    .first()
    .click();
  await page.getByLabel("붓는 시간 (초)").first().fill("50");
  await expect(
    page.getByRole("alert").filter({ hasText: "단계 시간" }),
  ).toBeVisible();
  await page.getByLabel("붓는 시간 (초)").first().fill("10");
  await page.getByRole("combobox", { name: "붓는 방법" }).first().click();
  await page.getByRole("option", { name: "중앙에 고정" }).click();
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await page.getByText("붓기 미리보기").waitFor();
  await page.reload();
  await page.getByText("붓기 미리보기").click();
  await expect(page.locator("[data-pour-position]")).toHaveAttribute(
    "data-pour-position",
    "center",
  );
  await expect(page.getByText(/10초 붓기 · 35초 대기/)).toBeVisible();
});
test("closed guide stops playback and leaves only the recipe fields mounted", async ({
  page,
}) => {
  const preview = page.getByText("붓기 미리보기");
  await expect(page.locator(".coffee-bed")).toHaveCount(0);
  await preview.click();
  await page.getByRole("button", { name: "재생", exact: true }).click();
  await expect(page.locator(".coffee-bed polyline")).toHaveAttribute(
    "stroke-dasharray",
    "3 6",
  );
  await preview.click();
  await expect(page.locator(".coffee-bed")).toHaveCount(0);
  await page.getByRole("button", { name: "편집", exact: true }).click();
  await expect(page.getByLabel("붓는 시간 (초)")).toHaveCount(0);
});
test("small screen shows pour deadline, scale target and delayed start together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await tap("타이머 준비");
  const stream = page.locator("[data-stream]");
  await expect(stream).toHaveCount(0);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 3000));
  await tap("시작");
  await page.clock.fastForward(6000);
  await expect(stream).toHaveCount(1);
  await expect(page.locator(".digital-value")).toHaveText("00:06");
  await expect(page.locator(".pour-metrics")).toContainText("30 g");
  await expect(page.locator(".pour-readout")).toContainText("5 g/s");
  await expect(page.locator(".bottom-nav")).toBeHidden();
  const edge = page.viewportSize()!.height;
  for (const selector of [
    ".coffee-bed",
    ".digital-value",
    ".pour-readout",
    ".timer-action-bar",
  ]) {
    const box = (await page.locator(selector).boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(edge);
  }
  await page.clock.fastForward(6000);
  await expect(stream).toHaveCount(0);
  await expect(page.locator(".digital-value")).toHaveText("00:03");
  await page.clock.fastForward(35000);
  await expect(stream).toHaveCount(0);
  await tap("다음 붓기 시작");
  await page.clock.fastForward(15000);
  await expect(page.locator(".pour-metrics")).toContainText("180 g");
  await expect(page.getByText(/01:17에 붓기 종료/)).toBeVisible();
  await expect(page.getByText(/1:15까지/)).toHaveCount(0);
});
test("reduced motion shows a static directional trail without running water", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("타이머 준비").click();
  await page.getByRole("button", { name: "시작", exact: true }).click();
  await expect(page.locator("[data-stream]")).toHaveCount(0);
  await expect(
    page.locator(".coffee-bed path[stroke-linejoin=round]"),
  ).toHaveCount(2);
  await expect(page.locator(".coffee-bed polyline")).toBeVisible();
});
