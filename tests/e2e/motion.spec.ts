import { expect, test } from "@playwright/test";

test("bottom tab press gives scale feedback", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const tab = page.locator(".bottom-nav__link").first();
  const box = await tab.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  const transform = await tab.evaluate(
    (el) => getComputedStyle(el).transform,
  );
  await page.mouse.up();
  expect(transform).not.toBe("none");
});

test("reduced motion drops transform motion but keeps color transitions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ media: "screen", reducedMotion: "reduce" });
  await page.goto("/");

  const tabStyle = await page
    .locator(".bottom-nav__link")
    .first()
    .evaluate((el) => {
      const cs = getComputedStyle(el);
      return { props: cs.transitionProperty, dur: cs.transitionDuration };
    });
  expect(tabStyle.props).not.toContain("transform");
  expect(tabStyle.props).toContain("color");

  await page.goto("/timer");
  const ringDuration = await page
    .locator(".timer-ring__progress")
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(ringDuration).toBe("0s");
});

test("flavor card opens by keyboard and focus lands on a chip", async ({
  page,
}) => {
  await page.goto("/beans/new");
  await page.getByText(/향미 고르기/).click();
  const header = page.getByRole("button", { name: /과일/ }).first();
  await header.focus();
  await page.keyboard.press("Enter");
  await expect(header).toHaveAttribute("aria-expanded", "true");
  const focused = await page.evaluate(
    () => document.activeElement?.textContent?.trim() ?? "",
  );
  expect(focused).toContain("레몬");
});
