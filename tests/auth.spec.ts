import { test, expect } from "./fixtures";
import { mockCloud } from "./mock-cloud";

test("이메일 로그인 오류, 로그인 성공과 로그아웃", async ({ page }) => {
  await mockCloud(page, false); await page.goto("/");
  await expect(page.getByRole("heading", { name: "팜노트 로그인" })).toBeVisible();
  await page.getByLabel("이메일", { exact: true }).fill("farmer@example.com");
  await page.getByLabel("비밀번호", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "로그인하기", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "이메일 또는 비밀번호" })).toBeVisible();
  await page.getByLabel("비밀번호", { exact: true }).fill("farm-password");
  await page.getByRole("button", { name: "로그인하기", exact: true }).click();
  await expect(page.getByRole("heading", { name: "우리 농장의 첫 이야기를 남겨 보세요" })).toBeVisible();
  await page.getByRole("button", { name: "로그아웃", exact: true }).click();
  await expect(page.getByRole("heading", { name: "팜노트 로그인" })).toBeVisible();
});
test("회원가입 후 이메일 인증 안내를 표시한다", async ({ page }) => {
  await mockCloud(page, false); await page.goto("/");
  await page.getByRole("button", { name: "회원가입", exact: true }).click();
  await page.getByLabel("이메일", { exact: true }).fill("farmer@example.com");
  await page.getByLabel("비밀번호", { exact: true }).fill("farm-password");
  await page.getByRole("button", { name: "회원가입하기" }).click();
  await expect(page.getByRole("status")).toContainText("이메일 인증");
});
test("조회 실패를 빈 목록으로 표시하지 않고 재시도한다", async ({ page }) => {
  const state = await mockCloud(page); state.failLoad = true; await page.goto("/");
  await expect(page.getByRole("alert").filter({ hasText: "서버에 연결하지 못했어요" })).toBeVisible();
  await expect(page.getByRole("button", { name: "새 일지 작성", exact: true })).toBeDisabled();
  state.failLoad = false; await page.getByRole("button", { name: "다시 불러오기" }).click();
  await expect(page.getByRole("heading", { name: "우리 농장의 첫 이야기를 남겨 보세요" })).toBeVisible();
});

test("저장 실패 시 작성 내용을 유지하고 재시도할 수 있다", async ({ page }) => {
  const state = await mockCloud(page); state.failSave = true; await page.goto("/");
  await page.locator(".quick-actions").getByRole("button", { name: "수확 기록", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("작업자", { exact: false }).fill("김농부");
  await dialog.getByLabel("하우스", { exact: false }).fill("1번 하우스");
  await dialog.getByLabel("작업 내용", { exact: false }).fill("저장 재시도 기록");
  await dialog.getByRole("button", { name: "일지 저장하기" }).click();
  await expect(dialog.getByRole("alert")).toContainText("서버에 연결하지 못했어요");
  await expect(dialog.getByLabel("작업 내용", { exact: false })).toHaveValue("저장 재시도 기록");
  expect(state.entries).toHaveLength(0); state.failSave = false;
  await dialog.getByRole("button", { name: "일지 저장하기" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "저장 재시도 기록" })).toBeVisible();
});

test("브라우저 원본을 보존하고 사진 없이 중복을 건너뛰어 가져온다", async ({ page }) => {
  const state = await mockCloud(page);
  await page.addInitScript(() => {
    localStorage.setItem("farmnote.journals.v1", JSON.stringify({ version: 1, entries: [{ id: "ca63c984-698f-4e61-a34e-1435b0eb9340", date: "2026-12-30", house: "1번 하우스", stage: "수확", task: "수확", content: "브라우저에 있던 기록", worker: "농부", photos: [{ id: "photo", name: "사진.jpg", data: "data:image/jpeg;base64,private-photo" }] }] }));
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "우리 농장의 첫 이야기를 남겨 보세요" })).toBeVisible();
  await page.getByRole("button", { name: "팜노트 사용 안내" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "브라우저 기록 확인", exact: true }).click();
  await dialog.getByRole("button", { name: "내 계정으로 가져오기", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("1개 기록을 가져왔어요");
  expect(state.entries).toHaveLength(1); expect(state.entries[0].photos).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("farmnote.journals.v1"))).toContain("private-photo");
  await dialog.getByRole("button", { name: "브라우저 기록 확인", exact: true }).click();
  await dialog.getByRole("button", { name: "내 계정으로 가져오기", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("0개 기록을 가져왔어요");
  expect(state.entries).toHaveLength(1);
});
