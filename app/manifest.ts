import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "팜노트 — 딸기 농장일지",
    short_name: "팜노트",
    description: "딸기 고설재배를 위한 나의 농장일지",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8f9f5",
    theme_color: "#527457",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icons/farmnote-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/farmnote-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/farmnote-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
