import { expect, test, type Page } from "@playwright/test";

const tap = (page: Page, name: string) => page.getByRole("button", {name, exact:true}).click();
async function pick(page: Page, label: string, name: string) {
  await page.getByRole("combobox", {name:label,exact:true}).click();
  await page.getByRole("option", {name,exact:true}).click();
}
async function startJournal(page: Page) {
  await page.goto("/logs");
  await page.getByLabel("원두 이름").fill("구지");
  await tap(page,"한 잔 기록하기");
  await expect(page.getByRole("link",{name:/구지/})).toBeVisible();
}

test("bean and portion travel with the clock, pin survives saving without time", async ({page}) => {
  await startJournal(page);
  await page.goto("/beans/new");
  await page.getByLabel(/^이름/).fill("Kenya");
  await tap(page,"저장");
  await tap(page,"이 원두로 내리기");
  await page.getByText("Hoffmann V60",{exact:true}).first().click();
  await tap(page,"즐겨찾기 추가");
  await pick(page,"이번 추출 분량","1.5×");
  await expect(page.locator(".digital-value")).toHaveText("00:18");
  await expect(page.locator(".digital-target")).toContainText("90 g");
  await page.clock.install();
  await tap(page,"시작");
  await page.clock.fastForward(6000);
  await page.reload();
  await expect(page.locator(".digital-target")).toContainText("90 g");
  await page.getByText("기록 및 리셋").click();
  await tap(page,"기록 작성");
  await expect(page.getByRole("combobox",{name:"원두",exact:true})).toContainText("Kenya");
  await tap(page,"시간 없이 저장");
  await page.waitForURL("**/logs");
  await page.goto("/");
  await expect(page.getByText("즐겨찾는 레시피")).toBeVisible();
  await expect(page.getByText("계획 · 원두 45 g · 물 750 g")).toBeVisible();
  await expect(page.getByText("현재 레시피 · 원두 30 g · 물 500 g")).toBeVisible();
  await tap(page,"현재 레시피로 준비 · Hoffmann V60");
  await expect(page.locator(".digital-target")).toContainText("60 g");
  await expect(page.getByText("Kenya",{exact:true})).toBeVisible();
});

test("MY defaults apply to new logs, not to an existing draft",async ({page})=>{
  await startJournal(page);
  await page.goto("/logs/new");
  await page.getByLabel("실제 컵 (ml)").fill("280");
  await page.goto("/recipes/new");
  await page.getByLabel(/^이름/).fill("test brew");
  await page.getByText("수온·분쇄도·물 브랜드").click();
  await pick(page,"그라인더","1Zpresso K-Ultra");
  await pick(page,"물 브랜드","직접 입력");
  await page.getByLabel("새 물 이름").fill("서울 물");
  await tap(page,"저장");
  await page.getByText("타이머 준비").waitFor();
  await page.goto("/my");
  await pick(page,"기본 그라인더","1Zpresso K-Ultra");
  await pick(page,"기본 물","서울 물");
  await page.reload();
  await expect(page.getByRole("combobox",{name:"기본 물"})).toContainText("서울 물");
  await page.goto("/");
  await page.getByRole("button",{name:"기록 이어쓰기 · 구지",exact:true}).click();
  await expect(page.getByLabel("실제 컵 (ml)")).toHaveValue("280");
  await expect(page.getByText("1Zpresso K-Ultra · 서울 물")).toHaveCount(0);
  await tap(page,"저장");
  await page.waitForURL("**/logs");
  await page.goto("/logs/new");
  await expect(page.getByText("1Zpresso K-Ultra · 서울 물")).toBeVisible();
  await tap(page,"저장");
  await page.waitForURL("**/logs");
  await page.reload();
  await expect(page.getByRole("link",{name:/서울 물/})).toBeVisible();
});

test("ratings can be searched and compared within one bean",async({page})=>{
  await startJournal(page);
  for (const rating of ["4","5"]) {
    await tap(page,"같은 조건으로 기록");
    const group = page.getByRole("group",{name:"맛 평가"});
    await expect(group.getByRole("button")).toHaveCount(5);
    await group.getByRole("button",{name:"별 "+rating+"개"}).click();
    await expect(group.locator('svg[fill="currentColor"]')).toHaveCount(Number(rating));
    await expect(group.locator('[aria-pressed="true"]')).toHaveCount(1);
    await tap(page,"저장");
    await page.waitForURL("**/logs");
  }
  await page.getByLabel("기록 검색").fill("평점 5");
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(1);
  await page.goto("/stats");
  await expect(page.getByText("같은 원두의 조건과 평점")).toBeVisible();
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(2);
});

