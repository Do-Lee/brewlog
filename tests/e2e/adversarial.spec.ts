import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function pick(page: Page, label: string, option: RegExp) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option }).first().click();
}

async function createBean(page: Page, name: string) {
  await page.goto("/beans");
  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill(name);
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    name.slice(0, 10),
  );
}

test("long bean name does not break layout at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const longName =
    "에티오피아 구지 프리미엄 워시드 싱글 오리진 원두 ABCDEFGHIJKLMNOPQRSTUVWXYZ ☕🫘";
  await createBean(page, longName);
  await page.screenshot({ path: test.info().outputPath("long-name-320.png") });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("numeric assault renders no NaN or negative values on detail: negative, zero and text values never render NaN", async ({
  page,
}) => {
  await createBean(page, "수치 테스트 원두");
  await page.goto("/logs/new");
  await pick(page, "원두", /수치 테스트 원두/);
  await pick(page, "레시피", /클래식 아이스 푸어오버/);
  await page.getByText("세부 측정값").click();
  await page.getByLabel("원두 (g)").fill("-5");
  await page.getByLabel("총 물 (얼음 포함, g)",{exact:true}).fill("0");
  await expect(page.getByRole("button", { name: "저장" })).toBeDisabled();
  await expect(page.getByText("0보다 큰 무게를 숫자로 입력해 주세요.")).toHaveCount(2);
  await page.getByLabel("원두 (g)").fill("");
  await page.getByLabel("총 물 (얼음 포함, g)",{exact:true}).fill("");
  await page.getByLabel("수온 (°C)").fill("abc");
  await page.getByLabel("실제 컵 (ml)").fill("-100");
  await expect(page.getByRole("button",{name:"저장"})).toBeDisabled();
  await page.getByLabel("실제 컵 (ml)").fill("");
  await expect(page.getByRole("button",{name:"저장"})).toBeDisabled();
  await page.getByLabel("수온 (°C)").fill("");
  await page.getByRole("button", { name: "저장" }).click();
  await page.waitForURL(/\/logs$/);
  await page.locator('a[href^="/logs/"]').first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toContain("NaN");
  expect(bodyText).not.toContain("Infinity");
  expect(bodyText).not.toContain("-5 g");
});

test("double submit creates exactly one log creates exactly one log", async ({ page }) => {
  await createBean(page, "중복 테스트 원두");
  await page.goto("/logs/new");
  await pick(page, "원두", /중복 테스트 원두/);
  await pick(page, "레시피", /클래식/);
  await page.getByLabel("실제 컵 (ml)").fill("420");
  const save = page.getByRole("button", { name: "저장" });
  await save.click();
  await save.click({ timeout: 2000 }).catch(() => undefined);
  await page.goto("/logs");
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(1);
});

test("quick log input survives reload (draft)", async ({ page }) => {
  await createBean(page, "초안 테스트 원두");
  await page.goto("/logs/new");
  await page.getByLabel("실제 컵 (ml)").fill("333");
  await page.reload();
  await expect(page.getByLabel("실제 컵 (ml)")).toHaveValue("333");
});

test("deleting a bean leaves its logs readable leaves its logs readable", async ({ page }) => {
  await createBean(page, "삭제될 원두");
  await page.goto("/logs/new");
  await pick(page, "원두", /삭제될 원두/);
  await pick(page, "레시피", /클래식/);
  await page.getByLabel("실제 컵 (ml)").fill("420");
  await page.getByRole("button", { name: "저장" }).click();
  await page.waitForURL(/\/logs$/);
  await page.goto("/beans");
  await page.getByRole("link", { name: /삭제될 원두/ }).click();
  await page.getByRole("button", { name: "삭제" }).click();
  await page.getByRole("button", { name: "정말 삭제" }).click();
  await page.goto("/logs");
  await page.locator('a[href^="/logs/"]').first().click();
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toContain("undefined");
  expect(bodyText).not.toContain("NaN");
});

test("200% text at 390px keeps timer start reachable at 390px keeps timer start reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/timer");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: test.info().outputPath("timer-zoom200.png") });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const start = page.getByRole("button", { name: "시작" });
  await start.scrollIntoViewIfNeeded();
  await expect(start).toBeVisible();
});

