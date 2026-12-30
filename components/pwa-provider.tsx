"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { Modal } from "./ui";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
interface PwaState {
  installed: boolean;
  secure: boolean;
  canInstall: boolean;
  busy: boolean;
  message: string;
  workerError: string;
  install(): Promise<void>;
}
const PwaContext = createContext<PwaState | null>(null);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [installed, setInstalled] = useState(false);
  const [secure, setSecure] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [workerError, setWorkerError] = useState("");
  const promptRef = useRef<InstallPrompt | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    let active = true;
    setSecure(window.isSecureContext);
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const updateInstalled = () => setInstalled(displayMode.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    updateInstalled();
    const beforeInstall = (event: Event) => {
      event.preventDefault(); promptRef.current = event as InstallPrompt;
      setCanInstall(true); setMessage("");
    };
    const installedHandler = () => {
      promptRef.current = null; setCanInstall(false); setInstalled(true); setMessage("");
    };
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", installedHandler);
    displayMode.addEventListener("change", updateInstalled);

    if (process.env.NODE_ENV === "production" && window.isSecureContext && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
        if (active) setWorkerError("오프라인 안내를 준비하지 못했어요. 연결 상태를 확인한 뒤 페이지를 새로고침해 주세요.");
      });
    }
    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", beforeInstall);
      window.removeEventListener("appinstalled", installedHandler);
      displayMode.removeEventListener("change", updateInstalled);
    };
  }, []);

  async function install() {
    if (busyRef.current) return;
    const event = promptRef.current;
    if (!event) { setMessage("Chrome 메뉴에서 ‘홈 화면에 추가’ 또는 ‘설치’를 선택해 주세요."); return; }
    busyRef.current = true; setBusy(true); setMessage("");
    try {
      await event.prompt(); const choice = await event.userChoice;
      setMessage(choice.outcome === "accepted" ? "설치를 요청했어요. 홈 화면에서 팜노트 아이콘을 확인해 주세요." : "설치를 취소했어요. 나중에 Chrome 메뉴에서 다시 설치할 수 있어요.");
    } catch { setMessage("설치 창을 열지 못했어요. Chrome 메뉴에서 ‘홈 화면에 추가’를 선택해 주세요."); }
    finally { promptRef.current = null; setCanInstall(false); busyRef.current = false; setBusy(false); }
  }

  return <PwaContext.Provider value={{ installed, secure, canInstall, busy, message, workerError, install }}>{children}</PwaContext.Provider>;
}

export function InstallAppButton() {
  const pwa = useContext(PwaContext);
  const [open, setOpen] = useState(false);
  if (!pwa || pwa.installed) return null;
  return <>
    <button type="button" className="pwa-install-entry" onClick={() => setOpen(true)}><Smartphone size={23} aria-hidden="true" /><span>휴대폰에 설치</span></button>
    {open && <Modal title="팜노트 앱 설치" subtitle="홈 화면에서 팜노트를 바로 열어 보세요." onClose={() => setOpen(false)}>
      <div className="install-copy">
        <img src="/icons/farmnote-192.png" alt="" width={76} height={76} className="install-icon" />
        <h3>안드로이드 Chrome에서 설치해요</h3>
        <ol><li>Chrome에서 팜노트 주소를 열어 주세요.</li><li>오른쪽 위 <strong>⋮ 메뉴</strong>에서 <strong>홈 화면에 추가</strong> 또는 <strong>설치</strong>를 선택하세요.</li><li>설치 후 홈 화면의 <strong>팜노트</strong> 아이콘을 누르면 돼요.</li></ol>
        {!pwa.secure && <p className="alert error">휴대폰 설치에는 HTTPS 주소가 필요해요. 배포된 보안 주소로 접속해 주세요.</p>}
        <p className="install-note">계정 로그인과 일지 조회·저장에는 인터넷 연결이 필요해요.</p>
        {pwa.workerError && <p className="install-note">{pwa.workerError}</p>}
        {pwa.message && <p className="install-status" role="status">{pwa.message}</p>}
      </div>
      <footer className="modal-footer"><button className="btn secondary" onClick={() => setOpen(false)}>닫기</button>{pwa.canInstall && <button className="btn primary" disabled={pwa.busy} onClick={() => void pwa.install()}><Download size={20} />{pwa.busy ? "설치 확인 중…" : "팜노트 설치"}</button>}</footer>
    </Modal>}
  </>;
}
