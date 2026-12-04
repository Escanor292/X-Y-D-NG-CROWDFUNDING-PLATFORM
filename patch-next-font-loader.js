/**
 * Next 15.5.14 crashes when Google Fonts returns extensionless
 * https://fonts.gstatic.com/l/font?kit=... URLs.
 * https://github.com/vercel/next.js/issues/99114
 * Those responses are still woff2; default the extension when the URL has none.
 * Lives at the repo root because .vercelignore drops the scripts/ directory.
 */
const fs = require("fs");
const path = require("path");

const loaderPath = path.join(
  __dirname,
  "node_modules",
  "next",
  "dist",
  "compiled",
  "@next",
  "font",
  "dist",
  "google",
  "loader.js"
);

const original =
  "const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];";
const patched =
  "const ext = (/\\.(woff2|woff|eot|ttf|otf)(?:\\\\?|#|$)/.exec(googleFontFileUrl) || [, \"woff2\"])[1];";

if (!fs.existsSync(loaderPath)) {
  console.warn("[patch-next-font] loader not found, skip:", loaderPath);
  process.exit(0);
}

const source = fs.readFileSync(loaderPath, "utf8");
if (source.includes(patched)) {
  console.log("[patch-next-font] already patched");
  process.exit(0);
}
if (!source.includes(original)) {
  console.warn("[patch-next-font] target line moved; loader left unchanged");
  process.exit(0);
}

fs.writeFileSync(loaderPath, source.replace(original, patched));
console.log("[patch-next-font] patched", loaderPath);