test("recipe form input survives reload (draft)", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByLabel("이름").fill("초안 레시피");
  await page.reload();
  await expect(page.getByLabel("이름")).toHaveValue("초안 레시피");
});

test("volume: 25 beans and 40 logs render and summarize", async ({ page }) => {
  await page.goto("/");
  // Seed through the app's own repositories (dev-server module imports).
  await page.evaluate(async () => {
    // @ts-expect-error dev-server module URL (runtime import in page)
    const repos = await import("/src/data/repositories.ts");
    // @ts-expect-error dev-server module URL (runtime import in page)
    const entity = await import("/src/models/entity.ts");
    const now = new Date().toISOString();
    for (let i = 0; i < 25; i++) {
      await repos.beansRepo.save({
        ...entity.newSyncFields(undefined, "guest", now),
        name: `볼륨 원두 ${String(i).padStart(2, "0")}`,
        roaster: "테스트 로스터",
        origin: null,
        process: null,
        roastLevel: null,
        roastDate: null,
        openedAt: null,
        bagSizeG: null,
        status: "active",
        isPrimary: i === 0,
        notes: null,
      });
    }
    const beanId = (await repos.beansRepo.list())[0].id;
    for (let i = 0; i < 40; i++) {
      await repos.logsRepo.save({
        ...entity.newSyncFields(undefined, "guest", now),
        recipeId: null,
        beanId,
        brewedAt: new Date(Date.now() - i * 86_400_000).toISOString(),
        brewMethod: "v60",
        doseG: 20,
        waterG: 300,
        actualCupMl: 420,
        waterTempC: 94,
        grinderId: null,
        grindSetting: null,
        grindUnit: null,
        waterBrandId: null,
        brewTimeS: 180,
        tds: null,
        extractionYield: null,
        rating: i % 5 === 0 ? 5 : null,
        notes: null,
        plannedSnapshot: null,
        snapshotVersion: 1,
        parentLogId: null,
        changedVariable: null,
        changedValue: null,
        changeNote: null,
        isIced: false,
        iceG: null,
        plannedTargetCupMl: null,
        inheritSnapshot: null,
      });
    }
  });

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/logs");
  await expect(page.getByText(/볼륨 원두/).first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.goto("/stats");
  await expect(page.getByText(/기록 40개/)).toBeVisible();
});

test("water brand TDS assault never stores NaN or negative", async ({ page }) => {
  await page.goto("/settings/water-brands");
  await page.getByLabel(/이름/).fill("공격 테스트 물");
  await page.getByLabel(/TDS/).fill("abc");
  await expect(page.getByRole("button", {name:"브랜드 추가"})).toBeDisabled();
  await page.getByLabel(/TDS/).fill("85");
  await page.getByRole("button", { name: "브랜드 추가" }).click();
  await expect(page.getByText("공격 테스트 물")).toBeVisible();
  expect(await page.locator("body").innerText()).not.toContain("NaN");

  await page.getByRole("button", { name: "편집" }).first().click();
  await page.getByLabel(/TDS/).fill("-50");
  await expect(page.getByRole("button", { name: "수정 저장" })).toBeDisabled();
  await page.reload();
  await expect(page.getByText("공격 테스트 물")).toBeVisible();
  const text = await page.locator("body").innerText();
  expect(text).not.toContain("NaN");
  expect(text).not.toContain("-50");
});

test("import assault: corrupt, future-version and huge files fail safely", async ({
  page,
}) => {
  await createBean(page, "가져오기 기준 원두");
  await page.goto("/settings/data");

  const file = page.locator("#import-file");
  await file.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{not json"),
  });
  await expect(page.getByText("JSON을 읽을 수 없어요.")).toBeVisible();

  await file.setInputFiles({
    name: "future.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 999, tables: {} })),
  });
  await expect(page.getByText(/지원하지 않는 버전이에요/)).toBeVisible();

  await file.setInputFiles({
    name: "huge.json",
    mimeType: "application/json",
    buffer: Buffer.from("a".repeat(2_000_000)),
  });
  await expect(page.getByText("JSON을 읽을 수 없어요.")).toBeVisible();

  // Existing data untouched by every failed import.
  await page.goto("/beans");
  await expect(page.getByText("가져오기 기준 원두")).toBeVisible();
});

