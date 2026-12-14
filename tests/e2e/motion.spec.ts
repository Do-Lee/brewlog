import { expect, test } from "@playwright/test";

test("bottom tab press gives scale feedback", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const tab = page.locator(".bottom-nav__link").first();
  const box = await tab.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  const transform = await tab.evaluate((el) => getComputedStyle(el).transform);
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
  const progressDuration = await page
    .locator(".action-progress")
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(progressDuration).toBe("0s");
});

test("flavor category opens by keyboard and focus lands on a chip", async ({
  page,
}) => {
  await page.goto("/beans/new");
  await page.getByText(/향미 고르기/).click();
  const header = page.getByRole("button", { name: /과일/ }).first();
  await header.focus();
  await page.keyboard.press("Enter");
  await expect(header).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByLabel("레몬")).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Escape");
  await expect(header).toBeFocused();
  await expect(header).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText("과일 · 레몬")).toBeVisible();
});

test("wheel keeps multiple categories through switching and zoom", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/beans/new");
  await page.getByText(/향미 고르기/).click();
  const slices = page.locator(".flavor-sector");
  await expect(slices).toHaveCount(9);
  await slices.first().click();
  await page.getByRole("checkbox", { name: "레몬" }).check();
  await slices.nth(1).click();
  await page.getByRole("checkbox", { name: "자스민" }).check();
  await expect(page.getByLabel("레몬", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "과일 · 레몬 제거" }),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(slices.nth(1)).toHaveCSS("transform", "none");
  await page
    .locator(".flavor-wheel")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: info.outputPath("wheel.png") });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expect(page.locator(".flavor-card")).toHaveCount(9);
  await expect(page.getByRole("checkbox", { name: "자스민" })).toBeChecked();
  await page.getByRole("button", { name: "전체 해제" }).click();
  await expect(
    page.getByRole("checkbox", { name: "자스민" }),
  ).not.toBeChecked();
});
