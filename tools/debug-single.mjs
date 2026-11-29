import { readFile, writeFile } from "node:fs/promises";
const html = await readFile("E:/xin/dshwork/南财保险435-单文件版.html", "utf8");
const i = html.indexOf("<script>");
const j = html.lastIndexOf("</script>");
const src = html.slice(i + 8, j);
await writeFile("E:/xin/dshwork/nufe-insurance/data/_bundle.js", src, "utf8");
console.log("script bytes", src.length, "start:", JSON.stringify(src.slice(0, 120)));
console.log("script tags inside?", (src.match(/<\/script/g) || []).length, (src.match(/<script/g) || []).length);
