// 生成单文件版 HTML：内联 CSS / JS / 数据，双击即可离线使用
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = join(ROOT, "app");
let html = await readFile(join(APP, "index.html"), "utf8");
let css = await readFile(join(APP, "css", "style.css"), "utf8");
let data = await readFile(join(APP, "js", "data.js"), "utf8");
let js = await readFile(join(APP, "js", "app.js"), "utf8");
// 数据与逻辑合并成一段普通脚本（去掉 export / import）
data = data.replace(/^export const /gm, "var ");
const bar = "\n";
js = js.replace(/^import[^\n]*from "\.\/data\.js";[ \t]*\r?\n?/m, "");
const bundle = [data, js].join(bar);
const icon = (await readFile(join(APP, "icons", "icon-192.png"))).toString("base64");
html = html
  .replace('<link rel="manifest" href="manifest.webmanifest" />', "")
  .replace('<link rel="apple-touch-icon" href="icons/icon-180.png" />', '<link rel="apple-touch-icon" href="data:image/png;base64,' + icon + '" />')
  .replace('<link rel="icon" href="icons/icon-192.png" />', '<link rel="icon" href="data:image/png;base64,' + icon + '" />')
  .replace('<link rel="stylesheet" href="css/style.css" />', () => "<style>\n" + css + "\n</style>")
  .replace('<script type="module" src="js/app.js"></script>', () => "<script>\n" + bundle + "\n</script>");
html = html.replace("</body>", '<p style="text-align:center;font-size:11px;opacity:.55;padding:6px 14px 90px">单文件离线版 · 由「南京财经大学 435 考研资料」生成 · 记录只存本机</p></body>');
const out = join(ROOT, "..", "南财保险435-单文件版.html");
await writeFile(out, html, "utf8");
console.log("写入 " + out + " · " + (html.length / 1024).toFixed(1) + " KB");
