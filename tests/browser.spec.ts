import { test, expect } from "./fixtures";
import { mockCloud } from "./mock-cloud";

test.beforeEach(async ({ page }) => { await mockCloud(page); });

test("일지 작성, 새로고침, 검색, 수정과 삭제", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "우리 농장의 첫 이야기를 남겨 보세요" })).toBeVisible();
  await page.getByRole("button", { name: "새 일지 작성", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("작업자", { exact: false }).fill("김농부");
  await dialog.getByLabel("하우스", { exact: false }).fill("1번 하우스");
  await dialog.getByLabel("생육 단계", { exact: false }).selectOption("생육");
  await dialog.getByRole("button", { name: "관수·양액", exact: true }).click();
  await dialog.getByLabel("작업 내용", { exact: false }).fill("오전 관수와 배액 확인");
  await dialog.getByRole("button", { name: "일지 저장하기" }).click();
  await expect(page.getByRole("status")).toContainText("저장했어요");
  await page.reload();
  await expect(page.getByRole("heading", { name: "오전 관수와 배액 확인" })).toBeVisible();
  await page.getByRole("textbox", { name: "일지 검색" }).fill("없는 내용");
  await expect(page.getByRole("heading", { name: "조건에 맞는 일지가 없어요" })).toBeVisible();
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await page.getByRole("heading", { name: "오전 관수와 배액 확인" }).click();
  await page.getByRole("button", { name: "일지 수정", exact: true }).click();
  await dialog.getByLabel("작업 내용", { exact: false }).fill("오전 관수 완료");
  await dialog.getByRole("button", { name: "수정 내용 저장" }).click();
  await page.getByRole("heading", { name: "오전 관수 완료" }).click();
  await dialog.getByRole("button", { name: "삭제", exact: true }).click();
  const confirmation = page.getByRole("alertdialog", { name: "일지를 삭제할까요?", exact: true });
  await confirmation.getByRole("button", { name: "취소", exact: true }).click();
  await expect(dialog.getByText("작업 내용", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "삭제", exact: true }).click();
  await confirmation.getByRole("button", { name: "삭제하기", exact: true }).click();
  await expect(page.getByRole("heading", { name: "우리 농장의 첫 이야기를 남겨 보세요" })).toBeVisible();
});

test("모바일에서 가로 넘침 없이 필수 입력 오류를 표시한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto("/");
  await expect(page.getByRole("heading", { name: "우리 농장의 첫 이야기를 남겨 보세요" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await page.getByRole("button", { name: "새 일지 작성", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "일지 저장하기" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await page.getByRole("dialog").getByLabel("작업자", { exact: false }).evaluate(el => (el as HTMLInputElement).validity.valueMissing)).toBeTruthy();
});

test("수확량을 저장하고 상세 필터로 조회하며 사진 첨부는 제공하지 않는다", async ({ page }) => {
  await page.goto("/");
  await page.locator(".quick-actions").getByRole("button", { name: "수확 기록", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("작업자", { exact: false }).fill("김농부");
  await dialog.getByLabel("하우스", { exact: false }).fill("2번 하우스");
  await dialog.getByLabel("작업 내용", { exact: false }).fill("오후 딸기 수확");
  await dialog.getByLabel("수확량 (kg)", { exact: false }).fill("12.5");
  await expect(dialog.locator('input[type="file"]')).toHaveCount(0);
  await dialog.getByRole("button", { name: "일지 저장하기" }).click();
  await expect(page.locator(".stat-value").filter({ hasText: "12.5 kg" })).toBeVisible();
  await page.getByRole("button", { name: "날짜·작업으로 찾기" }).click();
  await page.getByLabel("하우스 필터").selectOption("2번 하우스");
  await page.getByLabel("작업 종류 필터").selectOption("수확");
  await page.getByRole("heading", { name: "오후 딸기 수확" }).click();
  await expect(dialog.getByText("12.5 kg", { exact: true })).toBeVisible();
});

for (const width of [320, 390, 768]) {
  test(`${width}px 화면에서 큰 글자와 버튼, 한 열 입력을 유지한다`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const write = page.getByRole("button", { name: "새 일지 작성", exact: true });
    await expect(write).toBeEnabled();
    expect(await write.evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
    expect((await write.boundingBox())!.height).toBeGreaterThanOrEqual(56);
    const stats = await page.locator(".stat-card").evaluateAll(cards => cards.map(el => el.getBoundingClientRect().x));
    expect(new Set(stats.map(x => Math.round(x))).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
    await page.screenshot({ path: testInfo.outputPath("mobile-home.png"), fullPage: true });
    await write.click();
    const dialog = page.getByRole("dialog");
    const worker = dialog.getByLabel("작업자", { exact: false });
    const house = dialog.getByLabel("하우스", { exact: false });
    expect(await worker.evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
    expect((await worker.boundingBox())!.height).toBeGreaterThanOrEqual(56);
    expect(Math.round((await worker.boundingBox())!.x)).toBe(Math.round((await house.boundingBox())!.x));
    const water = dialog.getByRole("button", { name: "관수·양액", exact: true });
    expect((await water.boundingBox())!.height).toBeGreaterThanOrEqual(56);
    await water.click();
    const ec = dialog.getByLabel("EC (mS/cm)", { exact: false });
    const ph = dialog.getByLabel("pH (0~14)", { exact: false });
    expect(Math.round((await ec.boundingBox())!.x)).toBe(Math.round((await ph.boundingBox())!.x));
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    await expect(dialog.getByRole("button", { name: "일지 저장하기" })).toBeInViewport();
    await page.screenshot({ path: testInfo.outputPath("mobile-form.png") });
  });
}
