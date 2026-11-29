// 把 app/ 的离线资源打进 android/assets/www（ESM 合并成 classic 脚本，file:// 下才能跑）
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = join(ROOT, "app");
const WWW = join(ROOT, "android", "assets", "www");

const data = await readFile(join(APP, "js", "data.js"), "utf8");
const app = await readFile(join(APP, "js", "app.js"), "utf8");

const dataBody = data.replace(/^export const /gm, "var ");
if (/^export /m.test(dataBody)) throw new Error("data.js 里还有 export 没处理");
const appBody = app.replace(/^import[^\n]*from "\.\/data\.js";[ \t]*\r?\n?/m, "");
if (/^import /m.test(appBody)) throw new Error("app.js 里还有 import 没处理");

const bundle = [
  "/* 南财保险 435 · Android 离线包（由 tools/build-android-assets.mjs 生成，勿手改） */",
  "(function () {",
  '"use strict";',
  dataBody,
  appBody,
  "})();",
  "",
].join("\n");

await rm(WWW, { recursive: true, force: true });
await mkdir(join(WWW, "js"), { recursive: true });
await cp(join(APP, "css"), join(WWW, "css"), { recursive: true });
await cp(join(APP, "icons"), join(WWW, "icons"), { recursive: true });
await writeFile(join(WWW, "js", "bundle.js"), bundle);

let html = await readFile(join(APP, "index.html"), "utf8");
html = html
  .replace(/[ \t]*<link rel="manifest"[^>]*>\s*/g, "")
  .replace('<script type="module" src="js/app.js"></script>', '<script src="js/bundle.js"></script>');
if (!html.includes("js/bundle.js")) throw new Error("index.html 替换 bundle 失败");
await writeFile(join(WWW, "index.html"), html);

let bytes = 0;
for (const f of ["index.html", join("js", "bundle.js"), join("css", "style.css")]) {
  bytes += (await readFile(join(WWW, f))).length;
}
console.log("android assets ok · " + (bytes / 1024).toFixed(0) + " KB（index + bundle + css）");
