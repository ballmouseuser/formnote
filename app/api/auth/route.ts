import { NextRequest } from "next/server";
import { z } from "zod";
import { clearSession, errorResponse, json, requireSameOrigin, requireSession, setSession } from "@/lib/server-session";
import { supabaseRequest, tokenSchema } from "@/lib/supabase-http";

export const dynamic = "force-dynamic";
const credentials = z.object({ mode: z.enum(["login", "signup"]), email: z.string().trim().email().max(254), password: z.string().min(8).max(128) });
export async function GET() {
  try { const session = await requireSession(); return json({ account: session.account }); }
  catch (error) { return errorResponse(error); }
}
export async function POST(request: NextRequest) {
  try {
    requireSameOrigin(request); const body = credentials.parse(await request.json());
    const data = await supabaseRequest(body.mode === "login" ? "/auth/v1/token?grant_type=password" : "/auth/v1/signup", { method: "POST", body: JSON.stringify({ email: body.email, password: body.password }) });
    const tokens = tokenSchema.safeParse(data);
    if (tokens.success) { const session = await setSession(tokens.data); return json({ account: session.account }); }
    if (body.mode === "signup") return json({ account: null, message: "가입 확인 메일을 보냈어요. 이메일 인증 후 이 화면에서 로그인해 주세요." });
    return json({ error: "로그인 응답을 확인하지 못했어요." }, 502);
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: NextRequest) {
  try {
    requireSameOrigin(request);
    try { const { token } = await requireSession(); await supabaseRequest("/auth/v1/logout?scope=local", { method: "POST" }, token); }
    finally { await clearSession(); }
    return json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
