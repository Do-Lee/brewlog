import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./routes";

for (const route of APP_ROUTES) {
  test(`@a11y ${route} has no serious or critical violations`, async ({
    page,
  }) => {
    await page.goto(route);
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    );
    expect(
      serious.map((violation) => `${violation.id}: ${violation.help}`),
    ).toEqual([]);
  });
}
