import type { Metadata, Viewport } from "next";
import "./globals.css";
import "@/components/auth.css";
import "./mobile-accessibility.css";
import "./pwa.css";
import "./dialogs.css";
import { PwaProvider } from "@/components/pwa-provider";
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#527457", colorScheme: "light" };
export const metadata: Metadata = {
  title: "팜노트 — 딸기 농장일지",
  applicationName: "팜노트",
  description: "오늘의 정성이 내일의 수확으로. 딸기 고설재배를 위한 나의 농장일지.",
  appleWebApp: { capable: true, title: "팜노트", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/farmnote.svg", type: "image/svg+xml" }, { url: "/icons/farmnote-192.png", type: "image/png", sizes: "192x192" }],
    apple: [{ url: "/icons/farmnote-180.png", sizes: "180x180", type: "image/png" }],
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ko"><body><PwaProvider>{children}</PwaProvider></body></html>; }
