import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeStorage, emptyFilters, filterEntries, harvestTotals, todayString } from "../lib/journal";
import { journalSchema, irrigationSchema } from "../lib/types";

const base = { id: "test", date: "2026-12-30", house: "1번 하우스", stage: "수확", task: "수확", content: "오전 수확", worker: "농부" };
const entry = (data = {}) => journalSchema.parse({ ...base, ...data });
test("예전 기록은 기본값으로 보완한다", () => { const result = decodeStorage(JSON.stringify([base])); assert.equal(result.warning, null); assert.equal(result.entries[0].cropId, "strawberry"); assert.deepEqual(result.entries[0].photos, []); assert.deepEqual(result.entries[0].cropData, {}); });
test("손상된 저장소와 알 수 없는 버전을 안전하게 처리한다", () => { for (const value of ["{broken", "null", '{"version":9,"entries":[]}', "42"]) { const result = decodeStorage(value); assert.ok(result.warning); assert.deepEqual(result.entries, []); } });
test("유효하지 않은 행은 경고하고 정상 기록은 유지한다", () => { const result = decodeStorage(JSON.stringify({ version: 1, entries: [base, { ...base, id: "bad", house: "" }, { ...base }] })); assert.equal(result.entries.length, 1); assert.ok(result.warning); });
test("검색과 네 가지 필터를 함께 적용한다", () => { const a = entry(); const b = entry({ id: "other", date: "2026-12-29", house: "2번 하우스", task: "관수·양액" }); const filters = { search: "오전", date: a.date, house: a.house, stage: a.stage, task: a.task }; assert.deepEqual(filterEntries([b, a], filters).map(e => e.id), [a.id]); assert.equal(filterEntries([a], { ...emptyFilters, house: "다른 하우스" }).length, 0); });
test("날짜를 내림차순으로 정렬하고 원본은 유지한다", () => { const a = entry({ id: "older", date: "2026-12-01" }); const b = entry(); const input = [a, b]; assert.deepEqual(filterEntries(input, emptyFilters).map(e => e.id), [b.id, a.id]); assert.equal(input[0].id, a.id); });
test("수확량은 서로 다른 단위를 합치지 않는다", () => { const list = [entry({ id: "a", cropData: { harvest: { quantity: "12.5", unit: "kg" } } }), entry({ id: "b", cropData: { harvest: { quantity: "2", unit: "상자" } } }), entry({ id: "c", cropData: { harvest: { quantity: "0.5", unit: "kg" } } })]; assert.equal(harvestTotals(list), "13 kg · 2 상자"); assert.equal(harvestTotals([]), ""); });
test("EC와 pH를 비워둘 수 있고 입력 범위는 검사한다", () => { assert.ok(irrigationSchema.safeParse({}).success); assert.ok(irrigationSchema.safeParse({ ph: "0", ec: "0" }).success); assert.equal(irrigationSchema.safeParse({ ph: "15" }).success, false); assert.equal(irrigationSchema.safeParse({ ec: "-1" }).success, false); });
test("잘못된 달력 날짜와 음수 비용은 허용하지 않는다", () => { assert.equal(journalSchema.safeParse({ ...base, date: "2026-02-30" }).success, false); assert.equal(journalSchema.safeParse({ ...base, cost: "-2" }).success, false); });
test("오늘 날짜는 로컬 날짜를 사용한다", () => { assert.equal(todayString(new Date(2026, 0, 2, 0, 5)), "2026-01-02"); });
