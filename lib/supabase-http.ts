import { z } from "zod";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const accountSchema = z.object({ id: z.string().uuid(), email: z.string().optional() });
export type Account = z.infer<typeof accountSchema>;
export const tokenSchema = z.object({ access_token: z.string().min(1), refresh_token: z.string().min(1), expires_in: z.number().positive(), user: accountSchema });
export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new ApiError(503, "Supabase 연결 정보가 설정되지 않았어요.");
  return { url, key };
}
export async function supabaseRequest(path: string, options: RequestInit = {}, token?: string): Promise<unknown> {
  const { url, key } = supabaseConfig();
  let response: Response;
  try {
    response = await fetch(`${url}${path}`, {
      ...options, cache: "no-store", signal: AbortSignal.timeout(20000),
      headers: { apikey: key, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    });
  } catch { throw new ApiError(503, "서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요."); }
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error_code?: string; code?: string };
    if (body.error_code === "email_not_confirmed") throw new ApiError(403, "이메일 인증이 필요해요. 받은 메일의 인증 링크를 눌러 주세요.");
    if (body.error_code === "invalid_credentials") throw new ApiError(401, "이메일 또는 비밀번호를 확인해 주세요.");
    if (body.code === "PGRST205" || body.code === "42P01") throw new ApiError(503, "일지 테이블을 찾지 못했어요. journals 테이블 생성 여부를 확인해 주세요.");
    if (body.code === "42501") throw new ApiError(403, "일지에 접근할 권한이 없어요. 로그인과 테이블 접근 권한을 확인해 주세요.");
    if (body.code === "23505") throw new ApiError(409, "같은 ID의 기록이 이미 있어요. 목록을 새로고침한 뒤 확인해 주세요.");
    if (body.error_code === "user_already_exists") throw new ApiError(400, "이미 가입한 이메일이에요. 로그인해 주세요.");
    if (response.status === 429) throw new ApiError(429, "요청이 많아요. 잠시 후 다시 시도해 주세요.");
    if (response.status === 401) throw new ApiError(401, "로그인이 만료됐어요. 다시 로그인해 주세요.");
    throw new ApiError(response.status >= 500 ? 503 : 400, "요청을 처리하지 못했어요. 입력 내용과 Supabase 설정을 확인해 주세요.");
  }
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { throw new ApiError(502, "서버 응답을 읽지 못했어요. 다시 시도해 주세요."); }
}
