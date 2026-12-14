import { test, expect, type Page } from "@playwright/test";
async function select(page: Page, label: string, name: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name, exact: true }).click();
}
test("equipment presets fill editable fields and allow a custom model", async ({
  page,
}) => {
  await page.goto("/equipment/new");
  await select(page, "제품 선택", "Comandante C40 MK4");
  await expect(page.getByLabel(/^이름/)).toHaveValue("Comandante C40 MK4");
  await expect(page.getByLabel("브랜드", { exact: true })).toHaveValue(
    "Comandante",
  );
  await expect(page.getByLabel("모델", { exact: true })).toHaveValue("C40 MK4");
  await page.getByLabel("메모").fill("보존");
  await select(page, "제품 선택", "직접 입력");
  await page.getByLabel(/^이름/).fill("핸드밀");
  await expect(page.getByLabel("모델", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("메모")).toHaveValue("보존");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await page.waitForURL("**/equipment");
  await page.reload();
  await expect(page.getByText("핸드밀")).toBeVisible();
});
test("water preset does not invent TDS and recipe saves a grinder alongside custom water", async ({
  page,
}) => {
  await page.goto("/settings/water-brands");
  await select(page, "물 선택", "제주삼다수");
  await expect(page.getByLabel(/^이름/)).toHaveValue("제주삼다수");
  await expect(page.getByLabel("TDS (ppm)")).toHaveValue("");
  await page.goto("/recipes/new");
  await page.getByLabel(/^이름/).fill("등록 테스트");
  await page.getByText("수온·분쇄도·물 브랜드").click();
  await select(page, "그라인더", "1Zpresso K-Ultra");
  await select(page, "물 브랜드", "직접 입력");
  await page.getByLabel("새 물 이름").fill("나의 배합수");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await page.getByText("타이머 준비").waitFor();
  await page.reload();
  await expect(page.getByText("나의 배합수")).toBeVisible();
  await page.getByRole("button", { name: "편집", exact: true }).click();
  await page.getByText("수온·분쇄도·물 브랜드").click();
  await expect(page.getByRole("combobox", { name: "그라인더" })).toContainText(
    "1Zpresso K-Ultra",
  );
  await page.goto("/settings/water-brands");
  await expect(page.getByText("나의 배합수")).toBeVisible();
});
