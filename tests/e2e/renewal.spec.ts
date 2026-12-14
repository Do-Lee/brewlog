import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const rows = (p: Page, store: string) =>
  p.evaluate(async (name) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("brewlog");
      r.onsuccess = () => resolve(r.result);
    });
    const r = db.transaction(name).objectStore(name).getAll();
    return new Promise<Record<string, string>[]>((resolve) => {
      r.onsuccess = () => {
        db.close();
        resolve(r.result);
      };
    });
  }, store);
async function first(page: Page) {
  await page.goto("/logs");
  await page.getByLabel("원두 이름").fill("Ethiopia Guji");
  await button(page, "원두 상세 등록").click();
  await expect(page.getByLabel(/^이름/)).toHaveValue("Ethiopia Guji");
  await button(page, "저장").click();
  await expect(page.getByRole("combobox", { name: "원두" })).toContainText(
    "Ethiopia Guji",
  );
}
test("A B C C1 · timed plan survives reload and only accepted time is logged", async ({
  page,
}) => {
  await first(page);
  const recipe = (await rows(page, "recipes")).find(
    (r) => r.name === "Hoffmann V60",
  )!;
  await page.goto("/timer?recipe=" + recipe.id);
  await expect(page.locator(".digital-value")).toHaveText("00:12");
  await page.clock.install();
  for (const [i, n] of [45, 30, 30, 105].entries()) {
    await button(page, i ? "다음 붓기 시작" : "시작").click();
    if (i === 1) await page.reload();
    await page.clock.fastForward((n + 4) * 1000);
    if(i<2){
      await expect(page.locator(".scale-value")).toHaveText(["60 g","300 g"][i]);
      await expect(page.locator(".digital-target")).toContainText(["+240 g","+200 g"][i]);
    }
    else if(i===2) await expect(page.locator(".digital-value")).toHaveText("01:45");
    else await expect(page.locator(".digital-value")).toHaveText(/^03:4[6-9]$/);
    await expect(button(page, "현재 단계 건너뛰기")).toHaveCount(0);
  }
  await button(page, "추출 종료 및 기록").click();
  await expect(page.getByText("시간 미적용")).toBeVisible();
  await button(page, "단계 합계 적용 · 03:30").click();
  await button(page, "저장").click();
  await page.waitForURL("**/logs");
  expect(await rows(page, "brew_logs")).toMatchObject([
    { recipeId: recipe.id, brewTimeS: 210, actualCupMl: null },
  ]);
  await page.locator('a[href^="/logs/"]').first().click();
  await expect(page.getByText("03:30",{exact:true})).toBeVisible();
  await expect(page.getByText(/· 다름/)).toHaveCount(0);
});
test("D · conflicting routes preserve both drafts", async ({ page }) => {
  await first(page);
  await page.getByLabel("실제 컵").fill("242");
  const recipe = (await rows(page, "recipes")).find(
    (r) => r.name === "4:6 Kasuya",
  )!;
  await page.goto("/logs/new?recipe=" + recipe.id);
  await button(page, "별도로 시작").click();
  await page.getByLabel("실제 컵").fill("198");
  await page.reload();
  await expect(page.getByLabel("실제 컵")).toHaveValue("198");
  await button(page, "저장").click();
  await page.waitForURL("**/logs");
  expect(await rows(page, "brew_logs")).toMatchObject([
    { recipeId: recipe.id, actualCupMl: 198 },
  ]);
  await page.goto("/logs");
  await button(page, "기록 이어쓰기").click();
  await expect(page.getByLabel("실제 컵")).toHaveValue("242");
});
test("E F I · tasting, repeat and direct comparison", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 360, height: 800 });
  async function capture(name: string) {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page
      .locator(".astryx-layout-content")
      .evaluate((el) => el.scrollTo(0, 0));
    const ratio = await page.evaluate(() => {
      const content = document.querySelector(".astryx-layout-content")!;
      return (
        (content.scrollHeight -
          (document.querySelector(".mobile-nav-spacer")?.clientHeight ?? 0)) /
        content.clientHeight
      );
    });
    console.log(name, ratio);
    expect.soft(ratio, name).toBeLessThanOrEqual(1.5);
    await page.screenshot({ path: info.outputPath(name + ".png") });
    const bad = (await new AxeBuilder({ page }).analyze()).violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(bad.map((v) => v.id)).toEqual([]);
  }
  await first(page);
  await capture("quick");
  await button(page, "세부 측정값").click();
  await page.getByLabel("수온 (°C)").fill("92");
  await page.evaluate(() => {
    const drafts = JSON.parse(sessionStorage.getItem("brewlog.captures")!);
    drafts[0].rating = "6";
    sessionStorage.setItem("brewlog.captures", JSON.stringify(drafts));
  });
  await page.reload();
  await expect(button(page, "저장")).toBeDisabled();
  const four = button(page, "별 4개");
  await four.click();
  await expect(button(page, "저장")).toBeEnabled();
  await four.click();
  await expect(four).toHaveAttribute("aria-pressed","false");
  await four.click();
  await button(page, "저장").click();
  await page.locator('a[href^="/logs/"]').first().click();
  await button(page, "테이스팅 추가").click();
  await expect(
    page.getByRole("button", { name: /과일/ }).first(),
  ).toBeVisible();
  await capture("taste");
  await page.getByRole("button", { name: /과일/ }).first().click();
  await page.getByLabel("레몬").check();
  await page.evaluate(async () =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations === 1)
        .map((a) => a.finished.catch(() => {})),
    ),
  );
  const issues = (await new AxeBuilder({ page }).analyze()).violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(
    issues.map((v) => [v.id, v.nodes.map((n) => [n.html, n.failureSummary])]),
  ).toEqual([]);
  await page
    .locator(".flavor-wheel")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: info.outputPath("tasting-wheel.png") });
  await button(page, "저장").click();
  await expect(page.getByText("과일 · 레몬")).toBeVisible();
  expect(await rows(page, "tastings")).toMatchObject([
    {
      acidity: null,
      body: null,
      aroma: null,
      sweetness: null,
      bitterness: null,
      overall: null,
      aftertaste: null,
    },
  ]);
  await button(page, "테이스팅 추가").click();
  await button(page, "감각 점수 (선택)").click();
  await page.getByRole("group",{name:"산미",exact:true}).getByRole("button",{name:"3"}).click();
  await button(page, "저장").click();
  await button(page, "한 가지만 바꿔 다시").click();
  expect(await rows(page, "tastings")).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ acidity: 3, overall: null }),
    ]),
  );
  await expect(button(page, "저장")).toBeDisabled();
  await page.getByRole("combobox", { name: "이번에 바꾼 변수" }).click();
  await page.getByRole("option", { name: "수온", exact: true }).click();
  await page.getByLabel("수온 새 값").fill("90");
  await button(page, "저장").click();
  await page.waitForURL("**/logs");
  await page.goto("/logs");
  await expect(button(page, "이전 잔과 비교")).toBeVisible();
  await capture("home");
  await button(page, "이전 잔과 비교").click();
  await expect(page.getByText(/92°C → 90°C/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/92°C → 90°C/)).toBeVisible();
  await capture("compare");
  const parent = (await rows(page, "brew_logs")).find(
    (row) => !row.parentLogId,
  )!;
  await page.evaluate(
    (row) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("brewlog");
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("brew_logs", "readwrite");
          tx.objectStore("brew_logs").put({
            ...row,
            waterTempC: 95,
            deletedAt: new Date().toISOString(),
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    parent,
  );
  await page.reload();
  await expect(page.getByText(/92°C → 90°C/)).toBeVisible();
  await expect(page.getByText("이전 · 확인 불가")).toBeVisible();
  await page.goto("/timer");
  await expect(button(page, "시작")).toBeEnabled();
  await capture("timer");
});

