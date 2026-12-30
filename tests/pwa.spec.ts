import { test, expect } from "./fixtures";
import { mockCloud } from "./mock-cloud";

test("설치 manifest와 아이콘을 제공하고 로그인 전에 설치 안내를 볼 수 있다", async ({ page }) => {
  await mockCloud(page, false); await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  const data = await page.evaluate(async () => (await fetch("/manifest.webmanifest")).json());
  expect(data.display).toBe("standalone"); expect(data.short_name).toBe("팜노트");
  await page.getByRole("button", { name: "휴대폰에 설치", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "팜노트 앱 설치" })).toBeVisible();
  await expect(dialog.getByText("계정 로그인과 일지 조회·저장에는 인터넷 연결이 필요해요.")).toBeVisible();
  await expect(dialog.locator(".install-icon")).toBeVisible();
});

test("설치 창 취소 후 안내를 유지하고 설치 완료 시 설치 버튼을 숨긴다", async ({ page }) => {
  await mockCloud(page, false); await page.goto("/");
  await expect(page.getByRole("heading", { name: "팜노트 로그인" })).toBeVisible();
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, { prompt: async () => {}, userChoice: Promise.resolve({ outcome: "dismissed" }) });
    window.dispatchEvent(event);
  });
  await page.getByRole("button", { name: "휴대폰에 설치", exact: true }).click();
  await page.getByRole("button", { name: "팜노트 설치", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("설치를 취소했어요");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(page.getByRole("button", { name: "휴대폰에 설치", exact: true })).toHaveCount(0);
});

test("서비스 워커는 프로덕션 화면에서 루트 범위로 등록한다", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.serviceWorker, "register", {
      configurable: true,
      value: async (url: string, options: RegistrationOptions) => {
        Object.assign(window, { __pwaRegistration: { url, ...options } });
        return {};
      },
    });
  });
  await mockCloud(page, false); await page.goto("/");
  await expect(page.getByRole("heading", { name: "팜노트 로그인" })).toBeVisible();
  if (process.env.PLAYWRIGHT_OFFLINE === "1") {
    await expect.poll(() => page.evaluate(() => (window as unknown as { __pwaRegistration?: unknown }).__pwaRegistration)).toEqual({ url: "/sw.js", scope: "/", updateViaCache: "none" });
  } else {
    expect(await page.evaluate(() => (window as unknown as { __pwaRegistration?: unknown }).__pwaRegistration)).toBeUndefined();
  }
});

test("오프라인 안내 화면은 연결 필요성과 큰 재시도 버튼을 제공한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto("/offline.html");
  await expect(page.getByRole("heading", { name: "인터넷 연결을 확인해 주세요" })).toBeVisible();
  const retry = page.getByRole("button", { name: "다시 연결하기" });
  expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});
