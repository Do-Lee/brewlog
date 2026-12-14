import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.use({ timezoneId: "UTC", reducedMotion: "reduce" });

async function seed(page: Page) {
  await page.goto("/logs");
  await page.getByLabel("원두 이름").fill("구지");
  await page.getByRole("button", { name: "한 잔 기록하기" }).click();
  await expect(page.getByRole("link", { name: /구지/ })).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("brewlog");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = db.transaction(["brew_logs", "tastings", "flavor_notes"], "readwrite");
    const logs = tx.objectStore("brew_logs");
    const request = logs.getAll();
    request.onsuccess = () => {
      const [first] = request.result;
      const stamp = (hour: number) => "2026-12-14T" + hour + ":00:00Z";
      logs.put({ ...first, brewedAt: stamp(14), waterTempC: 92, rating: 5 });
      logs.put({ ...first, id: "second", brewedAt: stamp(13), waterTempC: 90, rating: 4 });
      logs.put({ ...first, id: "third", brewedAt: stamp(12) });
      const fields = { userId: null, localOwnerId: "guest", createdAt: stamp(14), updatedAt: stamp(14), deletedAt: null, version: 1 };
      const tasting = { ...fields, sweetness: null, bitterness: null, body: null, aroma: null,
        aftertaste: null, overall: null, notes: null };
      const tastes = tx.objectStore("tastings");
      tastes.put({ ...tasting, id: "older", brewLogId: first.id, tastedAt: stamp(15), acidity: 1, overall: 5 });
      tastes.put({ ...tasting, id: "newer", brewLogId: first.id, tastedAt: stamp(16), acidity: 5, body: 2 });
      tastes.put({ ...tasting, id: "right", brewLogId: "second", tastedAt: stamp(17), acidity: 3, body: 2 });
      tastes.put({ ...tasting, id: "previous", brewLogId: "second", tastedAt: stamp(14), acidity: 4 });
      const flavor = { ...fields, source: "user", beanId: null, categoryKey: "fruity", position: 0 };
      const notes = tx.objectStore("flavor_notes");
      notes.put({ ...flavor, id: "old", tastingId: "older", detailKey: "lemon" });
      notes.put({ ...flavor, id: "latest", tastingId: "newer", detailKey: "blueberry" });
    };
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  });
  await page.goto("/compare");
}

async function pick(page: Page, name: string, index: number) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option").nth(index).click();
}

test("comparison switches each tasting and its flavors together, excluding missing scores @a11y", async ({ page }, info) => {
  await page.setViewportSize({width: 390, height: 844});
  await seed(page);
  await pick(page, "기준 기록", 0);
  await pick(page, "비교 기록", 0);
  const left = page.getByRole("combobox", {name: "A 시음 시각"});
  const right = page.getByRole("combobox", {name: "B 시음 시각"});
  const row = (label: string) => page.getByRole("listitem").filter({has: page.getByText(label, {exact:true})});
  await expect(left).toContainText("최신");
  await expect(right).toContainText("최신");
  await expect(row("산미")).toContainText("A 5 · B 3 (-2)");
  await expect(row("내 평가")).toContainText("블루베리");
  await expect(page.getByText("시음 종합", {exact: true})).toHaveCount(0);
  await expect(page.getByText("같은 항목 1개 · 다른 항목 3개")).toBeVisible();
  await pick(page, "A 시음 시각", 1);
  await expect(left).not.toContainText("최신");
  await expect(row("산미")).toContainText("A 1 · B 3 (+2)");
  await expect(row("산미").locator("strong")).toHaveText("3");
  await expect(row("바디")).toContainText("A — · B 2");
  await expect(row("시음 종합")).toContainText("A 5 · B —");
  await expect(row("내 평가")).toContainText("과일 · 레몬 · B —");
  await expect(page.getByText(/블루베리/)).toHaveCount(0);
  for (const label of ["바디", "시음 종합", "내 평가"]) await expect(row(label).locator("strong")).toHaveCount(0);
  await expect(page.getByText("같은 항목 0개 · 다른 항목 3개")).toBeVisible();
  await row("내 평가").scrollIntoViewIfNeeded();
  await page.screenshot({path: info.outputPath("older.png")});
  const issues = (await new AxeBuilder({page}).analyze()).violations.filter(v => v.impact === "critical" || v.impact === "serious");
  expect(issues.map(issue => issue.id)).toEqual([]);
  await right.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(row("산미")).toContainText("A 1 · B 4");
  await pick(page, "기준 기록", 1);
  await expect(left).toHaveCount(0);
  await expect(row("산미")).toContainText("A — · B 4");
  await expect(row("내 평가")).toHaveCount(0);
  await pick(page, "기준 기록", 0);
  await expect(left).toContainText("최신");
  await expect(row("산미")).toContainText("A 5 · B 4");
});

test("English dark comparison at narrow widths keeps selected times recoverable on reload", async ({page}, info) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await seed(page);
  await page.evaluate(() => localStorage.setItem("brewlog.locale", "en"));
  await page.reload();
  await pick(page, "Original log", 0);
  await pick(page, "Comparison log", 0);
  const time = page.getByRole("combobox", {name: "A tasting time"});
  for (const width of [1280, 768, 430, 360, 320]) {
    await page.setViewportSize({width, height: 700});
    await expect(time).toContainText("Latest");
    await expect(page.getByText(/Blueberry/)).toBeVisible();
    expect(await page.locator(".astryx-layout-content").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await pick(page, "A tasting time", 1);
  await expect(page.getByText(/Lemon/)).toBeVisible();
  await time.scrollIntoViewIfNeeded();
  await page.screenshot({path: info.outputPath("narrow.png")});
  await expect(time).toContainText("15:00:00");
  expect(await time.evaluate(el => [...el.querySelectorAll("span")].every(node =>
    !node.clientWidth || node.scrollWidth <= node.clientWidth + 1))).toBe(true);
  expect(await page.locator(".astryx-layout-content").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.reload();
  await pick(page, "Original log", 0);
  await pick(page, "Comparison log", 0);
  await expect(time).toContainText("Latest");
  await expect(page.getByText(/Blueberry/)).toBeVisible();
});

test("an interrupted tasting read cannot present partial results as an empty comparison", async ({ page }) => {
  await seed(page);
  await page.addInitScript(() => {
    if (sessionStorage.getItem("interrupted")) return;
    sessionStorage.setItem("interrupted", "once");
    const read = IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll = function (...args) {
      if (this.name === "tastings") throw new DOMException("Interrupted", "AbortError");
      return read.apply(this, args);
    };
  });
  await page.reload();
  await expect(page.getByText("기록을 불러오지 못했어요.")).toBeVisible();
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await page.reload();
  await pick(page, "기준 기록", 0);
  await pick(page, "비교 기록", 0);
  await expect(page.getByText(/블루베리/)).toBeVisible();
});
