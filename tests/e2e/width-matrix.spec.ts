import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./routes";

const WIDTHS = [320, 360, 390, 768, 1280];

test("every route fits the width matrix without horizontal scroll", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "measure once");
  test.setTimeout(180_000);

  const failures: string[] = [];
  for (const route of APP_ROUTES) {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(route);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      if (overflow > 0) failures.push(`${route} at ${width}px: +${overflow}px`);
    }
  }

  // 200% text zoom at phone width (WCAG reflow approximation: rem-based layout).
  await page.setViewportSize({ width: 390, height: 800 });
  for (const route of APP_ROUTES) {
    await page.goto(route);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    if (overflow > 0) failures.push(`${route} at 390px / 200% text: +${overflow}px`);
  }

  expect(failures).toEqual([]);
});