test("import happy path: valid backup previews and applies once", async ({
  page,
}) => {
  await createBean(page, "가져오기 왕복 원두");
  const payload = await page.evaluate(async () => {
    // @ts-expect-error dev-server module URL (runtime import in page)
    const repos = await import("/src/data/repositories.ts");
    const beans = await repos.beansRepo.list();
    return JSON.stringify({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      tables: { beans },
    });
  });

  await page.goto("/settings/data");
  await page.locator("#import-file").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(payload),
  });
  await expect(page.getByText(/추가 0 · 갱신 1 · 충돌 0/)).toBeVisible();
  await page.getByLabel("덮어쓰기를 이해했어요").check();
  await page.getByRole("button", { name: "가져오기" }).click();
  await expect(page.getByText(/1개를 가져왔어요/)).toBeVisible();

  await page.goto("/beans");
  await expect(page.getByText("가져오기 왕복 원두")).toBeVisible();
});

test("timer: rapid toggle keeps remaining time consistent", async ({ page }) => {
  test.slow();
  await page.goto("/timer");
  await page.getByRole("button", { name: "시작" }).click();
  await page.getByRole("button", { name: "일시정지" }).click();
  await page.getByRole("button", { name: "재개" }).click();
  await page.getByRole("button", { name: "일시정지" }).click();
  const readValue = () =>
    page
      .locator(".digital-value")
      .evaluate((el) => el.textContent ?? "");
  const first = await readValue();
  await page.waitForTimeout(700);
  const second = await readValue();
  expect(second).toBe(first);
  expect(first).toMatch(/^\d{2}:\d{2}$/);
});

test("timer: 20-step recipe ends once without restarting", async ({ page }) => {
  await page.goto("/");
  const recipeId = await page.evaluate(async () => {
    // @ts-expect-error dev-server module URL (runtime import in page)
    const repos = await import("/src/data/repositories.ts");
    // @ts-expect-error dev-server module URL (runtime import in page)
    const entity = await import("/src/models/entity.ts");
    const now = new Date().toISOString();
    const recipe = await repos.recipesRepo.save({
      ...entity.newSyncFields(undefined, "guest", now),
      name: "20단계 테스트 레시피",
      brewMethod: "v60",
      doseG: 20,
      waterG: 300,
      iceG: null,
      waterTempC: 94,
      targetCupMl: 250,
      bypassG: null,
      seedKey: null,
      parentRecipeId: null,
      grindSetting: null,
      grindUnit: null,
      grinderId: null,
      waterBrandId: null,
      isIced: false,
      attribution: null,
      sourceUrl: null,
      notes: null,
    });
    for (let i = 0; i < 20; i++) {
      await repos.recipeStepsRepo.save({
        ...entity.newSyncFields(undefined, "guest", now),
        recipeId: recipe.id,
        stepOrder: i,
        title: `단계 ${i + 1}`,
        instruction: null,
        temperatureC: null,
        targetWaterG: 50 + i * 10,
        durationS: 30,
      });
    }
    return recipe.id;
  });

  await page.goto(`/timer?recipe=${recipeId}`);
  await expect(page.getByText("1 / 20")).toBeVisible();
  await expect(page.getByRole("button",{name:"현재 단계 건너뛰기"})).toHaveCount(0);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now()+3000));
  await page.getByRole("button", { name: "시작",exact:true }).click();
  await page.clock.fastForward(1000);
  await page.getByRole("button", { name: "일시정지" }).click();
  for (let i = 0; i < 19; i++) {
    await page.getByRole("button", { name: "현재 단계 건너뛰기" }).click();
  }
  await expect(page.getByText("20 / 20")).toBeVisible();
  await expect(page.getByRole("button",{name:"현재 단계 건너뛰기"})).toHaveCount(0);
  await page.getByRole("button",{name:"추출 완료"}).click();
  await expect(page.getByRole("heading",{name:"추출 완료"})).toBeVisible();
  await expect(page.locator(".digital-value")).toHaveText("00:01");
  expect(await page.locator("body").innerText()).not.toContain("NaN");
});

