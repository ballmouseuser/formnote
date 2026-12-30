"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { decodeStorage, persist, STORAGE_KEY } from "@/lib/journal";
import type { Journal } from "@/lib/types";

export function useJournalStore(cloud: boolean) {
  const [entries, setEntries] = useState<Journal[]>([]); const [ready, setReady] = useState(false); const [warning, setWarning] = useState<string | null>(null); const [pending, setPending] = useState(false);
  const active = useRef(true); const version = useRef(0); const writing = useRef(false);
  const reload = useCallback(async () => {
    const request = ++version.current;
    try {
      const result = cloud ? { entries: (await api<{ entries: Journal[] }>("/api/journals")).entries, warning: null } : decodeStorage(localStorage.getItem(STORAGE_KEY));
      if (active.current && request === version.current) { setEntries(result.entries); setWarning(result.warning); setReady(true); }
    } catch (error) { if (active.current && request === version.current) { setWarning(error instanceof Error ? error.message : "기록을 불러오지 못했어요."); setReady(false); } }
  }, [cloud]);
  useEffect(() => {
    active.current = true; void reload();
    const handle = () => { if (!writing.current) void reload(); };
    if (!cloud) window.addEventListener("storage", handle);
    return () => { active.current = false; version.current++; window.removeEventListener("storage", handle); };
  }, [cloud, reload]);
  async function mutate<T>(work: () => Promise<T>): Promise<T> {
    if (writing.current) throw new Error("저장 중이에요. 잠시 기다려 주세요.");
    if (!ready || (!cloud && warning)) throw new Error("먼저 기록을 정상적으로 불러오거나 저장소를 복구해 주세요.");
    writing.current = true; ++version.current; setPending(true);
    try { return await work(); }
    finally { writing.current = false; if (active.current) setPending(false); }
  }
  async function save(entry: Journal, editing: boolean) {
    await mutate(async () => {
      let saved = entry;
      if (cloud) {
        const { photos: _photos, ...payload } = entry;
        if (editing) saved = (await api<{ entry: Journal }>("/api/journals", "PATCH", payload)).entry;
        else {
          const response = await api<{ entries: Journal[] }>("/api/journals", "POST", { entries: [payload] });
          if (!response.entries[0]) throw new Error("저장 결과를 확인하지 못했어요. 목록을 새로고침해 주세요.");
          saved = response.entries[0];
        }
      }
      const next = [saved, ...entries.filter(e => e.id !== entry.id)];
      if (!cloud) persist(next);
      if (active.current) setEntries(next);
    });
  }
  async function remove(id: string) {
    await mutate(async () => {
      if (cloud) await api("/api/journals", "DELETE", { id });
      const next = entries.filter(e => e.id !== id); if (!cloud) persist(next); if (active.current) setEntries(next);
    });
  }
  async function restore(input: Journal[]) {
    if (!cloud) { persist(input); setEntries(input); setWarning(null); setReady(true); return input.length; }
    return mutate(async () => {
      if (!input.length) return 0;
      if (input.length > 500) throw new Error("한 번에 최대 500개까지 가져올 수 있어요. 파일을 나누어 주세요.");
      const payload = input.map(({ photos: _photos, ...entry }) => entry);
      const result = await api<{ entries: Journal[] }>("/api/journals", "POST", { importing: true, entries: payload });
      if (active.current) setEntries(current => [...current, ...result.entries.filter(e => !current.some(old => old.id === e.id))]);
      return result.entries.length;
    });
  }
  return { entries, ready, warning, pending, reload, save, remove, restore };
}
