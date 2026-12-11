import { expect, test } from "@playwright/test";

import { APP_ROUTES as ROUTES } from "./routes";

/**
 * Reports the content height against DESIGN.md's 1.5 viewport scroll budget.
 * It records, it does not fail: over-budget screens are triaged in the phase doc.
 */
test("reports scroll height per route against the 1.5 viewport budget", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "measure once");
  await page.setViewportSize({ width: 390, height: 844 });

  const rows: string[] = [];
  for (const route of ROUTES) {
    await page.goto(route);
    await page.waitForTimeout(400);
    const { height, viewport, heading } = await page.evaluate(() => {
      // AppShell fills the viewport; the content region is the scrolling box.
      // The mobile nav spacer is shell chrome (tab-bar clearance), not
      // content, so it is excluded from the budget.
      const region = document.querySelector(".astryx-layout-content");
      const spacer = document.querySelector(".mobile-nav-spacer");
      const spacerHeight = spacer ? spacer.getBoundingClientRect().height : 0;
      return {
        height: region
          ? region.scrollHeight - spacerHeight
          : document.documentElement.scrollHeight,
        viewport: region ? region.clientHeight : window.innerHeight,
        heading: document.querySelector("h1")?.textContent ?? "(no h1)",
      };
    });
    const ratio = height / viewport;
    rows.push(
      `${ratio >= 1.5 ? "OVER" : "ok  "} ${ratio.toFixed(2)}x ${height}px ${route} · ${heading}`,
    );
  }

  console.log(
    `\nScroll budget (390x844, budget ${Math.round(844 * 1.5)}px)\n${rows.join("\n")}`,
  );
  expect(rows).toHaveLength(ROUTES.length);
});
