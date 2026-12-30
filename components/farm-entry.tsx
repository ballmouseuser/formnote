"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, LoaderCircle, LockKeyhole, Sprout } from "lucide-react";
import { api, ClientError } from "@/lib/api-client";
import type { Account } from "@/lib/supabase-http";
import { Brand, StrawberryPlant } from "./ui";
import { FarmApp } from "./farm-app";
import { InstallAppButton } from "./pwa-provider";

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export function FarmEntry() {
  return configured ? <AccountGate /> : <FarmApp />;
}
function AccountGate() {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const revision = useRef(0);
  const load = useCallback(async () => {
    const request = ++revision.current;
    try { const result = await api<{ account: Account }>("/api/auth"); if (request !== revision.current) return; setAccount(current => current?.id === result.account.id && current.email === result.account.email ? current : result.account); setError(""); }
    catch (error) { if (request !== revision.current) return; if (error instanceof ClientError && error.status === 401) { setAccount(null); setError(""); } else setError(error instanceof Error ? error.message : "로그인 상태를 확인하지 못했어요."); }
    finally { if (request === revision.current) setLoading(false); }
  }, []);
  useEffect(() => {
    void load(); const focus = () => { void load(); };
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("farmnote-auth");
    if (channel) channel.onmessage = focus;
    window.addEventListener("focus", focus); window.addEventListener("farmnote:unauthorized", focus);
    // Email confirmation is followed by password sign-in; URL tokens are never kept.
    if (window.location.hash.includes("access_token=")) history.replaceState(null, "", window.location.pathname + window.location.search);
    return () => { ++revision.current; channel?.close(); window.removeEventListener("focus", focus); window.removeEventListener("farmnote:unauthorized", focus); };
  }, [load]);
  function announce() { if (typeof BroadcastChannel !== "undefined") { const channel = new BroadcastChannel("farmnote-auth"); channel.postMessage("changed"); channel.close(); } }
  async function logout() {
    try { await api("/api/auth", "DELETE"); ++revision.current; setAccount(null); announce(); }
    catch (error) { await load(); throw error; }
  }
  if (loading) return <main className="loading-screen"><Sprout className="spin" size={30} /><p>로그인 상태를 확인하고 있어요.</p></main>;
  if (!account) return <AuthForm error={error} retry={load} onLogin={user => { ++revision.current; setAccount(user); setError(""); announce(); }} />;
  return <FarmApp key={account.id} account={account} onLogout={logout} />;
}
function AuthForm({ onLogin, error: connectionError, retry }: { onLogin: (account: Account) => void; error: string; retry: () => Promise<void> }) {
  const [mode, setMode] = useState<"login" | "signup">("login"); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (busy) return; setBusy(true); setError(""); setNotice("");
    try {
      const data = await api<{ account: Account | null; message?: string }>("/api/auth", "POST", { mode, email: email.trim(), password });
      setPassword("");
      if (data.account) onLogin(data.account); else { setNotice(data.message || "이메일 인증 후 로그인해 주세요."); setMode("login"); }
    } catch (error) { setError(error instanceof Error ? error.message : "로그인하지 못했어요."); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><div className="auth-shell"><section className="auth-story"><Brand /><span className="auth-tag">나의 작은 농장, 매일의 기록</span><h1>오늘의 정성이<br />내일의 수확으로.</h1><p>어느 기기에서든 같은 농장일지를 만나세요.<br />딸기의 변화와 소중한 경험을 차곡차곡.</p><StrawberryPlant /></section><section className="auth-panel"><span className="auth-lock"><LockKeyhole size={24} /></span><h2>{mode === "login" ? "팜노트 로그인" : "나의 농장 계정 만들기"}</h2><p>이메일 계정으로 농장의 기록을 보관해요.</p><div className="auth-tabs"><button aria-pressed={mode === "login"} disabled={busy} onClick={() => { setMode("login"); setError(""); setNotice(""); }}>로그인</button><button aria-pressed={mode === "signup"} disabled={busy} onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>회원가입</button></div>
    {connectionError && <div className="alert error" role="alert">{connectionError}<button className="text-button" onClick={() => void retry()}>다시 연결</button></div>}
    {error && <div className="alert error" role="alert">{error}</div>}{notice && <div className="alert success" role="status">{notice}</div>}
    <form onSubmit={submit}><fieldset disabled={busy} className="auth-fields"><label className="field"><span>이메일</span><input type="email" required autoComplete="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="farm@example.com" /></label><label className="field"><span>비밀번호</span><input type="password" required minLength={8} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="8자 이상 입력해 주세요" /></label><button className="btn primary auth-submit" type="submit">{busy ? <LoaderCircle className="spin" size={19} /> : <ArrowRight size={19} />}{busy ? "확인 중…" : mode === "login" ? "로그인하기" : "회원가입하기"}</button></fieldset></form><p className="auth-footnote">기존 브라우저 기록은 로그인 후 가져올 수 있어요.<br />사진은 서버에 저장하지 않아요.</p><InstallAppButton /></section></div></main>;
}
