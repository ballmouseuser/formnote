import { test, expect } from "./fixtures";
import { mockCloud } from "./mock-cloud";
import { journalSchema } from "../lib/types";

function sample(long = false) {
  return journalSchema.parse({
    id: long ? "ca63c984-698f-4e61-a34e-1435b0eb9340" : "66c254d6-feb8-4b29-a86f-610e429f4fd2",
    date: "2026-12-30", house: "1번 하우스", zone: "A구역", stage: "수확", task: "수확", worker: "김농부",
    content: long ? "열매와 배지 상태를 살펴보고 수확한 내용을 기록했습니다.\n".repeat(70) : "오전 수확을 완료했습니다.",
    memo: long ? "다음 작업 때 확인할 내용입니다.\n".repeat(60) : "",
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`${viewport.width}px 상세 하단 버튼은 짧은 내용과 긴 내용에서 같은 위치를 유지한다`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    const state = await mockCloud(page); state.entries.push(sample(), sample(true));
    await page.goto("/"); await expect(page.locator(".entry-card")).toHaveCount(2);
    const tops: number[] = [];
    for (let index = 0; index < 2; index++) {
      await page.locator(".entry-card").nth(index).click();
      const dialog = page.getByRole("dialog", { name: "농장일지 상세", exact: true });
      await expect(dialog).toBeVisible();
      const footer = dialog.locator(".modal-footer");
      const box = (await footer.boundingBox())!; const frame = (await dialog.boundingBox())!;
      expect(Math.abs(box.y + box.height - frame.y - frame.height)).toBeLessThanOrEqual(2);
      tops.push(box.y);
      if (index === 1) {
        const body = dialog.locator(".detail-body");
        expect(await body.evaluate(el => el.scrollHeight > el.clientHeight)).toBeTruthy();
        await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
        await expect.poll(async () => Math.abs((await footer.boundingBox())!.y - box.y)).toBeLessThanOrEqual(1);
        await expect(dialog.getByRole("button", { name: "삭제", exact: true })).toBeInViewport();
        await expect(dialog.getByRole("button", { name: "일지 수정", exact: true })).toBeInViewport();
        await page.screenshot({ path: testInfo.outputPath("detail-footer.png") });
      }
      await dialog.getByRole("button", { name: "닫기", exact: true }).click();
    }
    expect(Math.abs(tops[0] - tops[1])).toBeLessThanOrEqual(1);
  });

  test(`${viewport.width}px 삭제 확인은 화면 중앙에 열리고 취소하면 상세 위치와 포커스를 유지한다`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    const state = await mockCloud(page); state.entries.push(sample(true));
    await page.goto("/"); await page.locator(".entry-card").click();
    const detail = page.getByRole("dialog", { name: "농장일지 상세", exact: true });
    const body = detail.locator(".detail-body");
    await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
    const scroll = await body.evaluate(el => el.scrollTop);
    await detail.getByRole("button", { name: "삭제", exact: true }).click();
    const confirmation = page.getByRole("alertdialog", { name: "일지를 삭제할까요?", exact: true });
    await expect(confirmation).toBeVisible();
    const box = (await confirmation.boundingBox())!;
    expect(box.height).toBeLessThan(viewport.height * 0.7);
    expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThanOrEqual(2);
    expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThanOrEqual(2);
    await expect(confirmation.getByRole("button", { name: "취소", exact: true })).toBeFocused();
    for (let index = 0; index < 4; index++) {
      await page.keyboard.press("Tab");
      const focus = await confirmation.evaluate(el => ({ inside: el.contains(document.activeElement), documentFocused: document.hasFocus(), tag: document.activeElement?.tagName }));
      // Native dialogs may Tab into browser chrome, but never the underlying page.
      expect(focus.inside || (!focus.documentFocused && focus.tag === "BODY"), JSON.stringify(focus)).toBeTruthy();
    }
    const labels = await page.locator("dialog[open]").evaluateAll(dialogs => dialogs.map(el => el.getAttribute("aria-labelledby")));
    expect(new Set(labels).size).toBe(2);
    await page.screenshot({ path: testInfo.outputPath("delete-confirmation.png") });
    await confirmation.getByRole("button", { name: "취소", exact: true }).click();
    await expect(detail).toBeVisible();
    await expect(detail.getByRole("button", { name: "삭제", exact: true })).toBeFocused();
    expect(await body.evaluate(el => el.scrollTop)).toBe(scroll);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await detail.getByRole("button", { name: "삭제", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(confirmation).toHaveCount(0); await expect(detail).toBeVisible();
    expect(state.entries).toHaveLength(1);
    await detail.getByRole("button", { name: "닫기", exact: true }).click();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
  });
}

test("삭제 실패는 확인창에서 안내하고 재시도 성공 후 두 창과 스크롤 잠금을 해제한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = await mockCloud(page); state.entries.push(sample(true)); state.failSave = true;
  await page.goto("/"); await page.locator(".entry-card").click();
  await page.getByRole("dialog").getByRole("button", { name: "삭제", exact: true }).click();
  const confirmation = page.getByRole("alertdialog", { name: "일지를 삭제할까요?", exact: true });
  await confirmation.getByRole("button", { name: "삭제하기", exact: true }).click();
  await expect(confirmation.getByRole("alert")).toContainText("서버에 연결하지 못했어요");
  expect(state.entries).toHaveLength(1);
  state.failSave = false;
  await confirmation.getByRole("button", { name: "삭제하기", exact: true }).click();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "우리 농장의 첫 이야기를 남겨 보세요" })).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
});
