import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import manifest from "../app/manifest";

type FetchRequest = { method: string; url: string; mode: string };
function worker() {
  const handlers: Record<string, (event: unknown) => void> = {};
  const stored = new Map<string, Response>();
  const added: string[] = []; const deleted: string[] = [];
  let requests = 0; let online = true;
  const offline = fs.readFileSync("public/offline.html", "utf8");
  vm.runInNewContext(fs.readFileSync("public/sw.js", "utf8"), {
    self: { location: new URL("https://farmnote.test/sw.js"), addEventListener: (name: string, handler: (event: unknown) => void) => { handlers[name] = handler; }, skipWaiting: async () => {}, clients: { claim: async () => {} } },
    caches: {
      open: async () => ({ addAll: async (urls: string[]) => { for (const url of urls) { added.push(url); stored.set(url, new Response(url === "/offline.html" ? offline : "icon")); } } }),
      keys: async () => ["farmnote-static-v0", "farmnote-static-v1", "unrelated-cache"],
      delete: async (name: string) => { deleted.push(name); return true; },
      match: async (name: string) => stored.get(name)?.clone(),
    },
    fetch: async () => { requests++; if (!online) throw new Error("offline"); return new Response("live application, never cached"); },
    URL, Response,
  });
  async function lifecycle(name: string) { let job: Promise<unknown> | undefined; handlers[name]({ waitUntil: (promise: Promise<unknown>) => { job = promise; } }); await job; }
  function request(input: FetchRequest) { let result: Promise<Response> | undefined; handlers.fetch({ request: input, respondWith: (promise: Promise<Response>) => { result = promise; } }); return result; }
  return { added, deleted, stored, lifecycle, request, setOnline: (value: boolean) => { online = value; }, requestCount: () => requests };
}

test("설치 manifest는 동일 출처의 PNG와 독립 앱 실행 설정을 제공한다", () => {
  const data = manifest();
  assert.equal(data.lang, "ko"); assert.equal(data.start_url, "/"); assert.equal(data.scope, "/"); assert.equal(data.display, "standalone");
  assert.ok(data.icons?.some(icon => icon.sizes === "192x192"));
  assert.ok(data.icons?.some(icon => icon.sizes === "512x512" && icon.purpose === "maskable"));
  for (const icon of data.icons || []) {
    assert.ok(icon.src.startsWith("/icons/"));
    const bytes = fs.readFileSync(`public${icon.src}`);
    assert.equal(bytes.subarray(1, 4).toString(), "PNG");
    const [width, height] = icon.sizes!.split("x").map(Number);
    assert.equal(bytes.readUInt32BE(16), width); assert.equal(bytes.readUInt32BE(20), height);
  }
});
test("서비스 워커는 공개 오프라인 안내와 아이콘만 미리 저장한다", async () => {
  const sw = worker(); await sw.lifecycle("install");
  assert.deepEqual(sw.added, ["/offline.html", "/icons/farmnote-192.png", "/icons/farmnote-512.png"]);
  assert.equal(sw.stored.has("/"), false); assert.equal(sw.stored.has("/api/journals"), false);
});
test("로그인·일지 API, 변경 요청과 외부 요청은 가로채지 않는다", () => {
  const sw = worker();
  for (const input of [
    { method: "GET", url: "https://farmnote.test/api/auth", mode: "navigate" },
    { method: "GET", url: "https://farmnote.test/api/journals", mode: "cors" },
    { method: "POST", url: "https://farmnote.test/api/journals", mode: "cors" },
    { method: "GET", url: "https://external.example/", mode: "navigate" },
    { method: "GET", url: "https://farmnote.test/_next/static/app.js", mode: "cors" },
  ]) assert.equal(sw.request(input), undefined);
  assert.equal(sw.requestCount(), 0);
});
test("실제 페이지는 네트워크로 읽고 저장하지 않으며 실패할 때만 오프라인 안내를 보여 준다", async () => {
  const sw = worker(); await sw.lifecycle("install");
  const request = { method: "GET", url: "https://farmnote.test/", mode: "navigate" };
  assert.equal(await (await sw.request(request))!.text(), "live application, never cached");
  assert.equal(sw.stored.has("/"), false);
  sw.setOnline(false);
  assert.match(await (await sw.request(request))!.text(), /인터넷 연결을/);
  sw.setOnline(true);
  assert.equal(await (await sw.request(request))!.text(), "live application, never cached");
});
test("캐시가 없는 연결 실패에도 503 안내를 반환한다", async () => {
  const sw = worker(); sw.setOnline(false);
  const response = await sw.request({ method: "GET", url: "https://farmnote.test/", mode: "navigate" });
  assert.equal(response?.status, 503); assert.match(await response!.text(), /인터넷 연결/);
});
test("업데이트 시 팜노트의 이전 버전 캐시만 정리한다", async () => {
  const sw = worker(); await sw.lifecycle("activate");
  assert.deepEqual(sw.deleted, ["farmnote-static-v0"]);
});
