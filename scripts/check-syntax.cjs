// 의존성을 설치한 뒤 npm run check:syntax로 TS/TSX 구문을 검사합니다.
// 전체 타입 검사와 런타임 테스트를 대신하지 않습니다.
const fs = require("node:fs");
const path = require("node:path");
const ts = require(process.env.TYPESCRIPT_PATH || "typescript");
let count = 0;
let errors = 0;
function visit(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git", ".npm-cache", "Microsoft"].includes(item.name)) continue;
    const file = path.join(dir, item.name);
    if (item.isDirectory()) visit(file);
    else if (/\.tsx?$/.test(item.name) && !item.name.endsWith(".d.ts")) {
      const source = fs.readFileSync(file, "utf8");
      const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, item.name.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      count++;
      for (const diagnostic of parsed.parseDiagnostics) {
        const pos = parsed.getLineAndCharacterOfPosition(diagnostic.start || 0);
        console.error(`${file}:${pos.line + 1}:${pos.character + 1}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`);
        errors++;
      }
    }
  }
}
visit(path.resolve(__dirname, ".."));
console.log(`Syntax check: ${count} files, ${errors} errors.`);
process.exitCode = errors ? 1 : 0;
