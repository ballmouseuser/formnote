import { z } from "zod";
export interface CropTemplate {
  id: string; name: string; icon: string; stages: string[]; tasks: string[]; observationTasks: string[];
  methods: { id: string; name: string; supportsFertigation: boolean }[];
}
const optionalText = z.string().max(4000).default("");
const numeric = z.string().refine(v => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0), "0 이상의 숫자를 입력해 주세요.").default("");
export const irrigationSchema = z.object({
  watered: z.enum(["", "yes", "no"]).default(""), time: optionalText, count: numeric,
  nutrient: z.enum(["", "yes", "no"]).default(""), ec: numeric,
  ph: z.string().refine(v => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 14), "pH는 0~14 사이로 입력해 주세요.").default(""),
  drainage: optionalText, substrate: optionalText, notes: optionalText,
});
export const observationSchema = z.object({ leaves: optionalText, flowers: optionalText, fruit: optionalText, suspected: z.enum(["", "yes", "no"]).default(""), description: optionalText, action: optionalText });
const validDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => { const date = new Date(v + "T12:00:00Z"); return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v; }, "올바른 날짜를 선택해 주세요.");
export const harvestSchema = z.object({ date: z.union([z.literal(""), validDate]).default(""), quantity: numeric, unit: z.enum(["kg", "상자", "g"]).default("kg"), marketable: numeric, unmarketable: numeric, notes: optionalText });
export const journalSchema = z.object({
  id: z.string().min(1), date: validDate, cropId: z.string().default("strawberry"), methodId: z.string().default("elevated"),
  house: z.string().trim().min(1, "하우스를 입력해 주세요.").max(60), zone: z.string().max(60).default(""),
  stage: z.string().min(1, "생육 단계를 선택해 주세요."), task: z.string().min(1, "작업 종류를 선택해 주세요."),
  content: z.string().trim().min(1, "작업 내용을 입력해 주세요.").max(4000), worker: z.string().trim().min(1, "작업자를 입력해 주세요.").max(60),
  duration: numeric, cost: numeric, memo: optionalText,
  photos: z.array(z.object({ id: z.string(), name: z.string(), data: z.string().startsWith("data:image/jpeg;base64,").max(900000) })).max(3).default([]),
  cropData: z.object({ irrigation: irrigationSchema.optional(), observation: observationSchema.optional(), harvest: harvestSchema.optional() }).default({}),
  createdAt: z.string().default(""), updatedAt: z.string().default(""),
});
export type Journal = z.infer<typeof journalSchema>;
export type Irrigation = z.infer<typeof irrigationSchema>;
export type Observation = z.infer<typeof observationSchema>;
export type Harvest = z.infer<typeof harvestSchema>;
export type View = "home" | "journals" | "harvest";
