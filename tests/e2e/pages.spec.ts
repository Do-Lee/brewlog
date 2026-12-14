import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const save = (page: Page) => page.getByRole("button", { name: "저장", exact: true });
async function create(page: Page, route: string, name: string) {
  await page.goto(route + "/new");
  await page.getByLabel(/^이름/).fill(name);
  await save(page).click();
  await page.waitForURL(url => url.pathname !== route + "/new");
}

test("BL-07/09 fine adjustment has a stable range and restores persisted grams", async ({page}) => {
  await page.goto("/recipes/new");
  await page.getByLabel(/^이름/).fill("R2");
  await page.getByText("아이스로 내리기").click();
  for (const [label, grams] of [["원두",18],["총 물",300],["얼음",100]] as const) {
    const input = page.getByRole("textbox", {name: label + " (g)"});
    await input.fill(String(grams));
    await input.blur();
    const slider = page.getByRole("slider", {name:"미세 조정 · " + label + " (g)"});
    await expect(slider).toHaveCount(0);
    await page.getByRole("button",{name:"미세 조정 · " + label + " (g)"}).click();
    await slider.press("ArrowRight");
    await expect(input).toHaveValue(String(grams + 0.1));
    await expect(slider).toHaveAttribute("min", String(grams - 2));
    await expect(slider).toHaveAttribute("max", String(grams + 2));
    await slider.press("ArrowLeft");
    await expect(input).toHaveValue(grams.toFixed(1));
    await slider.press("End");
    await expect(input).toHaveValue((grams + 2).toFixed(1));
    await slider.press("Home");
    await expect(input).toHaveValue((grams - 2).toFixed(1));
    await input.fill(String(grams));
  }
  const dose = page.getByRole("textbox", {name:"원두 (g)"});
  await dose.fill("22");
  await dose.blur();
  await expect(page.getByRole("slider").first()).toHaveAttribute("max","24");
  const ice = page.getByRole("textbox", {name:"얼음 (g)"});
  await ice.fill("300");
  await expect(save(page)).toBeDisabled();
  await ice.fill("100.125");
  await save(page).click();
  await page.waitForURL(/recipes\/(?!new).+/);
  await page.goto(page.url()+"/edit");
  await expect(ice).toHaveValue("100.125");
  await page.getByRole("button",{name:"미세 조정 · 원두 (g)"}).click();
  await expect(page.getByRole("slider").first()).toHaveAttribute("min","20");
});

test("@a11y BL-04/05/08/09/12/13/19 stored dynamic pages", async ({page}) => {
  test.setTimeout(90000);
  await page.setViewportSize({width:360,height:800});
  await create(page,"/beans","긴 원두 Guji ".repeat(5));
  const bean = page.url();
  await create(page,"/recipes","R2");
  const recipe = page.url();
  await create(page,"/equipment","그라인더");
  await page.getByText("그라인더",{exact:true}).first().click();
  await page.waitForURL(/equipment\/.+\/edit/);
  const equipment = page.url();
  await page.goto("/logs/new");
  await page.getByText("세부 측정값").click();
  await expect(page.getByRole("slider")).toHaveCount(0);
  await page.getByRole("textbox",{name:"원두 (g)"}).fill("18");
  await page.getByRole("button",{name:"미세 조정 · 원두 (g)"}).click();
  await page.getByRole("slider").press("ArrowRight");
  await save(page).click();
  await page.waitForURL(/\/logs$/);
  await page.locator('a[href^="/logs/"]').first().click();
  await page.getByRole("button",{name:"테이스팅 추가"}).waitFor();
  const log = page.url();
  for (const url of [bean,bean+"/edit",recipe,recipe+"/edit",equipment,log,log+"/tasting"]) {
    await page.goto(url);
    await page.getByRole("heading",{level:1}).waitFor();
    await page.locator(".brew-screen :is(button,a)").first().waitFor();
    const results = await new AxeBuilder({page}).analyze();
    expect.soft(results.violations.filter(v => ["critical","serious"].includes(v.impact ?? "")).map(v=>v.id),url).toEqual([]);
    for (const width of [320,360,390,430,768,1280,0]) {
      await page.setViewportSize({width:width || 320,height:800});
      if (!width) {
        await page.evaluate(()=>{document.documentElement.style.fontSize="200%";});
      }
      expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),url).toBeLessThanOrEqual(0);
      await page.evaluate(()=>{document.documentElement.style.fontSize="";});
    }
  }
});

test("BL-23 through 28 guest routes preserve local data", async ({page}) => {
  await create(page,"/beans","로컬 A");
  const bean = page.url();
  for (const path of ["/settings/account/delete","/auth/migrate","/sync/conflict"]) {
    await page.goto(path);
    await page.getByRole("button",{name:"데이터 관리로 이동"}).click();
    await page.waitForURL("**/settings/data");
    await page.goBack();
    await page.getByRole("button",{name:"설정",exact:true}).click();
    await page.waitForURL("**/settings");
  }
  for (const path of ["/auth/sign-up","/auth/reset"]) {
    await page.goto(path);
    await page.locator("input").first().fill("guest@example.test");
    if (path === "/auth/sign-up") {
      await page.locator('input[type="password"]').first().fill("short");
      await expect(page.getByRole("button",{name:"가입하기"})).toBeDisabled();
    }
    await page.getByRole("button",{name:path === "/auth/sign-up" ? /이미 계정/ : "로그인으로"}).click();
    await page.waitForURL("**/auth/sign-in");
  }
  await page.getByRole("button",{name:"게스트로 계속"}).click();
  await page.waitForURL("/");
  await page.goto(bean);
  await expect(page.getByRole("heading",{level:1})).toHaveText("로컬 A");
});

