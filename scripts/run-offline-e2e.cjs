const path = require("node:path");
const { spawnSync } = require("node:child_process");
const cli = path.join(path.dirname(require.resolve("@playwright/test/package.json")), "cli.js");
const result = spawnSync(process.execPath, [cli, "test", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, PLAYWRIGHT_OFFLINE: "1" },
});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