test("iced batches show coffee, hot water and ice before starting",async({page})=>{
  await startJournal(page);
  await page.setViewportSize({width:320,height:568});
  await page.goto("/brew");
  await page.getByText("클래식 아이스 푸어오버",{exact:true}).first().click();
  await expect(page.locator(".batch-ingredients")).toHaveText("원두 20 g · 온수 180 g · 얼음 120 g");
  await pick(page,"이번 추출 분량","1.5×");
  await expect(page.locator(".batch-ingredients")).toHaveText("원두 30 g · 온수 270 g · 얼음 180 g");
  await expect(page.getByText(/얼음 포함 450 g/)).toBeVisible();
  await expect.poll(async()=>{
    const action = await page.getByRole("button",{name:"시작",exact:true}).boundingBox();
    const nav = await page.locator(".bottom-nav").boundingBox();
    return action!.y+action!.height-nav!.y;
  }).toBeLessThanOrEqual(0);
  await page.reload();
  await expect(page.locator(".batch-ingredients")).toContainText("얼음 180 g");
  await expect(page.locator("[data-stream]")).toHaveCount(0);
  await page.clock.install();
  await tap(page,"시작");
  await page.clock.fastForward(6000);
  await page.getByText("기록 및 리셋").click();
  await tap(page,"기록 작성");
  const split = page.getByText("계획 · 온수 270 g + 얼음 180 g = 총 450 g");
  await expect(split).toBeVisible();
  await page.getByText("세부 측정값").click();
  await page.getByLabel("총 물 (얼음 포함, g)",{exact:true}).fill("450");
  await tap(page,"시간 없이 저장");
  await page.waitForURL("**/logs");
  await page.getByRole("link",{name:/클래식 아이스/}).first().click();
  await page.reload();
  await expect(split).toBeVisible();
  await expect(page.getByText("총 물 (얼음 포함)",{exact:true}).first()).toBeVisible();
  await tap(page,"한 가지만 바꿔 다시");
  await expect(split).toBeVisible();
});

test("several beans without a default require an explicit selection", async ({page})=>{
  await startJournal(page);
  await page.goto("/beans/new");
  await page.getByLabel(/^이름/).fill("Kenya");
  await tap(page,"저장");
  await expect(page.getByRole("heading",{name:"Kenya"})).toBeVisible();
  await page.goto("/logs/new");
  const save = page.getByRole("button",{name:"저장",exact:true});
  await expect(save).toBeDisabled();
  await pick(page,"원두","구지");
  await expect(save).toBeEnabled();
  await save.click();
  await page.waitForURL("**/logs");
  await page.reload();
  await expect(page.getByRole("link",{name:/구지/})).toHaveCount(2);
});

test("tasting stars lower, clear and persist without setting intensity scores", async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await startJournal(page);
  await page.getByRole("link",{name:/구지/}).click();
  await tap(page,"테이스팅 추가");
  const stars = page.getByRole("group",{name:"시음 종합"});
  const filled = stars.locator('svg[fill="currentColor"]');
  await tap(page,"별 5개");
  await expect(filled).toHaveCount(5);
  await tap(page,"별 2개");
  await expect(filled).toHaveCount(2);
  await tap(page,"별 2개");
  await expect(filled).toHaveCount(0);
  await expect(page.getByRole("button",{name:"저장",exact:true})).toBeDisabled();
  await tap(page,"별 3개");
  await tap(page,"저장");
  await page.getByText("시음 종합 · 3",{exact:true}).waitFor();
  await page.reload();
  await expect(page.getByText("시음 종합 · 3",{exact:true})).toBeVisible();
  await expect(page.getByText("산미",{exact:true})).toHaveCount(0);
});

async function tasteSnapshot(page: Page) {
  return page.evaluate(async () => {
    const read = <T,>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const db = await read(indexedDB.open("brewlog"));
    try {
      const stores = ["brew_logs", "tastings", "flavor_notes", "outbox"];
      const tx = db.transaction(stores);
      const [logs, tastings, flavors, outbox] = await Promise.all(
        stores.map(name => read(tx.objectStore(name).getAll())),
      );
      return { logs, tastings, flavors, outbox };
    } finally {
      db.close();
    }
  });
}

