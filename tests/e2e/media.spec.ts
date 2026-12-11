import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./routes";

test.describe("dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("every route renders without horizontal scroll", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "measure once");
    test.setTimeout(120_000);

    const failures: string[] = [];
    for (const route of APP_ROUTES) {
      await page.goto(route);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      if (overflow > 0) failures.push(`${route}: +${overflow}px`);
    }
    expect(failures).toEqual([]);
  });
});

test("reduced motion leaves no running animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForTimeout(300);
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  expect(running).toBe(0);
});
