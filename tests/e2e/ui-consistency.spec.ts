import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 568 } });

test("save notice is transient, comparison and personal memo survive reload", async ({page}) => {
  const tap = (name: string) => page.getByRole("button", {name, exact: true}).click();
  const notice = page.getByText("브루를 저장했어요");
  const memo = "식으니 자두 향";
  await page.goto("/logs");
  await page.getByLabel("원두 이름").fill("에티오피아 구지");
  await tap("한 잔 기록하기");
  await expect(notice).toBeVisible();
  await tap("같은 조건으로 기록");
  await page.getByLabel("메모", {exact:true}).fill(memo);
  await expect(page.locator(".action-bar")).toHaveCSS("background-color", /^rgb\(/);
  await tap("저장");
  await expect(notice).toBeVisible();
  await page.reload();
  const entry = page.getByRole("link").filter({hasText:memo});
  await expect(entry).toHaveCount(1);
  await expect(notice).toHaveCount(0);
  await expect(page.locator(".bottom-nav")).toHaveCSS("background-color", /^rgb\(/);
  const candidate = (await entry.getAttribute("href"))!.split("/").pop();
  await tap("이전 잔과 비교");
  await expect(page).toHaveURL(new RegExp("candidate=" + candidate + "$"));
  await page.goBack();
  await expect(entry).toBeVisible();
  await expect(notice).toHaveCount(0);
  await page.goto("/");
  await expect(entry).toBeVisible();
});

test("recipe time and ratio use distinct notation", async ({page}) => {
  await page.goto("/recipes");
  const row = page.getByRole("link").filter({hasText:"클래식 아이스 푸어오버"});
  await expect(row).toContainText("1분 30초");
  await expect(row).toContainText("비율 1:15");
});

for (const language of ["ko", "en"]) {
  test(`responsive journal and recipe surfaces · ${language}`, async ({page}) => {
    test.setTimeout(90000);
    if (language === "en") {
      await page.goto("/settings");
      await page.getByRole("button", {name:"English"}).click();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    }
    for (const route of ["/", "/logs", "/logs/new", "/recipes", "/timer"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", {level:1})).toBeVisible();
      if (route === "/recipes") {
        await expect(page.getByRole("link").filter({hasText:language === "ko" ? "비율 1:15" : "Ratio 1:15"}).first()).toBeVisible();
      }
      for (const colorScheme of ["light", "dark"] as const) {
        await page.emulateMedia({colorScheme});
        for (const scale of [100, 200]) {
          await page.evaluate(size => { document.documentElement.style.fontSize = size + "%"; }, scale);
          for (const width of [320,360,390,430,767,768,1280]) {
            await page.setViewportSize({width,height:844});
            const context = [route, colorScheme, scale, width].join(" ");
            await expect.poll(() => page.locator(".astryx-layout-content").evaluate(el =>
              Math.max(el.scrollWidth - el.clientWidth, document.documentElement.scrollWidth - innerWidth)),
              {message:context}).toBe(0);
            await expect(page.locator(".bottom-nav"), context).toBeVisible({visible:width < 768});
          }
        }
      }
    }
  });
}
