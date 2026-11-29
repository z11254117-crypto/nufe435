import {readFile} from "node:fs/promises";
const md = await readFile("nufe-insurance/src/55-公式速记卡.md","utf8");
const re = /^- \*\*(.+?)\*\*\s*[：:=]\s*(.+)$/;
console.log(md.split("\n").filter(l=>/^- /.test(l) && !re.test(l)).join("\n"));