test("BL-02/05 list recovery and stale edits", async ({page,context}) => {
  await page.goto("/beans");
  await expect(page.getByRole("heading",{level:1})).toBeVisible();
  await expect(page.getByPlaceholder("원두 검색")).toHaveCount(0);
  await create(page,"/beans","A");
  const url = page.url();
  await create(page,"/beans","B");
  await page.addInitScript(() => {
    if (sessionStorage.getItem("blocked")) return;
    IDBDatabase.prototype.transaction = new Proxy(IDBDatabase.prototype.transaction,{
      apply(target,db,args) {
        if (String(args[0]) === "beans") {
          sessionStorage.setItem("blocked","yes");
          throw Error("read failure");
        }
        return Reflect.apply(target,db,args);
      },
    });
  });
  await page.goto("/beans");
  await page.getByRole("button",{name:"다시 불러오기"}).click();
  const search = page.getByPlaceholder("원두 검색");
  await expect(page.locator('a[href^="/beans/"]')).toHaveCount(2);
  const heights = await search.evaluate(input=>[input.clientHeight,input.parentElement!.offsetHeight]);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  expect(heights[1]).toBeGreaterThanOrEqual(heights[0]);
  await search.fill("ZZZ");
  await expect(page.getByText("검색 결과가 없어요.")).toBeVisible();
  await page.getByRole("button",{name:"전체 해제"}).click();
  await expect(search).toHaveValue("");
  await page.goto(url+"/edit");
  await page.getByLabel(/^이름/).fill("stale");
  const newer = await context.newPage();
  await newer.goto(url+"/edit");
  await newer.getByLabel(/^이름/).fill("newer");
  await save(newer).click();
  await newer.waitForURL(url);
  await save(page).click();
  await expect(page.getByRole("region").getByText(/저장하지 못했어요/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^이름/)).toHaveValue("newer");
});

test("invalid IDs never expose a save action", async ({page}) => {
  for (const route of ["/beans/missing/edit","/recipes/missing/edit","/equipment/missing/edit","/logs/missing/tasting"]) {
    await page.goto(route);
    await expect(page.getByRole("heading",{level:1})).toHaveText(/찾을 수 없어요/);
    await expect(save(page)).toHaveCount(0);
  }
});

test("mobile keyboard inset, focus alone and restoration", async ({page}) => {
  await page.setViewportSize({width:390,height:800});
  await page.goto("/beans/new");
  await page.getByLabel(/^이름/).focus();
  await expect(page.locator(".bottom-nav")).toBeVisible();
  const resize = (height:number) => page.evaluate(h=>{
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport,"height",{value:h,configurable:true});
    viewport.dispatchEvent(new Event("resize"));
  },height);
  await resize(450);
  await expect(page.locator(".bottom-nav")).toBeHidden();
  const rect = await save(page).boundingBox();
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(450);
  await resize(800);
  await expect(page.locator(".bottom-nav")).toBeVisible();
});

test("BL-22 recipe default and actual water stay independent", async ({page}) => {
  await create(page,"/beans","Guji");
  await page.goto("/settings/water-brands");
  for (const name of ["Water A","Water B"]) {
    await page.getByLabel(/^이름/).fill(name);
    await page.getByRole("button",{name:"브랜드 추가"}).click();
    await expect(page.getByText(name)).toBeVisible();
  }
  const choose = async (name:string) => {
    await page.getByRole("combobox",{name:"물 브랜드"}).click();
    await page.getByRole("option",{name}).click();
  };
  await page.goto("/recipes/new");
  await page.getByLabel(/^이름/).fill("R2");
  await page.getByText("수온·분쇄도·물 브랜드").click();
  await choose("Water A");
  await save(page).click();
  await page.waitForURL(/recipes\/(?!new).+/);
  await expect(page.getByRole("heading",{level:1})).toHaveText("R2");
  await expect(page.getByText("Water A")).toBeVisible();
  const url = page.url();
  await page.getByRole("button",{name:"이 레시피로 기록"}).click();
  await page.getByText("세부 측정값").click();
  await choose("Water B");
  await save(page).click();
  await page.waitForURL("**/logs");
  await page.reload();
  await expect(page.getByText(/Water B/)).toBeVisible();
  await page.goto(url);
  await expect(page.getByText("Water A")).toBeVisible();
});

test("BL-18/19 equipment edit and deletion require confirmation", async ({page}) => {
  await page.goto("/equipment/new");
  const name = page.getByLabel(/^이름/);
  await name.fill("  ");
  await expect(save(page)).toBeDisabled();
  await name.fill("Grinder A");
  await save(page).click();
  await page.waitForURL("**/equipment");
  await page.reload();
  await page.getByText("Grinder A").click();
  await expect(name).toHaveValue("Grinder A");
  const editUrl = page.url();
  await name.fill("Grinder B");
  await page.getByRole("button",{name:"취소"}).click();
  await page.getByText("Grinder A").click();
  const remove = page.getByRole("button",{name:"삭제",exact:true});
  await remove.click();
  await page.getByRole("button",{name:"취소"}).last().click();
  await expect(name).toHaveValue("Grinder A");
  await remove.click();
  await page.getByRole("button",{name:"정말 삭제"}).click();
  await page.waitForURL("**/equipment");
  await page.goto(editUrl);
  await expect(page.getByRole("heading",{level:1})).toHaveText(/찾을 수 없어요/);
  await expect(save(page)).toHaveCount(0);
});
