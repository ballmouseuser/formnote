"use client";
import { useRef, useState } from "react";
import { Camera, Check, ChevronDown, Droplets, Flower2, LoaderCircle, Plus, Save, ShoppingBasket, X } from "lucide-react";
import { activeTemplate, cropTemplates } from "@/templates/strawberry";
import { harvestSchema, irrigationSchema, journalSchema, observationSchema, type Journal } from "@/lib/types";
import { compressPhoto } from "@/lib/photos";
import { Badge, Modal } from "./ui";

function Field({ label, required, children, hint }: { label: string; required?: boolean; children: React.ReactNode; hint?: string }) { return <label className="field"><span>{label}{required ? <b className="required"> 필수</b> : <small>선택</small>}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>; }
function SectionTitle({ number, title, text }: { number: string; title: string; text?: string }) { return <div className="form-section-title"><span>{number}</span><div><h3>{title}</h3>{text && <p>{text}</p>}</div></div>; }

export function JournalForm({ initial, editing, onClose, onSave, cloud = false }: { initial: Journal; editing: boolean; onClose: () => void; onSave: (entry: Journal) => Promise<string | null>; cloud?: boolean }) {
  const [draft, setDraft] = useState<Journal>(initial); const [error, setError] = useState(""); const [photoBusy, setPhotoBusy] = useState(false); const [dirty, setDirty] = useState(false); const [discard, setDiscard] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null); const savingRef = useRef(false); const [saving, setSaving] = useState(false);
  const template = cropTemplates[draft.cropId] || activeTemplate;
  function update<K extends keyof Journal>(key: K, value: Journal[K]) { setDraft(d => ({ ...d, [key]: value })); setDirty(true); }
  const irrigation = draft.cropData.irrigation || irrigationSchema.parse({});
  const observation = draft.cropData.observation || observationSchema.parse({});
  const harvest = draft.cropData.harvest || harvestSchema.parse({});
  function extra(group: "irrigation" | "observation" | "harvest", key: string, value: string) {
    const base = group === "irrigation" ? irrigation : group === "observation" ? observation : harvest;
    setDraft(d => ({ ...d, cropData: { ...d.cropData, [group]: { ...base, [key]: value } } })); setDirty(true);
  }
  function showError(message: string) { setError(message); requestAnimationFrame(() => errorRef.current?.focus()); }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (savingRef.current) return;
    const cropData: Journal["cropData"] = {};
    if (draft.task === "관수·양액") cropData.irrigation = irrigation;
    if (draft.cropData.observation) cropData.observation = observation;
    if (draft.task === "수확") cropData.harvest = { ...harvest, date: harvest.date || draft.date };
    const parsed = journalSchema.safeParse({ ...draft, cropData, updatedAt: new Date().toISOString() });
    if (!parsed.success) { showError(parsed.error.issues.map(i => i.message).join(" ")); return; }
    savingRef.current = true; setSaving(true); setError("");
    try { const failure = await onSave(parsed.data); if (failure) showError(failure); }
    catch { showError("저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요."); }
    finally { savingRef.current = false; setSaving(false); }
  }
  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    if (draft.photos.length + files.length > 3) { showError("사진은 일지마다 최대 3장까지 첨부할 수 있어요."); return; }
    setPhotoBusy(true); setError("");
    try { const photos = await Promise.all(Array.from(files).map(compressPhoto)); setDraft(d => ({ ...d, photos: [...d.photos, ...photos] })); setDirty(true); }
    catch (error) { showError(error instanceof Error ? error.message : "사진을 첨부하지 못했어요."); }
    finally { setPhotoBusy(false); }
  }
  return <Modal title={editing ? "농장일지 수정" : "오늘의 농장일지"} subtitle="작은 변화도 기록하면, 우리 농장만의 경험이 됩니다." onClose={() => { if (!savingRef.current) { if (dirty) setDiscard(true); else onClose(); } }} wide>
    <form onSubmit={submit} className="journal-form">
      <fieldset className="form-body" disabled={saving}>
        <div className="form-context"><span>🍓 {template.name}</span><Badge tone="neutral">{template.methods.find(m => m.id === draft.methodId)?.name || draft.methodId}</Badge><span className="push muted small">‘필수’ 표시 항목은 꼭 적어 주세요.</span></div>
        <div ref={errorRef} tabIndex={-1}>{error && <div className="alert error" role="alert">{error}</div>}</div>
        <section><SectionTitle number="01" title="언제, 어디서 작업했나요?" /><div className="form-grid">
          <Field label="날짜" required><input type="date" required value={draft.date} onChange={e => update("date", e.target.value)} /></Field>
          <Field label="작업자" required><input required maxLength={60} placeholder="작업자 이름" value={draft.worker} onChange={e => update("worker", e.target.value)} /></Field>
          <Field label="하우스" required><input required list="house-suggestions" maxLength={60} placeholder="예: 1번 하우스" value={draft.house} onChange={e => update("house", e.target.value)} /><datalist id="house-suggestions"><option value="1번 하우스" /><option value="2번 하우스" /><option value="3번 하우스" /></datalist></Field>
          <Field label="구역 또는 베드"><input maxLength={60} placeholder="예: A구역 / 3번 베드" value={draft.zone} onChange={e => update("zone", e.target.value)} /></Field>
        </div></section>
        <section><SectionTitle number="02" title="어떤 작업을 했나요?" /><Field label="생육 단계" required><select required value={draft.stage} onChange={e => update("stage", e.target.value)}><option value="">생육 단계 선택</option>{!template.stages.includes(draft.stage) && draft.stage && <option>{draft.stage}</option>}{template.stages.map(s => <option key={s}>{s}</option>)}</select></Field>
          <div className="field"><span id="task-label">작업 종류 <b className="required">필수</b></span><div className="task-options" role="group" aria-labelledby="task-label">{template.tasks.map(t => <button type="button" key={t} aria-pressed={draft.task === t} className={draft.task === t ? "task-option selected" : "task-option"} onClick={() => update("task", t)}>{draft.task === t && <Check size={15} />}{t}</button>)}</div></div>
          <Field label="작업 내용" required><textarea required rows={3} maxLength={4000} placeholder="오늘 한 작업과 눈에 띄는 변화를 적어 주세요." value={draft.content} onChange={e => update("content", e.target.value)} /></Field>
        </section>
        {draft.task === "관수·양액" && <details open className="extra-section"><summary><Droplets size={20} /><span className="extra-title">관수·양액 기록</span><Badge tone="neutral">선택</Badge><ChevronDown size={18} /></summary><p className="field-hint">측정하지 않은 EC와 pH는 비워 두셔도 괜찮아요.</p><div className="form-grid">
          <Field label="관수 여부"><select value={irrigation.watered} onChange={e => extra("irrigation", "watered", e.target.value)}><option value="">기록 안 함</option><option value="yes">관수함</option><option value="no">관수 안 함</option></select></Field>
          <Field label="양액 공급 여부"><select value={irrigation.nutrient} onChange={e => extra("irrigation", "nutrient", e.target.value)}><option value="">기록 안 함</option><option value="yes">공급함</option><option value="no">공급 안 함</option></select></Field>
          <Field label="관수 시작 시각"><input type="time" value={irrigation.time} onChange={e => extra("irrigation", "time", e.target.value)} /></Field>
          <Field label="관수 횟수 (회)"><input type="number" min="0" step="1" placeholder="예: 3" value={irrigation.count} onChange={e => extra("irrigation", "count", e.target.value)} /></Field>
          <Field label="EC (mS/cm)"><input type="number" min="0" step="any" placeholder="측정한 값 입력" value={irrigation.ec} onChange={e => extra("irrigation", "ec", e.target.value)} /></Field>
          <Field label="pH (0~14)"><input type="number" min="0" max="14" step="any" placeholder="측정한 값 입력" value={irrigation.ph} onChange={e => extra("irrigation", "ph", e.target.value)} /></Field>
          <Field label="배액 상태"><input value={irrigation.drainage} onChange={e => extra("irrigation", "drainage", e.target.value)} placeholder="관찰한 배액 상태" /></Field>
          <Field label="배지 상태"><input value={irrigation.substrate} onChange={e => extra("irrigation", "substrate", e.target.value)} placeholder="관찰한 배지 상태" /></Field>
        </div><Field label="관찰 및 조치 메모"><textarea rows={2} value={irrigation.notes} onChange={e => extra("irrigation", "notes", e.target.value)} /></Field></details>}
        {(template.observationTasks.includes(draft.task) || ["생육", "개화·수정"].includes(draft.stage)) && <details className="extra-section" open={template.observationTasks.includes(draft.task) ? true : undefined}><summary><Flower2 size={20} /><span className="extra-title">생육·병해충 관찰</span><Badge tone="neutral">선택</Badge><ChevronDown size={18} /></summary><p className="field-hint">직접 관찰한 내용을 기록해 주세요. 병해충 진단 기능은 제공하지 않아요.</p><div className="form-grid">
          {([["leaves", "잎 상태"], ["flowers", "꽃 상태"], ["fruit", "열매 상태"]] as const).map(([key, label]) => <Field key={key} label={label}><input value={observation[key]} onChange={e => extra("observation", key, e.target.value)} /></Field>)}
          <Field label="병해충 의심 여부"><select value={observation.suspected} onChange={e => extra("observation", "suspected", e.target.value)}><option value="">기록 안 함</option><option value="yes">의심되는 증상이 있어요</option><option value="no">관찰되지 않았어요</option></select></Field>
        </div><Field label="관찰 내용"><textarea rows={2} value={observation.description} onChange={e => extra("observation", "description", e.target.value)} /></Field><Field label="조치 내용"><textarea rows={2} value={observation.action} onChange={e => extra("observation", "action", e.target.value)} /></Field></details>}
        {draft.task === "수확" && <details open className="extra-section"><summary><ShoppingBasket size={20} /><span className="extra-title">수확 기록</span><Badge tone="neutral">선택</Badge><ChevronDown size={18} /></summary><div className="form-grid">
          <Field label="수확 날짜"><input type="date" value={harvest.date || draft.date} onChange={e => extra("harvest", "date", e.target.value)} /></Field>
          <Field label="수확량 단위"><select value={harvest.unit} onChange={e => extra("harvest", "unit", e.target.value)}><option>kg</option><option>상자</option><option>g</option></select></Field>
          <Field label={`수확량 (${harvest.unit})`}><input type="number" min="0" step="any" placeholder="수확량 입력" value={harvest.quantity} onChange={e => extra("harvest", "quantity", e.target.value)} /></Field><div />
          <Field label={`상품 수량 (${harvest.unit})`}><input type="number" min="0" step="any" value={harvest.marketable} onChange={e => extra("harvest", "marketable", e.target.value)} /></Field>
          <Field label={`비상품 수량 (${harvest.unit})`}><input type="number" min="0" step="any" value={harvest.unmarketable} onChange={e => extra("harvest", "unmarketable", e.target.value)} /></Field>
        </div><Field label="선별·출하 메모"><textarea rows={2} value={harvest.notes} onChange={e => extra("harvest", "notes", e.target.value)} /></Field></details>}
        <section><SectionTitle number="03" title={cloud ? "시간·비용·메모 남기기" : "사진과 메모 남기기"} text="필요한 내용만 더해 주세요. 모두 선택 사항이에요." />{!cloud && <><div className="photo-grid">{draft.photos.map(p => <div className="photo-preview" key={p.id}><img src={p.data} alt={p.name} /><button type="button" className="photo-remove" aria-label={`${p.name} 사진 삭제`} onClick={() => update("photos", draft.photos.filter(x => x.id !== p.id))}><X size={16} /></button></div>)}{draft.photos.length < 3 && <label className={`photo-add ${photoBusy ? "disabled" : ""}`}>{photoBusy ? <LoaderCircle className="spin" /> : <Camera size={26} />}<span>{photoBusy ? "사진 처리 중" : "사진 추가"}</span><small>{draft.photos.length}/3장</small><input type="file" aria-label="현장 사진 첨부" accept="image/jpeg,image/png,image/webp" multiple disabled={photoBusy} onChange={e => { void addPhotos(e.target.files); e.target.value = ""; }} /></label>}</div><p className="field-hint">JPG, PNG, WebP · 장당 15MB 이하 · 저장 시 자동 압축</p></>}
          <details className="optional-details"><summary>작업 시간·비용·추가 메모<Plus size={18} /></summary><div className="form-grid"><Field label="작업 시간 (분)"><input type="number" min="0" step="1" value={draft.duration} onChange={e => update("duration", e.target.value)} /></Field><Field label="작업 비용 (원)"><input type="number" min="0" step="1" value={draft.cost} onChange={e => update("cost", e.target.value)} /></Field></div><Field label="추가 메모"><textarea rows={3} maxLength={4000} value={draft.memo} onChange={e => update("memo", e.target.value)} /></Field></details>
        </section>
      </fieldset>
      <footer className="modal-footer"><span className="muted small desktop-only">{cloud ? "내 계정에 기록을 저장해요" : "이 브라우저에 기록을 보관해요"}</span><button type="button" disabled={saving} className="btn secondary" onClick={() => dirty ? setDiscard(true) : onClose()}>취소</button><button className="btn primary" type="submit" disabled={photoBusy || saving}>{saving ? <LoaderCircle className="spin" size={18} /> : <Save size={18} />}{saving ? "저장 중…" : editing ? "수정 내용 저장" : "일지 저장하기"}</button></footer>
    </form>
    {discard && <div className="discard-panel" role="alert"><p>작성 중인 내용을 저장하지 않고 닫을까요?</p><div><button className="btn secondary" onClick={() => setDiscard(false)}>계속 작성</button><button className="btn danger" onClick={onClose}>닫기</button></div></div>}
  </Modal>;
}
