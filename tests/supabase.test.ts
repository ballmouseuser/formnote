import { test } from "node:test";
import assert from "node:assert/strict";
import { fromRow, toRow } from "../lib/journal-mapping";
import { journalSchema } from "../lib/types";
import { ApiError, supabaseRequest } from "../lib/supabase-http";

const owner = "e6c52435-27d6-4cd9-bf7d-a742ca10cc47";
const entry = journalSchema.parse({ id: "ca63c984-698f-4e61-a34e-1435b0eb9340", date: "2026-12-30", house: "1번 하우스", stage: "수확", task: "수확", content: "오전 수확", worker: "농부", cost: "0", photos: [{ id: "photo", name: "사진.jpg", data: "data:image/jpeg;base64,private-photo" }], cropData: { harvest: { quantity: "12.5", unit: "kg" } } });
test("DB 전송에서 사진을 제외하고 서버가 정한 소유자를 사용한다", () => {
  const result = toRow({ ...entry, user_id: "untrusted" } as typeof entry, owner);
  assert.equal(result.user_id, owner);
  assert.equal(result.cost, 0); assert.equal(result.duration_minutes, null);
  assert.equal(result.crop_data.harvest?.quantity, "12.5");
  assert.equal(JSON.stringify(result).includes("private-photo"), false);
  assert.equal(Object.hasOwn(result, "photos"), false);
});
test("DB 레코드의 빈 숫자, 0, 작물별 데이터가 복원된다", () => {
  const row = { ...toRow(entry, owner), created_at: "2026-12-30T01:00:00Z", updated_at: "2026-12-30T02:00:00Z", zone: null, memo: null };
  const restored = fromRow(row);
  assert.equal(restored.cost, "0"); assert.equal(restored.duration, ""); assert.equal(restored.zone, "");
  assert.deepEqual(restored.photos, []); assert.deepEqual(restored.cropData, entry.cropData);
  assert.equal(restored.date, entry.date);
});
test("DB 전송 전 잘못된 UUID와 음수 비용을 거부한다", () => {
  assert.throws(() => toRow({ ...entry, id: "bad-id" }, owner));
  assert.throws(() => toRow({ ...entry, cost: "-1" }, owner));
  assert.throws(() => toRow(entry, "another-user"));
});
test("서버 API 요청은 공개키와 사용자 토큰을 보내고 캐시하지 않는다", async context => {
  const originalFetch = globalThis.fetch; const oldUrl = process.env.NEXT_PUBLIC_SUPABASE_URL; const oldKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  context.after(() => { globalThis.fetch = originalFetch; if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = oldUrl; if (oldKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = oldKey; });
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co"; process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-public-key";
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://example.supabase.co/rest/v1/journals");
    assert.equal(options?.cache, "no-store");
    const headers = new Headers(options?.headers); assert.equal(headers.get("apikey"), "test-public-key"); assert.equal(headers.get("Authorization"), "Bearer user-token");
    return new Response(JSON.stringify([]), { status: 200 });
  };
  assert.deepEqual(await supabaseRequest("/rest/v1/journals", {}, "user-token"), []);
  globalThis.fetch = async () => new Response(JSON.stringify({ code: "42501", message: "private-server-detail" }), { status: 403 });
  await assert.rejects(supabaseRequest("/rest/v1/journals"), error => error instanceof ApiError && error.status === 403 && !error.message.includes("private-server-detail"));
  globalThis.fetch = async () => { throw new Error("connection unavailable"); };
  await assert.rejects(supabaseRequest("/rest/v1/journals"), error => error instanceof ApiError && error.status === 503);
});
