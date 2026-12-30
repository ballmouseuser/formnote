import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { accountSchema, ApiError, supabaseRequest, tokenSchema } from "./supabase-http";

const ACCESS = "farmnote-access";
const REFRESH = "farmnote-refresh";
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
export async function setSession(input: unknown) {
  const tokens = tokenSchema.parse(input); const jar = await cookies();
  jar.set(ACCESS, tokens.access_token, { ...cookieOptions, maxAge: tokens.expires_in });
  jar.set(REFRESH, tokens.refresh_token, { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
  return { account: tokens.user, token: tokens.access_token };
}
export async function clearSession() { const jar = await cookies(); jar.set(ACCESS, "", { ...cookieOptions, maxAge: 0 }); jar.set(REFRESH, "", { ...cookieOptions, maxAge: 0 }); }
export async function requireSession() {
  const jar = await cookies(); const access = jar.get(ACCESS)?.value; const refresh = jar.get(REFRESH)?.value;
  if (access) {
    try { const user = accountSchema.parse(await supabaseRequest("/auth/v1/user", {}, access)); return { account: user, token: access }; }
    catch (error) { if (!(error instanceof ApiError) || error.status !== 401) throw error; }
  }
  if (refresh) {
    try { return await setSession(await supabaseRequest("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: refresh }) })); }
    catch (error) { if (!(error instanceof ApiError) || ![400, 401, 403].includes(error.status)) throw error; }
  }
  // Do not let an older unauthenticated request clear a newer login's cookies.
  // Explicit logout clears cookies; successful sign-in replaces expired ones.
  throw new ApiError(401, "로그인 후 이용해 주세요.");
}
export function requireSameOrigin(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) throw new ApiError(403, "현재 사이트에서 다시 요청해 주세요.");
}
export function json(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export function errorResponse(error: unknown) {
  if (error instanceof ApiError) return json({ error: error.message }, error.status);
  if (error instanceof ZodError || error instanceof SyntaxError) return json({ error: "입력 형식이 올바르지 않아요. 내용을 확인해 주세요." }, 400);
  return json({ error: "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요." }, 500);
}
