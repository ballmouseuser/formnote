import { NextRequest } from "next/server";
import { z } from "zod";
import { cloudJournalSchema, fromRow, JOURNAL_COLUMNS, journalIdSchema, toRow } from "@/lib/journal-mapping";
import { errorResponse, json, requireSameOrigin, requireSession } from "@/lib/server-session";
import { ApiError, supabaseRequest } from "@/lib/supabase-http";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const { account, token } = await requireSession(); const entries = []; const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const query = new URLSearchParams({ select: JOURNAL_COLUMNS, user_id: `eq.${account.id}`, order: "entry_date.desc,id.desc", limit: String(pageSize), offset: String(offset) });
      const rows = z.array(z.unknown()).parse(await supabaseRequest(`/rest/v1/journals?${query}`, {}, token));
      entries.push(...rows.map(fromRow)); if (rows.length < pageSize) break;
    }
    return json({ entries });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: NextRequest) {
  try {
    requireSameOrigin(request); const { account, token } = await requireSession();
    const body = z.object({ entries: z.array(cloudJournalSchema).min(1).max(500), importing: z.boolean().default(false) }).parse(await request.json());
    const rows = body.entries.map(entry => toRow({ ...entry, photos: [] }, account.id));
    const query = new URLSearchParams({ select: JOURNAL_COLUMNS });
    if (body.importing) query.set("on_conflict", "id");
    const result = await supabaseRequest(`/rest/v1/journals?${query}`, { method: "POST", headers: { Prefer: body.importing ? "resolution=ignore-duplicates,return=representation" : "return=representation" }, body: JSON.stringify(rows) }, token);
    return json({ entries: z.array(z.unknown()).parse(result).map(fromRow) });
  } catch (error) { return errorResponse(error); }
}
export async function PATCH(request: NextRequest) {
  try {
    requireSameOrigin(request); const { account, token } = await requireSession(); const entry = cloudJournalSchema.parse(await request.json());
    const row = toRow({ ...entry, photos: [] }, account.id);
    const query = new URLSearchParams({ id: `eq.${row.id}`, user_id: `eq.${account.id}`, select: JOURNAL_COLUMNS });
    const result = z.array(z.unknown()).parse(await supabaseRequest(`/rest/v1/journals?${query}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(row) }, token));
    if (!result.length) throw new ApiError(404, "기록이 없거나 이미 삭제됐어요. 목록을 새로고침해 주세요.");
    return json({ entry: fromRow(result[0]) });
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: NextRequest) {
  try {
    requireSameOrigin(request); const { account, token } = await requireSession(); const { id } = z.object({ id: journalIdSchema }).parse(await request.json());
    const query = new URLSearchParams({ id: `eq.${id}`, user_id: `eq.${account.id}`, select: "id" });
    const result = z.array(z.unknown()).parse(await supabaseRequest(`/rest/v1/journals?${query}`, { method: "DELETE", headers: { Prefer: "return=representation" } }, token));
    if (!result.length) throw new ApiError(404, "기록이 없거나 이미 삭제됐어요. 목록을 새로고침해 주세요.");
    return json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
