import type { CropTemplate } from "@/lib/types";
export const strawberryTemplate: CropTemplate = {
  id: "strawberry", name: "딸기", icon: "🍓",
  stages: ["정식·활착", "생육", "개화·수정", "수확", "휴식·정리"],
  tasks: ["관수·양액", "잎 정리", "런너 제거", "병해충 관찰·관리", "수정·착과 관리", "수확", "선별·출하", "시설 점검", "기타"],
  observationTasks: ["잎 정리", "런너 제거", "병해충 관찰·관리", "수정·착과 관리"],
  methods: [{ id: "elevated", name: "고설재배", supportsFertigation: true }],
};
export const cropTemplates: Record<string, CropTemplate> = { strawberry: strawberryTemplate };
export const activeTemplate = strawberryTemplate;
