"use client";
import { useRef, useState } from "react";
import { CalendarDays, MapPin, Pencil, Trash2, UserRound } from "lucide-react";
import type { Journal } from "@/lib/types";
import { formatDate } from "@/lib/journal";
import { cropTemplates } from "@/templates/strawberry";
import { Badge, Modal } from "./ui";

function DataList({ data }: { data: [string, string | undefined][] }) {
  const rows = data.filter(([, value]) => value !== "" && value !== undefined);
  return rows.length ? <dl className="data-list">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p className="muted small">추가로 기록한 항목이 없어요.</p>;
}
const yesNo = (value: string | undefined) => value === "yes" ? "예" : value === "no" ? "아니요" : "";
export function JournalDetail({ entry: e, onClose, onEdit, onDelete, busy = false }: { entry: Journal; onClose: () => void; onEdit: () => void; onDelete: () => Promise<void>; busy?: boolean }) {
  const [confirmDelete, setConfirmDelete] = useState(false); const i = e.cropData.irrigation; const o = e.cropData.observation; const h = e.cropData.harvest;
  const [deleting, setDeleting] = useState(false); const [deleteError, setDeleteError] = useState("");
  const deleteInFlight = useRef(false); const cancelRef = useRef<HTMLButtonElement>(null);
  const locked = busy || deleting;
  const template = cropTemplates[e.cropId];
  function openConfirmation() { setDeleteError(""); setConfirmDelete(true); }
  function cancelConfirmation() { if (!locked) setConfirmDelete(false); }
  async function deleteEntry() {
    if (deleteInFlight.current || busy) return;
    deleteInFlight.current = true; setDeleting(true); setDeleteError("");
    try { await onDelete(); }
    catch (error) { setDeleteError(error instanceof Error ? error.message : "삭제하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요."); }
    finally { deleteInFlight.current = false; setDeleting(false); }
  }
  return <><Modal variant="detail" closeDisabled={locked} title="농장일지 상세" subtitle={formatDate(e.date, { year: "numeric", month: "long", day: "numeric", weekday: "long" })} onClose={onClose} wide>
    <div className="detail-body" role="region" aria-label="농장일지 상세 내용" tabIndex={0}><div className="detail-badges"><Badge>{e.stage}</Badge><Badge tone={e.task === "수확" ? "pink" : "blue"}>{e.task}</Badge><span className="muted small">{template?.name || e.cropId} · {template?.methods.find(m => m.id === e.methodId)?.name || e.methodId}</span></div>
      <h3 className="detail-title">{e.house}{e.zone && ` · ${e.zone}`}</h3><div className="entry-meta"><span><CalendarDays size={15} />{e.date}</span><span><MapPin size={15} />{e.house}</span><span><UserRound size={15} />{e.worker}</span></div>
      <section className="detail-section"><h3>작업 내용</h3><p className="preserve-text">{e.content}</p></section>
      {e.task === "관수·양액" && i && <section className="detail-section"><h3>관수·양액 기록</h3><DataList data={[["관수 여부", yesNo(i.watered)], ["관수 시작 시각", i.time], ["관수 횟수", i.count ? `${i.count}회` : ""], ["양액 공급 여부", yesNo(i.nutrient)], ["EC", i.ec !== "" ? `${i.ec} mS/cm` : ""], ["pH", i.ph], ["배액 상태", i.drainage], ["배지 상태", i.substrate], ["관찰 및 조치 메모", i.notes]]} /></section>}
      {o && <section className="detail-section"><h3>생육·병해충 관찰</h3><DataList data={[["잎 상태", o.leaves], ["꽃 상태", o.flowers], ["열매 상태", o.fruit], ["병해충 의심 여부", yesNo(o.suspected)], ["관찰 내용", o.description], ["조치 내용", o.action]]} /></section>}
      {e.task === "수확" && h && <section className="detail-section"><h3>수확 기록</h3><DataList data={[["수확 날짜", h.date || e.date], ["수확량", h.quantity !== "" ? `${h.quantity} ${h.unit}` : ""], ["상품 수량", h.marketable !== "" ? `${h.marketable} ${h.unit}` : ""], ["비상품 수량", h.unmarketable !== "" ? `${h.unmarketable} ${h.unit}` : ""], ["선별·출하 메모", h.notes]]} /></section>}
      {e.photos.length > 0 && <section className="detail-section"><h3>현장 사진 <span className="muted">{e.photos.length}</span></h3><div className="detail-photos">{e.photos.map(p => <figure key={p.id}><img src={p.data} alt={p.name} /><figcaption>{p.name}</figcaption></figure>)}</div></section>}
      {(e.duration || e.cost || e.memo) && <section className="detail-section"><h3>추가 기록</h3><DataList data={[["작업 시간", e.duration ? `${e.duration}분` : ""], ["작업 비용", e.cost ? `${Number(e.cost).toLocaleString()}원` : ""], ["메모", e.memo]]} /></section>}
    </div><footer className="modal-footer"><button disabled={locked} className="btn text-danger" onClick={openConfirmation}><Trash2 size={18} />삭제</button><button disabled={locked} className="btn primary push" onClick={onEdit}><Pencil size={18} />일지 수정</button></footer>
  </Modal>
    {confirmDelete && <Modal variant="confirm" role="alertdialog" title="일지를 삭제할까요?" subtitle="삭제한 기록은 복구할 수 없어요." onClose={cancelConfirmation} closeDisabled={locked} initialFocusRef={cancelRef}>
      <div className="delete-confirmation-body"><p><strong>{e.house}{e.zone && ` · ${e.zone}`}</strong></p><p>{formatDate(e.date)} 일지를 삭제합니다.</p>{deleteError && <div className="alert error" role="alert">{deleteError}</div>}</div>
      <footer className="modal-footer"><button ref={cancelRef} disabled={locked} className="btn secondary" onClick={cancelConfirmation}>취소</button><button disabled={locked} className="btn danger" onClick={() => void deleteEntry()}>{locked ? "삭제 중…" : "삭제하기"}</button></footer>
    </Modal>}
  </>;
}
