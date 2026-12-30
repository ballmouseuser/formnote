import { test as base, expect } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

export const test = base.extend({
  page: async ({ page }, use) => {
    if (process.env.PLAYWRIGHT_OFFLINE === "1") {
      // Serve the real production build directly to Chrome through interception.
      // No HTTP server, localhost connection, or external service is involved.
      const root = path.resolve(".next");
      await page.route("https://farmnote.test/**", async route => {
        const pathname = new URL(route.request().url()).pathname;
        if (pathname.startsWith("/api/")) { await route.fulfill({ status: 500, json: { error: "API mock is missing" } }); return; }
        const publicRoot = path.resolve("public");
        const publicAsset = pathname.startsWith("/icons/") || ["/sw.js", "/offline.html"].includes(pathname);
        const file = publicAsset ? path.resolve(publicRoot, pathname.slice(1))
          : pathname.startsWith("/_next/static/") ? path.resolve(root, "static", pathname.slice("/_next/static/".length))
          : pathname === "/manifest.webmanifest" ? path.join(root, "server/app/manifest.webmanifest.body")
          : pathname === "/" ? path.join(root, "server/app/index.html") : "";
        if (!file || !file.startsWith((publicAsset ? publicRoot : root) + path.sep)) { await route.fulfill({ status: 404, body: "Not found" }); return; }
        try { await fs.access(file); await route.fulfill({ path: file, ...(pathname === "/manifest.webmanifest" ? { contentType: "application/manifest+json" } : {}) }); }
        catch { await route.fulfill({ status: 404, body: "Build file not found" }); }
      });
    }
    await use(page);
  },
});
export { expect };
