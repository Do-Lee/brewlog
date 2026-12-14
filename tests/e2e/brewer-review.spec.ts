import { expect, test, type Page } from "@playwright/test";
const button = (p:Page,name:string) => p.getByRole("button",{name,exact:true});
const tap = (p:Page,name:string) => button(p,name).click();
test.use({viewport:{width:390,height:844}});
test("water edit rejects negative input and preserves 85 ppm after reload",async({page:p})=>{
  await p.goto("/settings/water-brands");
  await p.getByLabel(/^이름/).fill("제주");
  const tds=p.getByLabel("TDS (ppm)");
  await tds.fill("85");
  await tap(p,"브랜드 추가");
  await tap(p,"편집");
  await tds.fill("-50");
  await expect(button(p,"수정 저장")).toBeDisabled();
  await p.reload();
  await tap(p,"편집");
  await expect(tds).toHaveValue("85");
  await tds.fill("");
  await tap(p,"수정 저장");
  await tap(p,"편집");
  await expect(tds).toHaveValue("");
});
test("removed step is not editable and undo restores draft",async({page:p})=>{
  await p.goto("/recipes/new");
  await tap(p,"+ 단계 추가");
  const title=p.getByLabel("1단계 제목");
  await title.fill("뜸");
  await tap(p,"단계 삭제");
  await expect(title).toHaveCount(0);
  await tap(p,"삭제 취소");
  await expect(title).toHaveValue("뜸");
});
test("timer never contradicts edited water target",async({page:p})=>{
  await p.goto("/recipes");
  await p.getByText("Hoffmann V60",{exact:true}).first().click();
  await tap(p,"편집");
  await p.getByLabel("누적 물량 (g)").first().fill("80");
  await tap(p,"저장");
  await p.getByRole("button",{name:/타이머 (시작|준비)/}).click();
  await expect(p.getByText("누적 목표 80 g")).toBeVisible();
  await expect(p.getByText(/60\s*g까지/)).toHaveCount(0);
  await expect(p.getByText(/스월/)).toBeVisible();
});
test("log and tasting notes survive reload without empty score rows",async({page:p})=>{
  await p.goto("/logs");
  await p.getByLabel("원두 이름").fill("과테말라");
  await tap(p,"한 잔 기록하기");
  await tap(p,"새 기록");
  await tap(p,"세부 측정값");
  await p.getByLabel("메모").fill("한 눈금 곱게");
  await tap(p,"저장");
  await p.locator('a[href^="/logs/"]').first().click();
  await tap(p,"테이스팅 추가");
  await p.getByLabel("메모").fill("식으니 자두 향");
  await tap(p,"저장");
  await button(p,"테이스팅 추가").waitFor();
  await p.reload();
  await expect(p.getByText("식으니 자두 향")).toBeVisible();
  await expect(p.getByText("한 눈금 곱게")).toBeVisible();
  await tap(p,"브루 기록 삭제");
  await expect(p.getByRole("alertdialog")).toContainText("연결된 시음");
  await tap(p,"취소");
  await expect(p.getByText(/^—/)).toHaveCount(0);
});
test("only one primary grinder after reload",async({page:p})=>{
  for(const name of ["A","B"]){
    await p.goto("/equipment/new");
    await p.getByLabel(/^이름/).fill(name);
    await p.getByText("이 유형의 대표 장비로 지정",{exact:true}).click();
    await tap(p,"저장");
    await p.waitForURL("**/equipment");
  }
  await p.reload();
  await expect(p.getByText("대표",{exact:true})).toHaveCount(1);
  await expect(p.getByRole("listitem").filter({has:p.getByRole("link",{name:/B 그라인더/})}).getByText("대표")).toBeVisible();
});
test("delete dialog identifies the bean and restores focus on Escape",async({page:p})=>{
  await p.goto("/beans/new");
  await p.getByLabel(/^이름/).fill("아리차");
  await tap(p,"저장");
  const remove = button(p,"삭제");
  await remove.focus();
  await remove.press("Enter");
  const dialog = p.getByRole("alertdialog",{name:/아리차/});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button",{name:"취소"})).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  await p.reload();
  await expect(p.getByRole("heading",{level:1})).toHaveText("아리차");
});

test("failed deletion keeps the dialog and original bean",async({page:p})=>{
  await p.goto("/beans/new");
  await p.getByLabel(/^이름/).fill("아리차");
  await tap(p,"저장");
  await tap(p,"삭제");
  await p.evaluate(()=>{
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      const request = put.apply(this,args);
      if (this.name==="beans") {
        IDBObjectStore.prototype.put=put;
        this.transaction.abort();
      }
      return request;
    };
  });
  await tap(p,"정말 삭제");
  await expect(p.getByRole("alertdialog").getByRole("alert")).toBeVisible();
  await tap(p,"취소");
  await p.reload();
  await expect(p.getByRole("heading",{level:1})).toHaveText("아리차");
});

test("one tap temperature adjustment and keyboard rating save only selected values",async({page:p})=>{
  await p.goto("/logs");
  await p.getByLabel("원두 이름").fill("카투라");
  await tap(p,"한 잔 기록하기");
  await tap(p,"새 기록");
  const score=button(p,"별 4개");
  await score.press("Space");
  await expect(score).toHaveAttribute("aria-pressed","true");
  await tap(p,"세부 측정값");
  await p.getByLabel("수온 (°C)").fill("92");
  await tap(p,"저장");
  await tap(p,"같은 조건으로 기록");
  await tap(p,"수온 −1 °C");
  await tap(p,"저장");
  await tap(p,"이전 잔과 비교");
  await expect(p.getByText(/92°C → 91°C/)).toBeVisible();
  await expect(p.getByText("유효 0건")).toHaveCount(0);
});