test.describe("quick taste capture", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  const touch = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).tap();

  async function saveAndReload(page: Page) {
    await touch(page, "저장");
    await page.waitForURL("**/logs");
    await page.reload();
    await expect(page.getByRole("link", { name: /구지/ }).first()).toBeVisible();
    return tasteSnapshot(page);
  }

  async function openFruit(page: Page) {
    await touch(page, "향미 선택");
    await page.getByRole("button", { name: /^과일.*선택/ }).tap();
  }

  test.beforeEach(async ({ page }) => {
    await startJournal(page);
    await page.goto("/logs/new");
    await expect(page.getByRole("combobox", { name: "원두", exact: true })).toContainText("구지");
  });

  test("two taps save a rating without creating a tasting", async ({ page }) => {
    await touch(page, "별 4개");
    const saved = await saveAndReload(page);
    await expect(page.getByRole("listitem").filter({ hasText: "평점 4" })).toContainText("구지");
    expect(saved.logs).toHaveLength(2);
    expect(saved.tastings).toEqual([]);
  });

  test("five taps save two intensities and a rating, visible but unselected on repeat", async ({ page }) => {
    await touch(page, "별 5개");
    await touch(page, "맛의 강도");
    await touch(page, "산미, 5단계 중 4, 강함");
    await touch(page, "단맛, 5단계 중 3, 보통");
    const saved = await saveAndReload(page);
    await expect(page.getByRole("listitem").filter({ hasText: "평점 5" })).toContainText("산미 4 · 단맛 3");
    const parent = saved.logs.find(log => log.rating === 5);
    expect(parent).toBeDefined();
    expect(saved.tastings).toMatchObject([
      { brewLogId: parent.id, acidity: 4, sweetness: 3, bitterness: null, overall: null },
    ]);

    await touch(page, "같은 조건으로 기록");
    await expect(page.getByText("직전 기록 · 평점 5 · 산미 4 · 단맛 3")).toBeVisible();
    await touch(page, "맛의 강도");
    await expect(page.getByRole("button", { pressed: true })).toHaveCount(0);
    const repeated = await saveAndReload(page);
    expect(repeated.logs).toContainEqual(expect.objectContaining({ parentLogId: parent.id, rating: null }));
    expect(repeated.tastings).toEqual(saved.tastings);
  });

  test("the lowest bitterness is saved without a rating", async ({ page }) => {
    await touch(page, "맛의 강도");
    await touch(page, "쓴맛, 5단계 중 1, 매우 약함");
    await touch(page, "맛의 강도");
    await expect(page.getByText("쓴맛 매우 약함", { exact: true })).toBeVisible();
    const saved = await saveAndReload(page);
    await expect(page.getByRole("link", { name: /구지.*쓴맛 1/ })).toBeVisible();
    expect(saved.tastings).toMatchObject([{ bitterness: 1, acidity: null, overall: null }]);
    expect(saved.logs.find(log => log.id === saved.tastings[0].brewLogId)?.rating).toBeNull();
  });

  test("clearing all selections leaves no empty tasting or flavor", async ({ page }) => {
    await touch(page, "별 3개");
    await touch(page, "별 3개");
    await touch(page, "맛의 강도");
    await touch(page, "향과 여운");
    const longFinish = page.getByRole("button", { name: "여운, 5단계 중 5, 매우 긺" });
    await longFinish.tap();
    await expect(longFinish).toHaveAttribute("aria-pressed", "true");
    await longFinish.tap();
    await expect(longFinish).toHaveAttribute("aria-pressed", "false");
    await openFruit(page);
    await page.getByLabel("레몬", { exact: true }).check();
    await touch(page, "과일 · 레몬 제거");
    const saved = await saveAndReload(page);
    expect(saved.logs).toMatchObject([{ rating: null }, { rating: null }]);
    expect(saved.tastings).toEqual([]);
    expect(saved.flavors).toEqual([]);
  });

  test("a flavor alone can be reused from recents and the wheel without duplicates", async ({ page }) => {
    const recent = page.getByRole("group", { name: "최근 선택한 향미" });
    await expect(recent).toHaveCount(0);
    await openFruit(page);
    const lemon = page.getByRole("checkbox", { name: "레몬" });
    await lemon.check();
    const first = await saveAndReload(page);
    expect(first.logs).toMatchObject([{ rating: null }, { rating: null }]);
    expect(first.tastings).toMatchObject([{ acidity: null, sweetness: null, overall: null }]);
    expect(first.flavors).toMatchObject([{ tastingId: first.tastings[0].id, detailKey: "lemon", source: "user" }]);

    await touch(page, "같은 조건으로 기록");
    const shortcut = recent.getByRole("button", { name: "과일 · 레몬" });
    await expect(shortcut).toHaveAttribute("aria-pressed", "false");
    await shortcut.tap();
    await openFruit(page);
    await expect(lemon).toBeChecked();
    await lemon.uncheck();
    await expect(shortcut).toHaveAttribute("aria-pressed", "false");
    await lemon.check();
    await expect(shortcut).toHaveAttribute("aria-pressed", "true");
    const second = await saveAndReload(page);
    expect(second.tastings).toHaveLength(2);
    expect(second.flavors).toHaveLength(2);
    for (const tasting of second.tastings) {
      expect(second.flavors.filter(note => note.tastingId === tasting.id)).toMatchObject([{ detailKey: "lemon" }]);
    }
    await page.goto("/logs/new");
    await expect(recent.getByRole("button")).toHaveCount(1);
    await expect(shortcut).toHaveAttribute("aria-pressed", "false");
  });

  test("a flavor write abort preserves stored data and the draft retries once after reload", async ({ page }) => {
    const before = await tasteSnapshot(page);
    await touch(page, "별 5개");
    await touch(page, "맛의 강도");
    await touch(page, "산미, 5단계 중 4, 강함");
    await openFruit(page);
    await page.getByLabel("레몬", { exact: true }).check();
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        const request = put.apply(this, args);
        if (this.name === "flavor_notes") {
          IDBObjectStore.prototype.put = put;
          this.transaction.abort();
        }
        return request;
      };
    });
    await touch(page, "저장");
    await expect(page.getByText(/저장하지 못했어요/).first()).toBeVisible();
    expect(await tasteSnapshot(page)).toEqual(before);
    const drafts = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("brewlog.captures")!));
    const [draft] = await drafts();
    expect(draft.tastingId).toBeTruthy();
    expect(draft.flavorIds).toHaveLength(1);

    await page.reload();
    await expect(page.getByRole("button", { name: "별 5개", pressed: true })).toBeVisible();
    await expect(page.getByText("산미 강함", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "과일 · 레몬 제거" })).toBeVisible();
    const saved = await saveAndReload(page);
    expect(saved.logs).toHaveLength(before.logs.length + 1);
    expect(saved.logs).toContainEqual(expect.objectContaining({ id: draft.id, rating: 5 }));
    expect(saved.tastings).toMatchObject([{ id: draft.tastingId, brewLogId: draft.id, acidity: 4, overall: null }]);
    expect(saved.flavors).toMatchObject([{ id: draft.flavorIds[0], tastingId: draft.tastingId, detailKey: "lemon" }]);
    expect(saved.outbox.slice(before.outbox.length)).toMatchObject([
      { table: "brew_logs", recordId: draft.id },
      { table: "tastings", recordId: draft.tastingId },
      { table: "flavor_notes", recordId: draft.flavorIds[0] },
    ]);
    expect(await drafts()).toEqual([]);
  });

  test("a legacy draft without taste fields keeps its memo and rating", async ({ page }) => {
    await page.getByLabel("메모").fill("식어도 좋다");
    await touch(page, "별 4개");
    await page.evaluate(() => {
      const drafts = JSON.parse(sessionStorage.getItem("brewlog.captures")!);
      delete drafts[0].intensities;
      delete drafts[0].flavors;
      sessionStorage.setItem("brewlog.captures", JSON.stringify(drafts));
    });
    await page.reload();
    await expect(page.getByLabel("메모")).toHaveValue("식어도 좋다");
    const saved = await saveAndReload(page);
    expect(saved.logs).toContainEqual(expect.objectContaining({ rating: 4, notes: "식어도 좋다" }));
    expect(saved.tastings).toEqual([]);
  });
});
