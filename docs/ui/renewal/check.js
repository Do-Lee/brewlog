import { chromium, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
const browser = await (
  process.argv.includes("webkit") ? webkit : chromium
).launch();
const ctx = await browser.newContext({
  viewport: { width: 360, height: 800 },
  reducedMotion: "reduce",
});
const p = await ctx.newPage();
const base = "http://localhost:5173",
  demo = base + "/docs/ui/renewal/";
p.setDefaultTimeout(5000);
p.on("pageerror", (e) => console.log(e.message));
const btn = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const view = async (name) => {
  await p.locator("h1").first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  const metrics = await p.evaluate(() => {
    const a =
      document.querySelector(".astryx-layout-content") ||
      document.documentElement;
    return [
      a.scrollHeight,
      a.clientHeight,
      document.documentElement.scrollWidth,
    ];
  });
  console.log(name, metrics);
  if (!process.argv.includes("webkit"))
    await p.screenshot({ path: "docs/qa/runs/renewal-v2/" + name + ".png" });
  const issues = (
    await new AxeBuilder({ page: p }).analyze()
  ).violations.filter((x) => ["critical", "serious"].includes(x.impact));
  assert.deepEqual(
    issues.map((x) => [x.id, x.nodes[0].target]),
    [],
  );
};
const route = async (url) => {
  await p.goto(url);
  await p.locator("h1").first().waitFor();
};
const state = () =>
  p.evaluate(() => JSON.parse(sessionStorage.getItem("brewlog-prototype-2")));
try {
  await route(base + "/beans/new");
  await p.getByLabel("이름").fill("Ethiopia Guji");
  await btn("저장");
  await p.getByRole("heading", { name: "Ethiopia Guji" }).waitFor();
  const r = await p.evaluate(async () => {
    const {
      recipesRepo,
      recipeStepsRepo,
      logsRepo,
      beansRepo,
      ensureOnboardingRecipes,
    } = await import("/src/data/repositories.ts");
    await ensureOnboardingRecipes();
    const { createLogFromRecipe, repeatFromParent } = await import(
      "/src/services/log-service.ts"
    );
    const recipes = await recipesRepo.list(),
      recipe = recipes.find((x) => x.name === "Hoffmann V60");
    const parent = createLogFromRecipe({
      recipe,
      steps: (await recipeStepsRepo.list()).filter(
        (x) => x.recipeId === recipe.id,
      ),
      beanId: (await beansRepo.list())[0].id,
      actual: { actualCupMl: 240, waterTempC: 92, brewTimeS: 210 },
      now: "2026-12-14T00:00:00Z",
    });
    const child = repeatFromParent({
      parent,
      changedVariable: "temperature",
      changedValue: "90",
      actual: { actualCupMl: 242, brewTimeS: 210 },
      now: "2026-12-14T01:00:00Z",
    });
    await logsRepo.save(parent);
    await logsRepo.save(child);
    return {
      list: recipes.map((x) => x.name),
      id: recipe.id,
      other: recipes.find((x) => x.name === "4:6 Kasuya").id,
      child: child.id,
    };
  });
  console.log(r.list);
  await route(base + "/");
  await p.getByText("Hoffmann V60", { exact: false }).first().waitFor();
  await view("old-home");
  await p.getByText("전체 통계 보기").click();
  await btn("기록 비교");
  await p.getByText("기준 기록").first().waitFor();
  await view("old-compare");

  for (const [i, label] of ["기준 기록", "비교 기록"].entries()) {
    await p.getByRole("combobox", { name: label }).click();
    const choices = p.getByRole("option", { name: /Hoffmann V60/ });
    console.log("labels", await choices.allTextContents());
    await choices.nth(1 - i).click();
  }
  await p.getByText("92°C", { exact: false }).first().waitFor();
  await view("old-result");
  await route(demo);
  await btn("이전 잔과 비교");
  await p.getByText("92 °C → 90 °C").waitFor();
  await route(base + "/timer?recipe=" + r.id);
  await p.locator(".digital-value").waitFor();
  await view("old-timer");
  await btn("다음 단계");
  console.log("old step2", await p.locator(".digital-value").textContent());
  await route(base + "/timer?recipe=" + r.other);
  await p.getByText("4:6 Kasuya", { exact: false }).first().waitFor();
  await btn("기록으로 저장");
  await p.getByLabel("실제 컵").waitFor();
  await view("old-quick");
  await p.getByLabel("실제 컵").fill("240");
  await btn("저장");
  await p.waitForURL("**/logs");
  const saved = await p.evaluate(
    async (ids) =>
      (await (await import("/src/data/repositories.ts")).logsRepo.list()).find(
        (x) => x.brewedAt !== "2026-12-14T00:00:00Z" && x.id !== ids.child,
      ),
    r,
  );
  console.log("old retained", saved.recipeId === r.other);
  await route(base + "/logs/" + saved.id + "/tasting");
  await p.getByRole("button", { name: /과일/ }).first().waitFor();
  await view("old-taste");
  await p.getByRole("button", { name: /과일/ }).first().click();
  await p.getByLabel("레몬").check();
  await btn("저장");
  await p.waitForURL(base + "/logs/" + saved.id);
  console.log(
    "old taste",
    await p.evaluate(async () => {
      const v = (
        await (await import("/src/data/repositories.ts")).tastingsRepo.list()
      )[0];
      return [
        v.acidity,
        v.sweetness,
        v.bitterness,
        v.body,
        v.aroma,
        v.aftertaste,
        v.overall,
      ];
    }),
  );
  await route(demo);
  await view("new-home");
  await route(demo + "#/timer");
  await view("new-timer");
  await btn("다음 단계");
  await p.getByText("00:30").waitFor();
  assert.equal(await p.locator("time").innerText(), "00:30");
  await btn("시작");
  await btn("일시정지");
  p.once("dialog", (d) => d.accept());
  await p.locator("select").selectOption("1", { timeout: 2000 });
  await btn("기록 열기");
  await p.getByLabel("실제 컵").waitFor();
  await view("new-quick");
  await p.getByLabel("실제 컵").fill("240");
  await btn("기록 저장");
  await btn("테이스팅 추가");
  await p.getByRole("button", { name: /과일/ }).first().waitFor();
  await view("new-taste");
  await p.getByRole("button", { name: /과일/ }).first().click();
  await p.getByLabel("레몬").check();
  await btn("평가 저장");
  await p.getByText("과일 · 레몬").waitFor();
  await p.reload();
  await p.getByText("과일 · 레몬").waitFor();
  assert.equal((await state()).cups.at(-1).recipe, 1);
  assert.deepEqual((await state()).tastes[2][0].scores, Array(7).fill(""));
  await route(demo + "#/compare?id=1");
  await view("new-compare");
  await btn("한 가지만 바꿔 다시");
  await btn("수온");
  await p.getByLabel("수온 (°C)").fill("88");
  await btn("기록 저장");
  await btn("이전 잔과 비교");
  await p.getByText("90 °C → 88 °C").waitFor();
  assert.equal((await state()).cups[1].temp, "90");
  assert.equal((await state()).cups[3].parent, 1);
  await route(demo);
  await p.locator("summary").first().click();
  await btn("첫 사용자로 시작");
  await btn("첫 원두 등록");
  await p.getByLabel("이름").fill("Ethiopia Guji");
  await btn("저장");
  await btn("기록 저장");
  await btn("테이스팅 추가");
  assert.equal((await state()).cups.length, 1);
  await route(demo);
  await p.locator("summary").first().click();
  await btn("예시 복원");
  await btn("빠른 기록");
  await p.getByLabel("실제 컵").fill("222");
  await p.reload();
  assert.equal(await p.getByLabel("실제 컵").inputValue(), "222");
  const issues = [];
  for (const lang of ["ko", "en"]) {
    if (lang === "en") await btn("EN");
    for (const [path, title] of [
      ["/", /홈|Home/],
      ["/brew", /추출할 레시피|Choose a recipe/],
      ["/timer", /타이머|timer/],
      ["/quick", /빠른|Quick/],
      ["/taste?id=1", /테이스팅|Tasting/],
      ["/compare?id=1", /비교|Compare/],
    ]) {
      await route(demo + "#" + path);
      await p.getByRole("heading", { level: 1, name: title }).waitFor();
      for (const width of [360, 390, 430, 768, 1280, 320]) {
        await p.setViewportSize({ width, height: 800 });
        await p.evaluate((w) => {
          document.documentElement.style.fontSize = w === 320 ? "200%" : "";
        }, width);
        const bad = await p.evaluate(async () => {
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
          return Array.from(
            document.querySelectorAll(".demo, .demo *, .bottom-nav"),
          )
            .filter(
              (e) =>
                e.clientWidth &&
                e.scrollWidth > e.clientWidth + 2 &&
                !e.matches("input,select"),
            )
            .map((e) => e.tagName + "." + e.className)
            .slice(0, 4);
        });
        if (bad.length) issues.push([path, width, lang, bad]);
      }
    }
  }
  console.log("overflow", issues);
  assert.equal(issues.length, 0);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
  await btn("한국어");
  await route(demo);
  await p.locator("summary").first().click();
  await btn("예시 복원");
  await route(demo + "#/timer");
  await p.clock.install();
  for (const [i, seconds] of [45, 30, 30, 105].entries()) {
    await btn("시작");
    await p.clock.fastForward((seconds + 3) * 1000);
    await p.getByText("00:00").waitFor();
    if (i < 3) await btn("다음 단계");
  }
  await p.getByText("측정 시간 210 s").waitFor();
  await btn("기록 열기");
  assert.equal(await p.getByLabel("추출 시간").inputValue(), "");
  await btn("측정 시간 적용 · 210 s");
  assert.equal(await p.getByLabel("추출 시간").inputValue(), "210");
  console.log("210s verified");
} finally {
  await browser.close();
}
