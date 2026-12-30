import { defineConfig } from "@playwright/test";
const offline = process.env.PLAYWRIGHT_OFFLINE === "1";
export default defineConfig({
  testDir: "./tests", testMatch: "*.spec.ts",
  workers: 2,
  use: { baseURL: offline ? "https://farmnote.test" : "http://127.0.0.1:3100", browserName: "chromium", ...(offline ? { channel: "chrome" } : {}), screenshot: "only-on-failure", serviceWorkers: "block" },
  webServer: offline ? undefined : {
    command: "node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100", reuseExistingServer: false, timeout: 45000,
    env: { NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key" },
  },
  reporter: "list",
});
