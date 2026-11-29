import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const J = JSON.parse(await readFile(join(ROOT, "data", "cards.json"), "utf8"));
const M = J.META;
const SEC = {
  sun: { 1: "3.1", 2: "3.2", 3: "3.3", 4: "3.4 / 3.5", 5: "3.5", 6: "3.5", 7: "3.5", 8: "3.7", 9: "3.9", 10: "3.9", 11: "3.9", 12: "3.9", 13: "3.8", 14: "3.8", 15: "3.8", 16: "3.8", 17: "3.6 / 五", 18: "3.5 / 6.2b", 19: "3.5", 20: "3.7 / 五", 21: "3.7", 22: "3.10", 23: "3.11", 24: "3.11" },
  huang: { 1: "4.1", 2: "4.2", 3: "4.3", 4: "4.4", 5: "4.6", 6: "4.7", 7: "4.8", 8: "4.5", 9: "4.5", 10: "4.5", 11: "4.7 / 4.9", 12: "4.9", 13: "4.10", 14: "4.9", 15: "4.4", 16: "4.11", 17: "4.11", 18: "4.11" }
};
let out = [];
out.push("## 附录 C｜按初试参考书目整理（教材章节对照）");
out.push("");
out.push("> 435 的官方参考书只有两本：**孙祁祥《保险学》（第七版，北京大学出版社 2021）** 与 **黄达《金融学（精编版）》（第六版，中国人民大学出版社 2024）**。这一部分把全部卡片挂到两本书的章上，方便「看一章教材 → 背这一章 → 做这一章」；App 里对应「教材」页，点章即练。");
out.push("> 章名依据两本书目录；若你手上的印次页码不同，**按章名对应**即可。面试题、行业热点、真题卷等不属于教材章节的内容，仍放在各自题库。");
out.push("");
out.push("### C.1 孙祁祥《保险学》（第七版）· 六篇二十四章");
out.push("");
out.push("| 篇 | 章 | 章名 | 卡片 | 本资料对应小节 |");
out.push("|---|---|---|---|---|");
for (const b of M.books.filter(x => x.id === "sun")) {
  const parts = b.parts || [];
  const chOf = (no) => b.chapters.filter(c => c.no === no)[0];
  for (const p of parts) {
    for (const no of p.chs) {
      const ch = chOf(no); if (!ch) continue;
      out.push("| " + p.name + " | " + no + " | " + ch.title + " | " + ch.count + " | " + (SEC.sun[no] || "") + " |");
    }
  }
}
out.push("");
out.push("### C.2 黄达《金融学（精编版）》（第六版）· 四篇十八章");
out.push("");
out.push("| 篇 | 章 | 章名 | 卡片 | 本资料对应小节 |");
out.push("|---|---|---|---|---|");
for (const b of M.books.filter(x => x.id === "huang")) {
  const parts = b.parts || [];
  const chOf = (no) => b.chapters.filter(c => c.no === no)[0];
  for (const p of parts) {
    for (const no of p.chs) {
      const ch = chOf(no); if (!ch) continue;
      out.push("| " + p.name + " | " + no + " | " + ch.title + " | " + ch.count + " | " + (SEC.huang[no] || "") + " |");
    }
  }
}
const sunTotal = M.books[0].chapters.reduce((s, c) => s + c.count, 0);
const huangTotal = M.books[1].chapters.reduce((s, c) => s + c.count, 0);
out.push("");
out.push("> 已挂章卡片：保险学 **" + sunTotal + "** 张、金融学 **" + huangTotal + "** 张。其余（面试题、热点、公式综合、真题卷）不强行归章。");
out.push("");
out.push("### C.3 跟教材走的两种路线");
out.push("");
out.push("**路线 A（还有 6 周以上，按书读）**");
out.push("1. 先读孙《保险学》第 1–4 章（风险、制度、合同、原则）——这是全卷最高频区，配本资料 3.1–3.4 和名解/简答里对应卡；");
out.push("2. 再读第 9–16 章（人身险、财产险各类）——案例题的主战场，配 3.8–3.9；");
out.push("3. 最后读第 5–8、17–24 章（市场、监管、定价、核保理赔、投资、再保险、社保）——名解与简答的高频区，配 3.5–3.7、3.10–3.11；");
out.push("4. 金融学按黄达第 1–4 章 → 第 11–14 章 → 第 5–10、16–18 章的顺序，配本资料 4.1–4.11。");
out.push("");
out.push("**路线 B（只剩 3–4 周，按分值读）**");
out.push("先背「已挂章卡片最多的前 8 章」：孙第 3、17、1、13、4、22、8、2 章；黄第 3、11、1、2、6、8、18 章。这几章覆盖了历年名解/简答/案例/计算的大部分采分点，其余章只需过目录与名词。");
out.push("");
out.push("### C.4 用 App 的「教材」页");
out.push("");
out.push("底部 Tab「教材」→ 选书 → 点章：直接进入该章的卡片练习，顶部会显示「孙·第 4 章 保险的基本原则 · N 张」，退出后回到原题库；每章右侧有掌握进度条与卡片数。");
out.push("");
await writeFile(join(ROOT, "src", "094-附录C-按教材整理.md"), out.join("\n"), "utf8");
console.log("appendix written · sun", sunTotal, "huang", huangTotal);
