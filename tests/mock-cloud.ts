import { expect, type Page } from "@playwright/test";
import type { Journal } from "../lib/types";

export const mockAccount = { id: "e6c52435-27d6-4cd9-bf7d-a742ca10cc47", email: "farmer@example.com" };
export async function mockCloud(page: Page, signedIn = true) {
  const state = { signedIn, entries: [] as Journal[], failSave: false, failLoad: false };
  await page.route("**/api/auth", async route => {
    const method = route.request().method();
    if (method === "DELETE") { state.signedIn = false; await route.fulfill({ json: { ok: true } }); return; }
    if (method === "POST") {
      const body = route.request().postDataJSON();
      if (body.mode === "signup") { await route.fulfill({ json: { account: null, message: "이메일 인증 후 로그인해 주세요." } }); return; }
      if (body.password !== "farm-password") { await route.fulfill({ status: 401, json: { error: "이메일 또는 비밀번호를 확인해 주세요." } }); return; }
      state.signedIn = true;
    }
    await route.fulfill({ status: state.signedIn ? 200 : 401, json: state.signedIn ? { account: mockAccount } : { error: "로그인 후 이용해 주세요." } });
  });
  await page.route("**/api/journals", async route => {
    const method = route.request().method();
    if (!state.signedIn) { await route.fulfill({ status: 401, json: { error: "로그인 후 이용해 주세요." } }); return; }
    if ((method === "GET" && state.failLoad) || (method !== "GET" && state.failSave)) { await route.fulfill({ status: 503, json: { error: "서버에 연결하지 못했어요." } }); return; }
    if (method === "GET") { await route.fulfill({ json: { entries: state.entries } }); return; }
    const body = route.request().postDataJSON();
    expect(JSON.stringify(body)).not.toContain("data:image/");
    if (method === "DELETE") { state.entries = state.entries.filter(e => e.id !== body.id); await route.fulfill({ json: { ok: true } }); return; }
    if (method === "PATCH") { expect(body.photos).toBeUndefined(); const saved = { ...body, photos: [] }; state.entries = state.entries.map(e => e.id === saved.id ? saved : e); await route.fulfill({ json: { entry: saved } }); return; }
    const incoming = body.entries.filter((entry: Journal) => !state.entries.some(e => e.id === entry.id)).map((entry: Journal) => { expect(entry.photos).toBeUndefined(); return { ...entry, photos: [] }; });
    state.entries.push(...incoming); await route.fulfill({ json: { entries: incoming } });
  });
  return state;
}
