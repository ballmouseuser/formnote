import { z } from "zod";
import { journalSchema, type Journal } from "./types";

export const journalIdSchema = z.string().uuid();
const dbNumber = z.union([z.number().finite().nonnegative(), z.string().refine(v => v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0), z.null()]);
export const rowSchema = z.object({
  id: journalIdSchema, user_id: z.string().uuid(), entry_date: z.string(),
  crop_id: z.string(), method_id: z.string(), house: z.string(), zone: z.string().nullable(),
  stage: z.string(), task: z.string(), content: z.string(), worker: z.string(),
  duration_minutes: dbNumber, cost: dbNumber, memo: z.string().nullable(),
  crop_data: journalSchema.shape.cropData,
  created_at: z.string(), updated_at: z.string(),
});
export const JOURNAL_COLUMNS = "id,user_id,entry_date,crop_id,method_id,house,zone,stage,task,content,worker,duration_minutes,cost,memo,crop_data,created_at,updated_at";
export function fromRow(input: unknown): Journal {
  const row = rowSchema.parse(input);
  return journalSchema.parse({
    id: row.id, date: row.entry_date, cropId: row.crop_id, methodId: row.method_id,
    house: row.house, zone: row.zone ?? "", stage: row.stage, task: row.task,
    content: row.content, worker: row.worker,
    duration: row.duration_minutes === null ? "" : String(row.duration_minutes),
    cost: row.cost === null ? "" : String(row.cost), memo: row.memo ?? "",
    cropData: row.crop_data, photos: [], createdAt: row.created_at, updatedAt: row.updated_at,
  });
}
export function toRow(input: Journal, userId: string) {
  const entry = journalSchema.parse(input);
  // An allowlist keeps photos and any unknown client fields out of every DB write.
  return {
    id: journalIdSchema.parse(entry.id), user_id: z.string().uuid().parse(userId),
    entry_date: entry.date, crop_id: entry.cropId, method_id: entry.methodId,
    house: entry.house, zone: entry.zone, stage: entry.stage, task: entry.task,
    content: entry.content, worker: entry.worker,
    duration_minutes: entry.duration === "" ? null : Number(entry.duration),
    cost: entry.cost === "" ? null : Number(entry.cost), memo: entry.memo,
    crop_data: entry.cropData,
  };
}
export const cloudJournalSchema = journalSchema.omit({ photos: true }).extend({ id: journalIdSchema });
