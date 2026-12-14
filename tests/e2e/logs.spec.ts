import { expect, test } from "@playwright/test";

test("saves a quick log and lists it", async ({ page }) => {
  // A log needs a bean, so create one first.
  await page.goto("/beans");
  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill("테스트 원두");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "테스트 원두",
  );

  await page.goto("/logs/new");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("빠른 기록");
  await page.getByLabel("실제 컵 (ml)").fill("420");
  await page.getByRole("button", { name: "저장" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("일지");
  await expect(page.getByText("아직 기록이 없어요")).toHaveCount(0);

  // Open the saved log and add a tasting with one flavor.
  await page.locator('a[href^="/logs/"]').first().click();
  await page.getByRole("button", { name: "테이스팅 추가" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("테이스팅");
  // Flavor cards open one at a time; the summary chip can be removed.
  const fruityCard = page.getByRole("button", { name: /과일/ }).first();
  await fruityCard.click();
  await expect(fruityCard).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: /꽃/ }).first().click();
  await expect(fruityCard).toHaveAttribute("aria-expanded", "false");
  await fruityCard.click();
  await page.getByLabel("레몬").check();
  await expect(page.getByText("과일 · 레몬")).toBeVisible();
  await page.getByRole("button", { name: "과일 · 레몬 제거" }).click();
  await expect(page.getByText("과일 · 레몬")).toHaveCount(0);
  await page.getByLabel("레몬").check();

  await page.getByRole("button", {name:"목록 보기"}).click();
  await expect(page.getByRole("checkbox", {name:"레몬"})).toBeChecked();
  // Rendered contrast of every flavor card's text over its wheel tint.
  const contrasts = await page.evaluate(() => {
    const parse = (value: string): number[] => {
      const numbers = (value.match(/[\d.]+/g) ?? []).map(Number);
      return value.startsWith("color(srgb")
        ? numbers.slice(0, 3).map((n) => n * 255)
        : numbers.slice(0, 3);
    };
    const luminance = (rgb: number[]): number => {
      const [r, g, b] = rgb.map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: number[], b: number[]): number => {
      const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (high + 0.05) / (low + 0.05);
    };
    return [...document.querySelectorAll(".flavor-card")].map((el) => {
      const header = el.querySelector(".flavor-card__header") ?? el;
      const fg = getComputedStyle(header).color;
      const bg = getComputedStyle(el).backgroundColor;
      return { text: header.textContent?.trim() ?? "", fg, bg, ratio: ratio(parse(fg), parse(bg)) };
    });
  });
  expect(contrasts).toHaveLength(9);
  for (const entry of contrasts) {
    expect(
      entry.ratio,
      `${entry.text} (${entry.fg} on ${entry.bg})`,
    ).toBeGreaterThanOrEqual(4.5);
  }

  await page.getByRole("button", { name: "저장", exact: true }).click();

  await expect(page).toHaveURL(/\/logs\/[^/]+$/);
  await expect(page.getByText("내 평가", { exact: true })).toBeVisible();
  // The record card shows the Korean flavor chip, never raw catalog keys.
  await expect(page.getByText("과일 · 레몬")).toBeVisible();
  await expect(page.getByText(/fruity/)).toHaveCount(0);
  await expect(page.getByText(/lemon/)).toHaveCount(0);
});

test("timer starts, pauses and moves to the next step", async ({ page }) => {
  // Correct but can be slow when the width matrix runs in parallel.
  test.slow();
  await page.goto("/timer");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "브루 타이머",
  );

  await page.getByRole("button", { name: "시작" }).click();
  // WebKit under parallel load can take >5s to flip the label after click.
  await expect(page.getByRole("button", { name: "일시정지" })).toBeVisible({
    timeout: 15_000,
  });

  const progress = page.locator(".action-progress");
  const initial = Number(await progress.getAttribute("value"));
  await expect.poll(async()=>Number(await progress.getAttribute("value")),{timeout:10000}).toBeGreaterThan(initial);

  await page.getByRole("button", { name: "일시정지" }).click();

  await page.getByRole("button", { name: "현재 단계 건너뛰기" }).click();
  await expect(page.getByText(/단계로 이동했어요/)).toBeVisible();
});