test("F1 K · default bean, history filter and back", async ({ page }) => {
  await first(page);
  await button(page, "저장").click();
  await page.waitForURL("**/logs");
  await page.goto("/beans");
  await page.getByRole("link", { name: /Ethiopia Guji/ }).click();
  await button(page, "대표 원두 지정").click();
  await expect(page).toHaveURL(/\/beans$/);
  expect((await rows(page, "beans"))[0].isPrimary).toBe(true);
  await page.getByRole("link", { name: /Ethiopia Guji/ }).click();
  await button(page, "이 원두로 내린 기록").click();
  await expect(page).toHaveURL(/logs\?bean=/);
  await page.locator('a[href^="/logs/"]').first().click();
  await expect(button(page, "테이스팅 추가")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/logs\?bean=/);
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(1);
});
test("B · invalid IDs cannot silently pick another recipe", async ({
  page,
}) => {
  await first(page);
  await page.goto("/timer?recipe=missing");
  await expect(page.getByText(/대상을 찾을/)).toBeVisible();
  await expect(button(page, "시작")).toHaveCount(0);
  await page.goto("/logs/new?recipe=missing");
  await expect(button(page, "저장")).toBeDisabled();
  await page.goto("/logs/new?from=bad&recipe=bad");
  await expect(page.getByText(/대상을 찾을/)).toBeVisible();
  expect(await rows(page, "brew_logs")).toHaveLength(0);
});
test("B D · recipe detail, disabled session storage and local save", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw Error("disabled");
      },
    });
  });
  await first(page);
  const list = await rows(page, "recipes");
  const selected = list.find((v) => v.name === "4:6 Kasuya")!;
  await page.goto("/recipes/" + selected.id);
  await button(page, "이 레시피로 기록").click();
  await page.getByLabel("실제 컵").fill("215");
  await expect(page.getByText(/탭 복구/)).toBeVisible();
  await button(page, "저장").click();
  await page.waitForURL("**/logs");
  expect(await rows(page, "brew_logs")).toMatchObject([
    { actualCupMl: 215, recipeId: selected.id },
  ]);
});
test("K · recover after an equipment read failure", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("failed")) return;
    IDBDatabase.prototype.transaction = new Proxy(
      IDBDatabase.prototype.transaction,
      {
        apply(target, db, args) {
          if (String(args[0]) === "equipment") {
            sessionStorage.setItem("failed", "1");
            throw new Error("read failed");
          }
          return Reflect.apply(target, db, args);
        },
      },
    );
  });
  await page.goto("/equipment");
  await button(page, "다시 불러오기").click();
  await expect(
    page.getByRole("heading", { name: "아직 장비가 없어요" }),
  ).toBeVisible();
  await expect(button(page, "다시 불러오기")).toHaveCount(0);
});

