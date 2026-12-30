// Regenerate checked-in PNG assets using Next.js's installed sharp dependency.
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

async function main() {
  const directory = path.join(__dirname, "../public/icons");
  const source = await fs.readFile(path.join(directory, "farmnote.svg"), "utf8");
  for (const size of [180, 192, 512]) {
    await sharp(Buffer.from(source)).resize(size, size).png().toFile(path.join(directory, `farmnote-${size}.png`));
  }
  // Full-bleed background; the sprout fits Android's central mask-safe circle.
  const maskable = source.replace('rx="112"', 'rx="0"');
  await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile(path.join(directory, "farmnote-maskable-512.png"));
  console.log("PWA icons generated: 180, 192, 512 and maskable 512.");
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
