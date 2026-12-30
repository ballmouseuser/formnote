"use client";
import { useEffect, useId, useRef, type RefObject } from "react";
import { X, Sprout } from "lucide-react";

let openModals = 0;
let originalBodyOverflow = "";
function lockBodyScroll() {
  if (openModals === 0) originalBodyOverflow = document.body.style.overflow;
  openModals++;
  document.body.style.overflow = "hidden";
  return () => {
    openModals--;
    if (openModals === 0) document.body.style.overflow = originalBodyOverflow;
  };
}

export function Modal({ title, subtitle, children, onClose, wide = false, variant = "default", role = "dialog", closeDisabled = false, initialFocusRef }: {
  title: string; subtitle?: string; children: React.ReactNode; onClose: () => void; wide?: boolean;
  variant?: "default" | "detail" | "confirm"; role?: "dialog" | "alertdialog";
  closeDisabled?: boolean; initialFocusRef?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId(); const titleId = `${id}-title`; const subtitleId = `${id}-subtitle`;
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    const unlock = lockBodyScroll();
    initialFocusRef?.current?.focus({ preventScroll: true });
    return () => {
      try {
        dialog.close();
        if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
      } finally { unlock(); }
    };
  }, [initialFocusRef]);
  return <dialog ref={ref} role={role} className={`modal ${wide ? "modal-wide" : ""} ${variant !== "default" ? `modal-${variant}` : ""}`} onCancel={e => { e.preventDefault(); if (!closeDisabled) onClose(); }} aria-labelledby={titleId} aria-describedby={subtitle ? subtitleId : undefined}><header className="modal-header"><div><p className="eyebrow">MY FARM JOURNAL</p><h2 id={titleId}>{title}</h2>{subtitle && <p id={subtitleId} className="muted small">{subtitle}</p>}</div><button type="button" className="icon-button" onClick={onClose} disabled={closeDisabled} aria-label="닫기"><X size={23} /></button></header>{children}</dialog>;
}
export function Brand() { return <div className="brand"><span className="brand-mark"><Sprout size={27} strokeWidth={2} /></span><span>팜노트<span className="brand-en">farmnote</span></span></div>; }
export function Badge({ children, tone = "green" }: { children: React.ReactNode; tone?: "green" | "pink" | "neutral" | "blue" }) { return <span className={`badge badge-${tone}`}>{children}</span>; }
export function StrawberryPlant() {
  return <svg className="plant-illustration" viewBox="0 0 480 270" fill="none" aria-hidden="true">
    <ellipse cx="264" cy="249" rx="169" ry="13" fill="#cad4b6" opacity=".35" />
    <path d="M102 213L133 260M394 210L371 260" stroke="#83917c" strokeWidth="9" strokeLinecap="round" />
    <path d="M79 174H415L396 218H101L79 174Z" fill="#a6b89a" /><path d="M78 173H416V187H78Z" fill="#c3cfb4" />
    <path d="M94 174C166 156 335 161 405 174" fill="#696c4a" />
    <g stroke="#6c8b59" strokeWidth="3.5" strokeLinecap="round"><path d="M172 174C184 130 172 99 140 65M180 140C207 123 223 95 224 71M176 154C149 130 129 115 110 113M277 174C277 120 292 96 325 67M282 142C260 110 249 94 250 61M286 132C319 117 344 115 366 120M362 177C351 150 357 132 380 112" /></g>
    <g fill="#6f8b58"><path d="M146 85C99 86 100 43 106 39C135 37 155 50 146 85Z" /><path d="M183 137C161 101 181 75 207 77C218 101 213 125 183 137Z" /><path d="M146 132C104 143 82 114 88 96C117 89 143 104 146 132Z" /><path d="M292 116C289 72 320 48 343 53C348 78 330 103 292 116Z" /><path d="M273 113C234 109 222 79 236 58C264 61 281 82 273 113Z" /><path d="M318 127C341 96 376 100 385 121C366 144 344 146 318 127Z" /><path d="M356 155C376 129 399 131 408 149C397 168 373 171 356 155Z" /></g>
    <g fill="#8da16c"><path d="M147 85C171 69 172 44 151 29C131 45 127 63 147 85Z" /><path d="M208 94C213 63 238 49 257 59C255 84 233 99 208 94Z" /><path d="M300 95C273 74 280 48 300 36C318 53 320 72 300 95Z" /></g>
    <path d="M206 136C220 142 227 154 216 176C207 195 198 199 190 183C172 154 180 136 194 136Z" fill="#d57667" /><path d="M184 139L197 127L208 139L219 136L212 147L198 140L187 148Z" fill="#6c8b59" />
    <path d="M317 154C333 148 347 157 342 174C338 191 328 209 320 202C307 193 295 163 308 156Z" fill="#c96355" /><path d="M306 158L314 145L324 153L337 148L333 163L320 157L311 166Z" fill="#6c8b59" />
    <g stroke="#f7ce9b" strokeWidth="2" strokeLinecap="round"><path d="M192 156L193 159M205 154L206 157M201 169L202 172M194 179L195 182M320 170L321 173M332 168L333 171M323 185L324 188" /></g>
    <g transform="translate(249 118)"><g fill="#fffdf0"><ellipse cy="-9" rx="6" ry="10" /><ellipse cx="9" rx="10" ry="6" /><ellipse cy="9" rx="6" ry="10" /><ellipse cx="-9" rx="10" ry="6" /></g><circle r="5" fill="#d9b85d" /></g>
    <g transform="translate(134 64)"><g fill="#fffdf0"><ellipse cy="-7" rx="5" ry="8" /><ellipse cx="7" rx="8" ry="5" /><ellipse cy="7" rx="5" ry="8" /><ellipse cx="-7" rx="8" ry="5" /></g><circle r="4" fill="#d9b85d" /></g>
    <path d="M400 54L403 46M416 68L424 66M386 39L382 34" stroke="#a8b78c" strokeWidth="2" strokeLinecap="round" />
    <circle cx="99" cy="153" r="3" fill="#b7be99" /><circle cx="350" cy="32" r="3" fill="#b7be99" />
  </svg>;
}
