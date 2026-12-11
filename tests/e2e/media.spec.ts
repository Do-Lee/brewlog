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

test("mobile chrome text meets AA contrast", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "measure once");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");

  const results = await page.evaluate(() => {
    type Rgba = [number, number, number, number];
    const parse = (value: string): Rgba => {
      const numbers = (value.match(/[\d.]+/g) ?? []).map(Number);
      if (value.startsWith("color(srgb")) {
        return [
          numbers[0] * 255,
          numbers[1] * 255,
          numbers[2] * 255,
          numbers[3] ?? 1,
        ];
      }
      return [numbers[0] ?? 0, numbers[1] ?? 0, numbers[2] ?? 0, numbers[3] ?? 1];
    };
    const blend = (fg: Rgba, bg: number[]): number[] => {
      const a = fg[3];
      return [
        fg[0] * a + bg[0] * (1 - a),
        fg[1] * a + bg[1] * (1 - a),
        fg[2] * a + bg[2] * (1 - a),
      ];
    };
    const luminance = (rgb: number[]): number => {
      const [r, g, b] = rgb.map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: number[], b: number[]): number => {
      const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (high + 0.05) / (low + 0.05);
    };

    const pageBg = blend(parse(getComputedStyle(document.body).backgroundColor), [
      255, 255, 255,
    ]);

    return [
      ...document.querySelectorAll(
        "p, a, button",
      ),
    ].map((element) => {
      let bgElement: Element | null = element;
      let background: Rgba = [0, 0, 0, 0];
      while (bgElement) {
        const candidate = parse(getComputedStyle(bgElement).backgroundColor);
        if (candidate[3] > 0) {
          background = candidate;
          break;
        }
        bgElement = bgElement.parentElement;
      }
      const effectiveBg = blend(background, pageBg);
      const foreground = blend(parse(getComputedStyle(element).color), effectiveBg);
      return {
        text: element.textContent?.trim() ?? "",
        fg: getComputedStyle(element).color,
        bg: effectiveBg.map((value) => Math.round(value)).join(","),
        ratio: contrast(foreground, effectiveBg),
      };
    });
  });

  expect(results.length).toBeGreaterThan(0);
  for (const entry of results) {
    expect(
      entry.ratio,
      `${entry.text} (${entry.fg} on rgb(${entry.bg}))`,
    ).toBeGreaterThanOrEqual(4.5);
  }
});

test("self-hosted Figtree is registered", async ({ page }) => {
  await page.goto("/");
  const loaded = await page.evaluate(async () => {
    await document.fonts.load('16px "Figtree Variable"');
    await document.fonts.ready;
    return document.fonts.check('16px "Figtree Variable"');
  });
  expect(loaded).toBe(true);
});

test("reduced motion removes transform movement but keeps short color transitions", async ({
  page,
}) => {
  // DESIGN.md §3 Motion: reduce movement (200ms cap), do not blanket-kill
  // every transition. Transform-based motion collapses; color/opacity
  // transitions that carry meaning may remain within the cap.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const result = await page.evaluate(() => {
    let longestTransform = 0;
    let longestTransition = 0;
    for (const element of document.querySelectorAll("*")) {
      const style = getComputedStyle(element);
      const props = style.transitionProperty.split(",").map((s) => s.trim());
      const durations = style.transitionDuration
        .split(",")
        .map((s) => parseFloat(s) || 0);
      props.forEach((prop, i) => {
        const duration = durations[i % durations.length] || 0;
        longestTransition = Math.max(longestTransition, duration);
        if (["transform", "translate", "scale", "rotate"].includes(prop)) {
          longestTransform = Math.max(longestTransform, duration);
        }
      });
    }
    return { longestTransform, longestTransition };
  });
  expect(result.longestTransform).toBeLessThan(0.05);
  expect(result.longestTransition).toBeLessThanOrEqual(0.2);
});
