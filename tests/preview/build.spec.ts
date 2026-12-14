import { test, expect } from "@playwright/test";
import { APP_ROUTES } from "../e2e/routes";

test("production home defers account code and every route loads", async ({
  page,
}) => {
  const errors: string[] = [];
  const scripts: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (response) => {
    if (response.request().resourceType() === "script")
      scripts.push(response.url());
  });
  await page.goto("/");
  await expect(
    page.getByRole("button", {name:"레시피 고르기"}),
  ).toBeVisible();
  expect(
    scripts.some((url) =>
      /\/(?:auth|AccountScreens|SettingsScreens|StatsScreens)-/.test(url),
    ),
  ).toBe(false);
  await page.getByRole("link", { name: "설정", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("설정");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  for (const path of APP_ROUTES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("an offline tab can enter the library, add beans and reach quick log", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", {name:"레시피 고르기"}),
  ).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("link", { name: "원두", exact: true }).first().click();
  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel(/^이름/).fill("오프라인 검증");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "오프라인 검증",
  );
  await page.getByRole("link", { name: "일지", exact: true }).first().click();
  await page.getByRole("button", { name: "브루 기록" }).click();
  await page.getByLabel("실제 컵 (ml)").fill("301");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("일지");
});

test("a missing optional route does not take down offline capture", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", {name:"레시피 고르기"}),
  ).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("link", { name: "설정", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "화면을 열 수 없어요",
  );
  await page.getByRole("link", { name: "일지", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("일지");
});

test("offline timer carries the selected starter into the new log", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "일지", exact: true }).first().click();
  await page.getByRole("button", { name: "원두 상세 등록" }).click();
  await page.getByLabel(/^이름/).fill("오프라인");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByLabel("실제 컵")).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("link", { name: "레시피", exact: true }).first().click();
  await page.getByRole("link", { name: /Hoffmann V60/ }).first().click();
  await page.getByText("기록 및 리셋").click();
  await page.getByRole("button", { name: "기록 작성" }).click();
  await expect(
    page.getByText(/시작 당시 계획/),
  ).toBeVisible();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(1);
});
