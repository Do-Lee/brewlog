import { expect, test } from "@playwright/test";

test.describe("navigation shell by width", () => {
  test("390px shows bottom tabs only, no side nav in flow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const bottomNav = page.getByRole("navigation", { name: "주요 화면" });
    await expect(bottomNav).toBeVisible();
    const tabs = bottomNav.getByRole("link");
    await expect(tabs).toHaveCount(5);
    for (const tab of await tabs.all()) {
      const box = await tab.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }

    // Side navigation must not spill into the page flow on mobile.
    await expect(tabs).toHaveText(["홈","레시피","일지","원두","MY"]);
    await expect(page.getByText(/장비|Equipment/, { exact: true })).toBeHidden();
    await tabs.nth(3).click();
    await expect(page).toHaveURL(/\/beans$/);
    await expect(tabs.nth(3)).toHaveAttribute("aria-current","page");

    await tabs.nth(4).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("MY");
    await page.getByRole("link", {name:/^장비/}).click();
    await expect(tabs.nth(4)).toHaveAttribute("aria-current","page");
    await page.goBack();
    await page.getByRole("link", {name:/^물 브랜드/}).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("물 브랜드");
    await expect(tabs.nth(4)).toHaveAttribute("aria-current","page");
    await bottomNav.getByRole("link", {name:"레시피", exact:true}).click();
    await page.getByRole("button",{name:"레시피 관리"}).click();
    await expect(page).toHaveURL(/\/recipes$/);
    await expect(tabs.nth(1)).toHaveAttribute("aria-current","page");

    // Settings stays reachable on mobile via the top bar shortcut.
    await expect(
      page
        .getByRole("navigation", { name: /상단 탐색|Top navigation/ })
        .getByRole("link", { name: /설정|Settings/ }),
    ).toBeVisible();
  });

  test("no internal copy leaks into settings or timer", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByText("Phase 6")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "English" })).toBeVisible();

    await page.goto("/timer");
    await expect(page.getByText("Select...")).toHaveCount(0);
    await expect(page.getByText(/마감 시각에서 현재 시각을 뺀/)).toHaveCount(0);
  });

  test("390px form submit clears the bottom tab bar at max scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/beans/new");
    await page.getByLabel("이름").fill("가드 원두");
    const save = page.getByRole("button", { name: "저장" });
    await save.evaluate((el) => {
      const scroller = document.querySelector(".astryx-layout-content");
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
      el.scrollIntoView({ block: "center" });
    });
    await save.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("가드 원두");
  });

  test("1280px shows side nav and no bottom tabs", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");

    await expect(page.getByRole("link", {name:"MY", exact:true})).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "주요 화면" }),
    ).toBeHidden();
  });
});