test("invalid bean edits preserve the original and outbox, correction saves once", async ({page}) => {
  await page.goto("/beans/new");
  await button(page,"날짜·용량·상태").click();
  const roast = page.getByLabel("로스팅일");
  const size = page.getByLabel("봉지 용량");
  await page.getByLabel(/^이름/).fill("Guji");
  await roast.fill("2026-12-10");
  await size.fill("200");
  await button(page,"저장").click();
  await button(page,"편집").click();
  const snapshot = () => Promise.all(["beans","outbox"].map(store => rows(page,store)));
  const before = await snapshot();
  await roast.fill("2026-13-10");
  await size.fill("2oo");
  await expect(button(page,"저장")).toBeDisabled();
  await expect(roast).toHaveValue("2026-13-10");
  await expect(size).toHaveValue("2oo");
  expect(await snapshot()).toEqual(before);
  await page.reload();
  await expect(roast).toHaveValue("2026-12-10");
  await expect(size).toHaveValue("200");
  await size.fill("2oo");
  await expect(button(page,"저장")).toBeDisabled();
  await size.fill("250");
  await button(page,"저장").click();
  await button(page,"편집").click();
  await expect(size).toHaveValue("250");
  expect((await snapshot())[1]).toHaveLength(before[1].length + 1);
});

test("name-only first cup and two tap repeat survive reload", async ({page}) => {
  await page.goto("/logs");
  await page.getByLabel("원두 이름").fill("구지");
  await button(page, "한 잔 기록하기").click();
  await button(page, "같은 조건으로 기록").click();
  await button(page, "저장").click();
  await button(page, "이전 잔과 비교").waitFor();
  await page.reload();
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(2);
  const logs = await rows(page, "brew_logs");
  expect(logs).toHaveLength(2);
  expect(await rows(page,"beans")).toHaveLength(1);
  for (const log of logs) expect(log).toMatchObject({recipeId:null,plannedSnapshot:null,rating:null,doseG:null});
  expect(logs.find(l=>l.parentLogId)?.parentLogId).toBe(logs.find(l=>!l.parentLogId)?.id);
});

test("first cup transaction abort leaves no partial bean, log or outbox", async ({page}) => {
  await page.goto("/logs");
  await page.getByLabel("원두 이름").fill("구지");
  const snapshot = () => Promise.all(["beans","brew_logs","outbox"].map(store => rows(page,store)));
  const before = await snapshot();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      const request = put.apply(this,args);
      if (this.name === "brew_logs") {
        IDBObjectStore.prototype.put = put;
        this.transaction.abort();
      }
      return request;
    };
  });
  await button(page,"한 잔 기록하기").click();
  await expect(page.getByText(/저장하지 못했어요/).first()).toBeVisible();
  expect(await snapshot()).toEqual(before);
  await expect(page.getByLabel("원두 이름")).toHaveValue("구지");
  await button(page,"한 잔 기록하기").click();
  await button(page,"같은 조건으로 기록").waitFor();
  await page.reload();
  await expect(page.locator('a[href^="/logs/"]')).toHaveCount(1);
  expect(await rows(page,"beans")).toHaveLength(1);
});
test("new water and grinder roll back with a failed log and retry together",async({page})=>{
 await first(page);
 await page.getByText("세부 측정값").click();
 for(const [label,choice] of [["그라인더","직접 입력"],["물 브랜드","백산수"]]){
 await page.getByRole("combobox",{name:label,exact:true}).click();
 await page.getByRole("option",{name:choice,exact:true}).click();
 }
 await page.getByLabel("새 그라인더 이름").fill("작은 밀");
 const snapshot=()=>Promise.all(["equipment","water_brands","brew_logs","outbox"].map(store=>rows(page,store)));
 const before=await snapshot();
 await page.evaluate(()=>{
 const put=IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put=function(...args){
 const result=put.apply(this,args);
 if(this.name==="brew_logs"){IDBObjectStore.prototype.put=put;this.transaction.abort()}
 return result;
 };
 });
 await button(page,"저장").click();
 await expect(page.getByText(/저장하지 못했어요/).first()).toBeVisible();
 expect(await snapshot()).toEqual(before);
 await expect(page.getByLabel("새 그라인더 이름")).toHaveValue("작은 밀");
 await button(page,"저장").click();
 await page.waitForURL("**/logs");
 await page.reload();
 const [gear,water,logs]=await snapshot();
 expect(gear).toHaveLength(1);
 expect(water).toHaveLength(1);
 expect(logs[0]).toMatchObject({grinderId:gear[0].id,waterBrandId:water[0].id});
});
