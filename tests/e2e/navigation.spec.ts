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
    await expect(page.getByText(/라이브러리|Library/)).toBeHidden();
    await expect(page.getByText(/장비|Equipment/, { exact: true })).toBeHidden();

    // Settings stays reachable on mobile via the top bar shortcut.
    await expect(
      page
        .getByRole("navigation", { name: "Top navigation" })
        .getByRole("link", { name: /설정|Settings/ }),
    ).toBeVisible();
  });

  test("no internal copy leaks into settings or timer", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByText("Phase 6")).toHaveCount(0);
    await expect(page.getByText("언어")).toHaveCount(0);

    await page.goto("/timer");
    await expect(page.getByText("Select...")).toHaveCount(0);
    await expect(page.getByText(/마감 시각에서 현재 시각을 뺀/)).toHaveCount(0);
  });

  test("1280px shows side nav and no bottom tabs", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");

    await expect(page.getByText(/라이브러리|Library/)).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "주요 화면" }),
    ).toBeHidden();
  });
});
