// 把 nufe-insurance/src/*.md 按文件名顺序拼成一份资料
import { readFile, writeFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC = join(ROOT, "src");
const OUT = join(ROOT, "..", "南京财经大学_保险学考研_资料.md");

const files = (await readdir(SRC)).filter((f) => f.endsWith(".md")).sort();
const parts = [];
for (const f of files) parts.push((await readFile(join(SRC, f), "utf8")).trim());
const body = parts.join("\n\n---\n\n");

// 目录：取所有二级标题（去掉自带的「一、」编号，避免与目录序号重复）
const toc = body.split("\n").filter((l) => l.startsWith("## ")).map((l) =>
  l.replace(/^## /, "").replace(/^[一二三四五六七八九十]+、/, "").trim()
);
const tocMd = toc.map((t, i) => (i + 1) + ". " + t.replace(/★+$/, "").trim()).join("\n");

const out = body.replace("### 结构地图", "### 目录\n\n" + tocMd + "\n\n### 结构地图");
await writeFile(OUT, out + "\n", "utf8");
console.log("写入 " + OUT + " · " + files.length + " 个分节 · " + body.length + " 字符 · 目录 " + toc.length + " 条");
