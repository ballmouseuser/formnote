export class ClientError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try { response = await fetch(path, { method, cache: "no-store", credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(65000) }); }
  catch { throw new ClientError(503, "서버에 연결하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요."); }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && path !== "/api/auth") window.dispatchEvent(new Event("farmnote:unauthorized"));
    throw new ClientError(response.status, result?.error || "요청을 처리하지 못했어요. 다시 시도해 주세요.");
  }
  return result as T;
}