test("200% text: flavor picker and settings keep layout intact", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/beans/new");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  await page.getByText(/향미 고르기/).click();
  await page.getByRole("button", { name: /과일/ }).first().click();
  await expect(page.getByLabel("레몬")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("flavor-zoom200.png") });
  let overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.goto("/settings");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: test.info().outputPath("settings-zoom200.png") });
  overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("search assault: regex chars, emoji and clear-button keyboard access", async ({
  page,
}) => {
  await createBean(page, "검색 (특수문자) ☕ 원두");
  await page.goto("/beans");

  const search = page.getByPlaceholder("원두 검색");
  await search.fill("(특수문자)");
  await expect(page.getByText(/검색 \(특수문자\)/)).toBeVisible();
  await expect(page.getByText("검색 결과가 없어요.")).toHaveCount(0);

  await search.fill("☕");
  await expect(page.getByText(/검색 \(특수문자\)/)).toBeVisible();

  await search.fill(".*");
  await expect(page.getByText("검색 결과가 없어요.")).toBeVisible();

  // Clear button: has an accessible name and is keyboard-focusable.
  await search.fill("원두");
  const buttons = await page.evaluate(() =>
    [...document.querySelectorAll("button")].map((b) => ({
      label: b.getAttribute("aria-label"),
      text: b.textContent?.trim().slice(0, 20),
    })),
  );
  const clearName = buttons.find(
    (b) => b.label && /clear|지우|삭제|취소/i.test(b.label),
  )?.label;
  const clear = clearName
    ? page.getByRole("button", { name: clearName })
    : page.locator("button").last();
  const clearInfo = await clear.evaluate((el) => ({
    label: el.getAttribute("aria-label"),
    text: el.textContent?.trim(),
    tabIndex: (el as HTMLElement).tabIndex,
  }));
  expect(clearInfo.label || clearInfo.text).toBeTruthy();
  expect(clearInfo.tabIndex).toBeGreaterThanOrEqual(0);
  await clear.focus();
  await page.keyboard.press("Enter");
  await expect(search).toHaveValue("");
});

test("recipe step assault: text and negative step values never render", async ({
  page,
}) => {
  await page.goto("/recipes/new");
  await expect(
    page.getByRole("heading", { level: 1 }),
  ).toHaveText("레시피 만들기");
  await page.getByLabel(/^이름/).fill("공격 레시피");
  await page.getByLabel("원두 (g)").fill("abc");
  await page.getByLabel("총 물 (g)").fill("-100");
  await expect(page.getByRole("button", { name: "저장" })).toBeDisabled();
  await expect(page.getByText("0보다 큰 무게를 숫자로 입력해 주세요.")).toHaveCount(2);
  await page.getByLabel("원두 (g)").fill("");
  await page.getByLabel("총 물 (g)").fill("");
  await page.getByRole("button", { name: "+ 단계 추가" }).click();
  await page.getByLabel("1단계 제목").fill("공격 단계");
  await page.getByLabel("누적 물량 (g)").fill("-10");
  await page.getByLabel("시간 (초)").fill("xyz");
  await expect(page.getByRole("button",{name:"저장"})).toBeDisabled();
  await page.getByLabel("누적 물량 (g)").fill("");
  await page.getByLabel("시간 (초)").fill("");
  await page.getByRole("button", { name: "저장" }).click();

  await expect(page.getByText("공격 단계")).toBeVisible();
  let text = await page.locator("body").innerText();
  expect(text).not.toContain("NaN");

  const detailUrl = page.url();
  const recipeId = detailUrl.split("/recipes/")[1];
  await page.goto(`/timer?recipe=${recipeId}`);
  await expect(page.getByRole("heading", { name: "공격 단계" })).toBeVisible();
  text = await page.locator("body").innerText();
  expect(text).not.toContain("NaN");
  await expect(page.locator(".digital-value")).toHaveText("00:00");
  await expect(page.locator(".digital-target")).toContainText("수동 측정");
});

