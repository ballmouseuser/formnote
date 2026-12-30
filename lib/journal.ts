import { journalSchema, type Journal } from "./types";
export const STORAGE_KEY = "farmnote.journals.v1";
export function todayString(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
export function newJournal(): Journal {
  return { id: crypto.randomUUID(), date: todayString(), cropId: "strawberry", methodId: "elevated", house: "", zone: "", stage: "", task: "", content: "", worker: "", duration: "", cost: "", memo: "", photos: [], cropData: {}, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}
export function decodeStorage(raw: string | null): { entries: Journal[]; warning: string | null } {
  if (!raw) return { entries: [], warning: null };
  try {
    const data: unknown = JSON.parse(raw);
    const object = data as { version?: number; entries?: unknown[] };
    if (!Array.isArray(data) && object?.version !== 1) throw new Error("unsupported");
    const rows = Array.isArray(data) ? data : object.entries;
    if (!Array.isArray(rows)) throw new Error("invalid");
    const entries: Journal[] = []; const seen = new Set<string>(); let skipped = 0;
    for (const row of rows) { const parsed = journalSchema.safeParse(row); if (parsed.success && !seen.has(parsed.data.id)) { entries.push(parsed.data); seen.add(parsed.data.id); } else skipped++; }
    return { entries, warning: skipped ? `읽을 수 없는 기록 ${skipped}개가 있습니다. 원본을 내보낸 뒤 저장 공간을 확인해 주세요.` : null };
  } catch { return { entries: [], warning: "저장된 기록을 읽을 수 없습니다. 원본을 내보내 백업한 후 복구해 주세요." }; }
}
export function persist(entries: Journal[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries })); }
export interface Filters { search: string; date: string; house: string; stage: string; task: string }
export const emptyFilters: Filters = { search: "", date: "", house: "", stage: "", task: "" };
export function filterEntries(entries: Journal[], filters: Filters) {
  const query = filters.search.trim().toLocaleLowerCase("ko");
  return entries.filter(e => (!query || [e.content, e.house, e.zone, e.worker, e.memo, e.task].join(" ").toLocaleLowerCase("ko").includes(query)) && (!filters.date || e.date === filters.date) && (!filters.house || e.house === filters.house) && (!filters.stage || e.stage === filters.stage) && (!filters.task || e.task === filters.task)).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
}
export function harvestTotals(entries: Journal[]) {
  const totals: Record<string, number> = {};
  for (const e of entries) { const h = e.cropData.harvest; if (e.task === "수확" && h && h.quantity !== "") totals[h.unit] = (totals[h.unit] || 0) + Number(h.quantity); }
  return Object.entries(totals).map(([unit, quantity]) => `${quantity.toLocaleString("ko-KR", { maximumFractionDigits: 3 })} ${unit}`).join(" · ");
}
export function formatDate(date: string, options?: Intl.DateTimeFormatOptions) { return new Date(date + "T12:00:00").toLocaleDateString("ko-KR", options || { month: "long", day: "numeric", weekday: "short" }); }