test("invalid roast date never renders NaN age", async ({ page }) => {
  await page.goto("/beans");
  await page.getByRole("button", { name: "원두 추가" }).click();
  await page.getByLabel("이름").fill("날짜 공격 원두");
  await page.getByRole("button",{name:"날짜·용량·상태"}).click();
  await page.getByLabel("로스팅일").fill("abc");
  await page.getByLabel("개봉일").fill("9999-99-99");
  await expect(page.getByRole("button", { name: "저장" })).toBeDisabled();
  await page.getByLabel("로스팅일").fill("");
  await expect(page.getByRole("button", { name: "저장" })).toBeDisabled();
  await page.getByLabel("개봉일").fill("");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("날짜 공격 원두");
  expect(await page.locator("body").innerText()).not.toContain("NaN");
  await page.goto("/beans");
  expect(await page.locator("body").innerText()).not.toContain("NaN");
});

test("heading order has no level jumps on key routes", async ({ page }) => {
  for (const route of ["/", "/logs", "/beans", "/settings", "/timer", "/stats"]) {
    await page.goto(route);
    await page.waitForTimeout(400);
    const jumps = await page.evaluate(() => {
      const levels = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(
        (h) => Number(h.tagName[1]),
      );
      const bad: string[] = [];
      for (let i = 1; i < levels.length; i++) {
        if (levels[i] > levels[i - 1] + 1) {
          bad.push(`${levels[i - 1]}->${levels[i]}`);
        }
      }
      return bad;
    });
    expect(jumps, `${route}: ${jumps.join(",")}`).toEqual([]);
  }
});

test("deleting a referenced water brand leaves logs readable", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    // @ts-expect-error dev-server module URL (runtime import in page)
    const repos = await import("/src/data/repositories.ts");
    // @ts-expect-error dev-server module URL (runtime import in page)
    const entity = await import("/src/models/entity.ts");
    const now = new Date().toISOString();
    const brand = await repos.waterBrandsRepo.save({
      ...entity.newSyncFields(undefined, "guest", now),
      name: "삭제될 물 브랜드",
      tdsPpm: 120,
      notes: null,
    });
    await repos.logsRepo.save({
      ...entity.newSyncFields(undefined, "guest", now),
      recipeId: null,
      beanId: null,
      brewedAt: now,
      brewMethod: "v60",
      doseG: 20,
      waterG: 300,
      actualCupMl: 420,
      waterTempC: 94,
      grinderId: null,
      grindSetting: null,
      grindUnit: null,
      waterBrandId: brand.id,
      brewTimeS: 180,
      tds: null,
      extractionYield: null,
      rating: null,
      notes: null,
      plannedSnapshot: null,
      snapshotVersion: 1,
      parentLogId: null,
      changedVariable: null,
      changedValue: null,
      changeNote: null,
      isIced: false,
      iceG: null,
      plannedTargetCupMl: null,
      inheritSnapshot: null,
    });
  });

  await page.goto("/settings/water-brands");
  await page.getByRole("button", { name: "삭제" }).first().click();
  await page.getByRole("button", { name: "정말 삭제" }).click();
  await expect(page.getByText("삭제될 물 브랜드")).toHaveCount(0);

  await page.goto("/logs");
  await page.locator('a[href^="/logs/"]').first().click();
  const text = await page.locator("body").innerText();
  expect(text).not.toContain("undefined");
  expect(text).not.toContain("NaN");
});

test("repeat saves only the temperature change and retains missing actual cup", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createBean(page, "반복 원두");
  await page.goto("/logs/new");
  await page.getByText("세부 측정값").click();
  await page.getByLabel("수온 (°C)").fill("88");
  await page.getByRole("button", { name: "저장" }).click();
  await page.locator('a[href^="/logs/"]').first().click();
  await expect(page.getByText("88°C")).toBeVisible();
  await expect(page.getByText("목표 컵")).toHaveCount(0);
  const id = page.url().split("/").pop();
  await page.goto(`/logs/new?from=${id}`);
  await pick(page, "이번에 바꾼 변수", /^수온$/);
  const save = page.getByRole("button", { name: "저장", exact: true });
  await expect(save).toBeDisabled();
  await page.getByLabel("수온 새 값").fill("89");
  await page.screenshot({ path: test.info().outputPath("repeat.png"), fullPage: true });
  await save.click();
  await expect(page).toHaveURL(/\/logs$/);
  await page.reload();
  await page.locator('a[href^="/logs/"]').first().click();
  await expect(page.getByText(/89°C/)).toBeVisible();
  await expect(page.getByText("실제 컵", { exact: true })).toHaveCount(0);
});
