// 从 nufe-insurance/src/*.md 生成 App 数据（阅读目录 + 背诵卡片）
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));   // nufe-insurance
const SRC = join(ROOT, "src");
const APP_JS = join(ROOT, "app", "js");
const OUT_JSON = join(ROOT, "data");

const files = (await readdir(SRC)).filter((f) => f.endsWith(".md")).sort();
const raw = {};
for (const f of files) raw[f] = await readFile(join(SRC, f), "utf8");

const clean = (s) => String(s || "")
  .replace(/\u0000/g, "")
  .replace(/\*\*\*(.+?)\*\*\*/g, "$1")   // 粗斜 -> 普通（避免解析歧义）
  .trim();

// ---------- 1. 阅读目录：## 部分 / ### 小节 ----------
const parts = [];
const sections = [];
let partTitle = "开始";
for (const f of files) {
  const lines = raw[f].split("\n");
  let cur = null;
  let buf = [];
  const push = () => {
    if (cur && buf.join("\n").trim()) {
      cur.md = buf.join("\n").trim();
      sections.push(cur);
      cur = null;
    }
    buf = [];
  };
  for (const line of lines) {
    if (/^## /.test(line)) {
      push();
      partTitle = line.replace(/^## /, "").replace(/★+$/, "").trim();
      if (!parts.includes(partTitle)) parts.push(partTitle);
      continue;
    }
    if (/^### /.test(line)) {
      push();
      cur = { id: "s" + sections.length, part: partTitle, title: line.replace(/^### /, "").replace(/★+/g, "").trim(), md: "" };
      continue;
    }
    if (cur) buf.push(line);
  }
  push();
}

// ---------- 2. 卡片 ----------
const cards = [];
const seen = new Set();
function addCard(deck, chapter, type, q, answer, detail, extra) {
  q = clean(q); if (!q) return;
  answer = (answer || []).map(clean).filter(Boolean);
  const key = deck + "|" + q;
  if (seen.has(key)) return;
  seen.add(key);
  cards.push(Object.assign({ id: "c" + cards.length, deck, chapter: clean(chapter), type, q, answer, detail: clean(detail || "") }, extra || {}));
}
const deckChapter = (title) => String(title || "").replace(/^[0-9.]+\s*/, "").replace(/★+$/, "").trim();

// 2.1 名词解释 100 条
{
  const f = files.find((x) => x.includes("名词解释"));
  if (f) {
    let chapter = "名词解释";
    for (const line of raw[f].split("\n")) {
      if (/^### /.test(line)) { chapter = deckChapter(line.replace(/^### /, "")); continue; }
      const m = line.match(/^\d+\.\s+\*\*(.+?)\*\*[：:]\s*(.*)$/);
      if (m) addCard("mingci", chapter, "名解", m[1], [m[2]]);
    }
  }
}

// 2.2 简答题清单（含真题补充表）
{
  const f = files.find((x) => x.includes("简答必背"));
  if (f) {
    let chapter = "简答";
    for (const line of raw[f].split("\n")) {
      if (/^### /.test(line)) { chapter = deckChapter(line.replace(/^### /, "")); continue; }
      if (!/^\|/.test(line)) continue;
      const cells = line.split("|").slice(1, -1).map((x) => x.trim());
      if (cells.length < 3) continue;
      if (/^(#|---|年份)$/.test(cells[0]) || /^-+$/.test(cells[0])) continue;
      const q = cells[1], pts = cells[2];
      if (!q || /^题目$/.test(q)) continue;
      const year = /^20\d\d$/.test(cells[0]) ? Number(cells[0]) : null;
      const answer = pts.split(/[；;]/).map((s) => s.trim()).filter(Boolean);
      addCard("jianda", chapter, "简答", q, answer, "", year ? { years: [year] } : {});
    }
  }
}

// 2.3 论述题库
{
  const f = files.find((x) => x.includes("论述"));
  if (f) {
    let chapter = "论述";
    const lines = raw[f].split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^### /.test(line)) { chapter = deckChapter(line.replace(/^### /, "")); continue; }
      let m = line.match(/^\*\*(\d+)\.\s*(.+?)\*\*\s*$/);
      if (m) {
        const q = m[2];
        let detail = "", outline = "";
        for (let j = i + 1; j < lines.length; j++) {
          const l2 = lines[j];
          if (/^\*\*\d+\.|^### |^## /.test(l2)) break;
          if (/^-\s*破题[：:]/.test(l2)) detail = l2.replace(/^-\s*破题[：:]\s*/, "");
          if (/^-\s*提纲[：:]/.test(l2)) outline = l2.replace(/^-\s*提纲[：:]\s*/, "");
        }
        const answer = outline
          ? outline.split(/(?=[①②③④⑤⑥⑦⑧⑨⑩⑪⑫])/).map((s) => s.replace(/^[①②③④⑤⑥⑦⑧⑨⑩⑪⑫]\s*/, "").trim()).filter(Boolean)
          : [];
        addCard("lunshu", chapter, "论述", q, answer, detail);
        continue;
      }
      // 9.5 真题表格 | 年份 | 题目 | 提纲 |
      if (/^\|/.test(line)) {
        const cells = line.split("|").slice(1, -1).map((x) => x.trim());
        if (cells.length === 3 && /^20\d\d$/.test(cells[0]) && cells[1] && !/^-+$/.test(cells[1])) {
          const answer = cells[2].split(/(?=[①-⑳])/).map((s) => s.replace(/^[①-⑳]\s*/, "").trim()).filter(Boolean);
          addCard("lunshu", "真题论述", "论述", cells[1], answer, "", { years: [Number(cells[0])] });
        }
      }
    }
  }
}

// 2.4 计算题专项
{
  const f = files.find((x) => x.includes("计算题"));
  if (f) {
    const lines = raw[f].split("\n");
    let cur = null, buf = [];
    const flush = () => {
      if (!cur) return;
      const body = buf.join("\n").trim();
      const formulas = body.split("\n").filter((l) => /^>\s*/.test(l)).map((l) => l.replace(/^>\s*/, "").replace(/\*\*/g, ""));
      let answer = formulas.slice(0, 6);
      if (!answer.length) answer = body.split("\n").filter((l) => /^-\s*\*\*/.test(l)).map((l) => l.replace(/^-\s*/, "").replace(/\*\*/g, ""));
      if (!answer.length) answer = body.split("\n").filter((l) => /^\*\*（\d）/.test(l)).map((l) => l.replace(/\*\*/g, ""));
      addCard("jisuan", "计算专项", "计算", cur, answer, body);
      cur = null; buf = [];
    };
    for (const line of lines) {
      if (/^### /.test(line.trim())) {
        flush();
        cur = line.replace(/^### /, "").replace(/★+$/, "").trim();
        continue;
      }
      if (cur) buf.push(line);
    }
    flush();
  }
}

// 2.5 案例分析
{
  const f = files.find((x) => x.includes("案例分析"));
  if (f) {
    const lines = raw[f].split("\n");
    let chapter = "案例";
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^### /.test(line)) { chapter = deckChapter(line.replace(/^### /, "")); continue; }
      if (/^\|/.test(line)) {
        const cells = line.split("|").slice(1, -1).map((x) => x.trim());
        if (cells.length === 4 && cells[0] && !/^(类型|---)$/.test(cells[0]) && !/^-+$/.test(cells[0])) {
          addCard("anli", "十二类高频案例", "案例", cells[0] + "｜" + cells[1], [cells[2], "依据：" + cells[3]]);
        }
        continue;
      }
      const m = line.match(/^\*\*（(\d)）(.+?)\*\*\s*$/);
      if (m) {
        const q = m[2];
        const body = [];
        for (let j = i + 1; j < lines.length; j++) {
          if (/^\*\*|^### /.test(lines[j])) break;
          body.push(lines[j]);
        }
        addCard("anli", "特殊案例", "案例", q, [], body.join("\n"));
        continue;
      }
      const ex = line.match(/^\*\*范例\s*\d+（(.+?)）\*\*\s*$/);
      if (ex) {
        const body = [];
        for (let j = i + 1; j < lines.length; j++) {
          if (/^\*\*|^### /.test(lines[j])) break;
          body.push(lines[j]);
        }
        addCard("anli", "满分范例", "案例", "范例：" + ex[1], [], body.join("\n"));
      }
    }
  }
}

// 2.6 保险学原理 / 金融学 要点
for (const f of files) {
  if (/公式速记/.test(f)) {
    let chapter = "公式";
    for (const line of raw[f].split("\n")) {
      if (/^### /.test(line)) { chapter = deckChapter(line.replace(/^### /, "")); continue; }
      const mm = line.match(/^- \*\*(.+?)\*\*\s*[：:=]\s*(.+)$/);
      if (mm) addCard("gongshi", chapter, "公式", mm[1], [mm[2].replace(/\*\*/g, "")]);
    }
    continue;
  }
  const deck = /40-金融学/.test(f) ? "jinrong" : (/3[01]-保险学原理/.test(f) ? "yuanli" : null);
  if (!deck) continue;
  const lines = raw[f].split("\n");
  let chapter = "";
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^### /.test(line)) { chapter = deckChapter(line.replace(/^### /, "")); i++; continue; }
    let m = line.match(/^\d+\.\s+\*\*(.+?)\*\*[：:]?\s*(.*)$/);
    if (m && m[2].length > 4) {
      addCard(deck, chapter, "简答", m[1], [m[2]], "");
      i++; continue;
    }
    m = line.match(/^- \*\*(.+?)\*\*[：:]\s*(.*)$/);
    if (m) {
      const extra = [];
      let j = i + 1;
      while (j < lines.length && !/^- \*\*|^\d+\.\s+\*\*|^### |^## /.test(lines[j])) {
        const l2 = lines[j];
        if (/^\s{2,}[-*]/.test(l2) || /^$/.test(l2)) extra.push(l2);
        else if (/^\s+/.test(l2)) extra.push(l2.trim());
        else break;
        j++;
      }
      addCard(deck, chapter, "知识点", m[1], [m[2]], extra.join("\n"));
      i = j; continue;
    }
    i++;
  }
}

// 2.7 历年真题
{
  const f = files.find((x) => x.includes("附录A"));
  if (f) {
    let year = "", group = "";
    for (const line of raw[f].split("\n")) {
      const y = line.match(/^### A\.\d+\s*(20\d\d)/);
      if (y) { year = y[1]; group = ""; continue; }
      const g = line.match(/^\*\*([一二三四五]、.+?)\*\*\s*$/);
      if (g) { group = g[1].replace(/（.*/, ""); continue; }
      const it = line.match(/^(\d+)\.\s+(.+?)(?:\s*→\s*见\s*(.+))?$/);
      if (it && year) {
        const q = it[2].replace(/\*\*/g, "").trim();
        if (q.length < 3) continue;
        if (/^(先按|再按|最后补|用真题)/.test(q)) continue;
        addCard("zhenti", year + " 年", "真题", q, it[3] ? ["答案见 " + it[3].trim()] : [], "", { years: [Number(year)], group });
      }
    }
  }
}

// 2.8 复试面试题
{
  const f = files.find((x) => x.includes("复试"));
  if (f) {
    let chapter = "面试";
    for (const line of raw[f].split("\n")) {
      if (/^### /.test(line)) { chapter = deckChapter(line.replace(/^### /, "")); continue; }
      const m = line.match(/^(\d+)\.\s+(.{6,})$/);
      if (m && /面试高频问题|英语口语/.test(chapter)) {
        addCard("fushi", chapter, "面试", m[2].replace(/\*\*/g, ""), ["回答结构：观点句 → 2～3 点理由 → 结合现实/自身"], "");
      }
    }
  }
}

// ---------- 2.9 给卡片打「保险 / 金融」标签（组卷按真题 3:2 配比用） ----------
for (const c of cards) {
  let area = "bao";
  if (c.deck === "jinrong") area = "jin";
  else if (c.deck === "gongshi") area = /金融/.test(c.chapter) ? "jin" : "bao";
  else if (c.deck === "mingci" || c.deck === "jianda") area = /金融/.test(c.chapter) ? "jin" : "bao";
  else if (c.deck === "jisuan") area = /货币|利率|债券|国债|贴现|贴息|乘数|效用|现值|久期|缺口/.test(c.q) ? "jin" : "bao";
  else if (c.deck === "anli") area = /金融|监管|降准|银行|货币/.test(c.q) ? "jin" : "bao";
  c.area = area;
}

// ---------- 2.95 按初试参考书目打标签（孙祁祥《保险学》第七版 / 黄达《金融学（精编版）》第六版） ----------
const BOOKMAP = JSON.parse(await readFile(join(ROOT, "data", "book-map.json"), "utf8"));
const chapterTitle = {};
BOOKMAP.books.forEach(function (b) { b.chapters.forEach(function (c) { chapterTitle[b.id + "-" + c.no] = c.title; }); });
function firstRule(text, book) {
  for (const r of BOOKMAP.rules) {
    if (r.book !== book) continue;
    if (r.kw.some(function (k) { return text.indexOf(k) >= 0; })) return r;
  }
  return null;
}
function scoreBook(text, book) {
  let s = 0;
  for (const r of BOOKMAP.rules) {
    if (r.book !== book) continue;
    for (const k of r.kw) if (text.indexOf(k) >= 0) s++;
  }
  return s;
}
for (const c of cards) {
  const text = [c.q, (c.answer || []).join(" "), c.detail].join(" ");
  let book = "", ch = 0;
  if (c.deck === "yuanli") {
    book = "sun";
    const m = BOOKMAP.deckChapterMap[c.chapter];
    ch = m && m.ch ? m.ch : 0;
    if (!ch) { const r = firstRule(text, "sun"); ch = r ? r.ch : 0; }
  } else if (c.deck === "jinrong") {
    book = "huang";
    const m = BOOKMAP.deckChapterMap[c.chapter];
    ch = m && m.ch ? m.ch : 0;
    if (!ch) { const r = firstRule(text, "huang"); ch = r ? r.ch : 0; }
  } else {
    const ss = scoreBook(text, "sun"), hs = scoreBook(text, "huang");
    if (hs > ss) book = "huang";
    else if (ss > hs) book = "sun";
    else book = (c.deck === "jisuan" || c.deck === "gongshi") && /货币|银行|债券|利率|乘数|贴现|复利|年金|现值|汇率/.test(text) ? "huang" : "sun";
    const r = firstRule(text, book);
    ch = r ? r.ch : 0;
    if (!ch) { const m2 = BOOKMAP.deckChapterMap[c.chapter]; if (m2 && m2.book === book) ch = m2.ch; }
  }
  if (book && ch > 0) { c.book = book; c.bn = ch; c.bt = chapterTitle[book + "-" + ch] || ""; }
  else { c.book = ""; c.bn = 0; c.bt = ""; }
}
const bookStats = BOOKMAP.books.map(function (b) {
  return { id: b.id, short: b.short, title: b.title, author: b.author, pub: b.pub,
    chapters: b.chapters.map(function (ch) {
      return { no: ch.no, title: ch.title, count: cards.filter(function (c) { return c.book === b.id && c.bn === ch.no; }).length };
    }) };
});

// ---------- 2.98 三份 PDF 原文（书库） ----------
let BOOKS = [];
let BOOKMETA = { files: [], note: "" };
try {
  const bj = JSON.parse(await readFile(join(ROOT, "data", "books.json"), "utf8"));
  BOOKS = bj.books || [];
  BOOKMETA = { files: BOOKS.map(function (b) { return { id: b.id, name: b.name, file: b.file, pages: b.pages, role: b.role, note: b.note, chapters: b.chapters.length }; }), note: "三份 PDF 原文的文字提取版；金融学（第二版）为主，第三版为补充；仅供私人复习，请勿外传。" };
} catch (e) { BOOKS = []; }


// ---------- 2.96 卡片 ↔ 三份 PDF 原文：来源标记、名解替换、自动摘要卡 ----------
const PDF_SUN = { 1: 0, 2: 1, 3: 2, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10, 11: 11, 12: 12, 13: 13, 14: 14, 15: 15, 16: 16, 17: 1, 18: 5, 19: 17, 20: 18, 21: 19, 22: 20, 23: 21, 24: 22 };
const PDF_HUANG = { 1: [1, 1], 2: [3, 3], 3: [4, 4], 4: [2, 2], 5: [6, 6], 6: [7, 7], 7: [8, 8], 8: [9, 9], 9: [9, 9], 10: [9, 9], 11: [12, 11], 12: [13, 13], 13: [15, 15], 14: [16, 16], 15: [14, 14], 16: [18, 18], 17: [19, 19], 18: [-1, 20] };
function pdfBook(id) { return BOOKS.filter(function (b) { return b.id === id; })[0]; }
function secIndexOf(bk, ci, text, q) {
  var ch = bk && bk.chapters[ci]; if (!ch) return { ci: -1, si: -1 };
  var best = -1, bestScore = 0;
  ch.sections.forEach(function (s, si) {
    var sc = 0;
    if (q && s.text.indexOf(q) >= 0) sc += 100 + Math.min(40, s.text.split(q).length);
    if (q) for (var i = 0; i + 1 < q.length; i++) { var g = q.slice(i, i + 2); if (s.text.indexOf(g) >= 0) sc += 1; }
    if (sc > bestScore) { bestScore = sc; best = si; }
  });
  return { ci: ci, si: best, score: bestScore };
}
function srcLabel(book, ci, si) {
  var bk = pdfBook(book); if (!bk) return "";
  var ch = bk.chapters[ci]; if (!ch) return "";
  var sec = ch.sections[si] || {};
  return bk.name + " · " + ch.label + " " + ch.title + (sec.label ? " " + sec.label + (sec.title && sec.title !== ch.title ? sec.title : "") : "") + " · P" + (sec.from || ch.from);
}
function findQuote(bk, ci, si, term) {
  var ch = bk.chapters[ci]; if (!ch) return null;
  var pools = [];
  if (ch.sections[si]) pools.push(ch.sections[si].text);
  ch.sections.forEach(function (s) { if (s.text !== pools[0]) pools.push(s.text); });
  for (var i = 0; i < pools.length; i++) {
    var lines = pools[i].split("\n");
    for (var j = 0; j < lines.length; j++) {
      var ln = lines[j].trim();
      if (!ln || ln.length < 12 || ln.indexOf(term) < 0) continue;
      var cut = ln.split(/(?<=[。；])/)[0];
      if (cut.length > 40 && cut.length <= 180) return cut;
      if (ln.length >= 20 && ln.length <= 180) return ln;
    }
  }
  return null;
}
const auto = [];
const autoSeen = new Set();
cards.forEach(function (c) { if (c.deck === "mingci" || c.deck === "jianda" || c.deck === "lunshu") autoSeen.add(c.q.replace(/\s/g, "")); });
["ins", "fin2", "fin3"].forEach(function (bid) {
  const bk = pdfBook(bid); if (!bk) return;
  bk.chapters.forEach(function (ch, ci) {
    ch.sections.forEach(function (sec, si) {
      if (auto.length >= 260) return;
      const re = /([\u4e00-\u9fa5]{2,12})(?:是指|指的是)([^。；\n]{10,120})/g;
      let m, n = 0;
      while ((m = re.exec(sec.text)) && n < 3) {
        let term = m[1].replace(/^(所谓|因此|所以|其中|并且|而且|但是|如果|所谓之|这就是|这是)/, "");
        const def = (m[1] + "：" + m[2].trim());
        if (term.length < 2 || def.length < 16) continue;
        const key = term.replace(/\s/g, "");
        if (autoSeen.has(key)) continue;
        autoSeen.add(key); n++;
        auto.push({ id: "a" + auto.length, deck: "yuanwen", chapter: ch.label + " " + ch.title, type: "原文考点",
          q: term, answer: [def.length > 150 ? def.slice(0, 150) : def], detail: "原文表述：" + m[0].slice(0, 200) + "（" + srcLabel(bid, ci, si) + "）",
          src: { b: bid, ci: ci, si: si }, srcText: srcLabel(bid, ci, si), area: bid === "ins" ? "bao" : "jin" });
      }
    });
  });
});
for (const c of auto) cards.push(c);
// 已挂教材章的卡片：补原文来源；名解用原文表述替换
for (const c of cards) {
  if (!c.book || !c.bn) continue;
  let bid = "", ci = -1, alt = null;
  if (c.book === "sun") { bid = "ins"; ci = PDF_SUN[c.bn] != null ? PDF_SUN[c.bn] : -1; }
  else { const pair = PDF_HUANG[c.bn]; if (pair) { bid = "fin2"; ci = pair[0]; if (pair[1] >= 0) alt = { b: "fin3", ci: pair[1] }; } }
  if (ci < 0) continue;
  const bk = pdfBook(bid); if (!bk || !bk.chapters[ci]) continue;
  const hit = secIndexOf(bk, ci, c.q);
  c.src = { b: bid, ci: ci, si: hit.si };
  c.srcText = srcLabel(bid, ci, hit.si) + (alt ? ("（参：" + pdfBook("fin3").chapters[alt.ci].label + "）") : "");
  if (c.deck === "mingci" && hit.si >= 0) {
    const q = findQuote(bk, ci, hit.si, c.q);
    if (q) { c.oldAnswer = c.answer; c.answer = [q]; c.srcQuote = q; }
  }
}


// ---------- 2.97 修正：按原文全局定位定义句与来源，清理自动卡词条 ----------
for (const c of cards) {
  if (c.deck === "yuanwen") {
    let t = c.q;
    if (t.length >= 4 && t.slice(0, t.length / 2) === t.slice(t.length / 2)) t = t.slice(0, t.length / 2);
    t = t.replace(/(特点|概念|含义|定义)$/, "");
    c.q = t;
    if (c.answer && c.answer[0]) c.answer[0] = c.answer[0].replace(/^[^：]{2,}：/, t + "：");
  }
}
{
  const LINE = [];
  BOOKS.forEach(function (bk) {
    bk.chapters.forEach(function (ch, ci) {
      ch.sections.forEach(function (sec, si) {
        sec.text.split("\n").forEach(function (ln) {
          const t = ln.trim();
          if (t.length >= 8 && t.length <= 220) LINE.push({ b: bk.id, ci: ci, si: si, p: sec.from, line: t });
        });
      });
    });
  });
  function scoreLine(it, q) {
    const ln = it.line;
    if (ln.indexOf(q) < 0) return -1;
    let sc = 0;
    if (/是指|指的是|所谓/.test(ln)) sc += 24;
    if (/是[^,。]{1,8}[,。；]/.test(ln)) sc += 6;
    const pos = ln.indexOf(q);
    if (pos <= 8) sc += 16; else if (pos <= 24) sc += 6;
    if (ln.length >= 18 && ln.length <= 150) sc += 10;
    if (/[。；]$/.test(ln)) sc += 4;
    if (ln.indexOf("复习") >= 0 || ln.indexOf("考点") >= 0) sc -= 10;
    return sc;
  }
  function bestLine(q, bookId) {
    let best = null, bestSc = 12;
    LINE.forEach(function (it) {
      if (bookId && it.b !== bookId) return;
      const sc = scoreLine(it, q);
      if (sc > bestSc) { bestSc = sc; best = it; }
    });
    return best;
  }
  function bestSection(q, bookId) {
    const bk = BOOKS.filter(function (b) { return b.id === bookId; })[0];
    if (!bk) return null;
    let best = null, bestSc = 2;
    bk.chapters.forEach(function (ch, ci) {
      ch.sections.forEach(function (sec, si) {
        let sc = 0;
        const t = sec.text;
        if (t.indexOf(q) >= 0) sc += 40;
        for (let i = 0; i + 1 < q.length; i++) { if (t.indexOf(q.slice(i, i + 2)) >= 0) sc += 1; }
        if (sc > bestSc) { bestSc = sc; best = { b: bk.id, ci: ci, si: si, p: sec.from }; }
      });
    });
    return best;
  }
  function cutQuote(ln, q) {
    let s = ln;
    const i = s.indexOf(q);
    if (i > 0) s = s.slice(i);
    const m = s.match(/^(.{8,180}?[。；])/);
    if (m) s = m[1];
    return s.length > 180 ? s.slice(0, 180) : s;
  }
  for (const c of cards) {
    if (c.deck === "yuanwen") continue;
    let target = "";
    if (c.book === "sun") target = "ins";
    else if (c.book === "huang") target = "fin2";
    if (c.deck === "mingci") {
      const hit = bestLine(c.q, target) || bestLine(c.q, target === "ins" ? "fin2" : "ins");
      if (hit) {
        const bk = BOOKS.filter(function (b) { return b.id === hit.b; })[0];
        c.src = { b: hit.b, ci: hit.ci, si: hit.si };
        c.srcText = srcLabel(hit.b, hit.ci, hit.si);
        c.oldAnswer = c.oldAnswer || c.answer;
        c.answer = [cutQuote(hit.line, c.q)];
        c.srcQuote = c.answer[0];
        continue;
      }
    }
    if (target) {
      const sec = bestSection(c.q + " " + (c.answer || []).join(" "), target);
      if (sec) { c.src = { b: sec.b, ci: sec.ci, si: sec.si }; c.srcText = srcLabel(sec.b, sec.ci, sec.si); }
    }
  }
}


// ---------- 2.98 修正二：名解只接受高置信定义句；恢复被误替换的答案 ----------
{
  const LINE = [];
  BOOKS.forEach(function (bk) {
    bk.chapters.forEach(function (ch, ci) {
      ch.sections.forEach(function (sec, si) {
        sec.text.split("\n").forEach(function (ln) {
          const t = ln.trim();
          if (t.length >= 10) LINE.push({ b: bk.id, ci: ci, si: si, line: t });
        });
      });
    });
  });
  function strictHit(q, bookId) {
    let best = null, bestSc = 0;
    const pat = /^(是指|指的是|是|：|——|，是指)/;
    LINE.forEach(function (it) {
      if (bookId && it.b !== bookId) return;
      const ln = it.line;
      const pos = ln.indexOf(q);
      if (pos < 0 || pos > 15) return;
      const after = ln.slice(pos + q.length, pos + q.length + 4);
      const strong = pat.test(after);
      let sc = 0;
      if (strong) sc += 50;
      if (pos <= 5) sc += 10;
      if (ln.length >= 18 && ln.length <= 150) sc += 10;
      if (ln.indexOf("复习") >= 0) sc -= 20;
      if (!strong) sc = Math.min(sc, 20);
      if (sc > bestSc) { bestSc = sc; best = it; }
    });
    return bestSc >= 50 ? best : null;
  }
  function anyLine(q, bookId) {
    for (const it of LINE) {
      if (bookId && it.b !== bookId) continue;
      if (it.line.indexOf(q) >= 0 && it.line.length >= 10 && it.line.length <= 200) return it;
    }
    return null;
  }
  function sentence(ln, q) {
    let s = ln.slice(Math.max(0, ln.indexOf(q)));
    const m = s.match(/^(.{10,170}?[。；])/);
    if (m) s = m[1];
    return s.replace(/[；,]$/, "。").slice(0, 170);
  }
  for (const c of cards) {
    if (c.deck !== "mingci") continue;
    if (c.oldAnswer) { c.answer = c.oldAnswer; delete c.oldAnswer; delete c.srcQuote; }
    const target = c.book === "huang" ? "fin2" : (c.book === "sun" ? "ins" : "");
    const hit = strictHit(c.q, target) || strictHit(c.q, target === "ins" ? "fin2" : "ins");
    if (hit) {
      c.oldAnswer = c.answer;
      c.answer = [sentence(hit.line, c.q)];
      c.src = { b: hit.b, ci: hit.ci, si: hit.si };
      c.srcText = srcLabel(hit.b, hit.ci, hit.si);
      c.srcQuote = c.answer[0];
    } else {
      const any = anyLine(c.q, target) || anyLine(c.q, target === "ins" ? "fin2" : "ins");
      if (any) { c.src = { b: any.b, ci: any.ci, si: any.si }; c.srcText = srcLabel(any.b, any.ci, any.si); }
    }
  }
  // 自动卡词条清理 + 去重
  const seenQ = new Set();
  const kept = [];
  for (const c of cards) {
    if (c.deck !== "yuanwen") { kept.push(c); continue; }
    let t = c.q;
    t = t.replace(/(特点|概念|含义|定义)$/, "");
    if (t.length >= 4 && t.slice(0, t.length / 2) === t.slice(t.length / 2)) t = t.slice(0, t.length / 2);
    if (t.length >= 4 && t.slice(0, t.length / 2) === t.slice(t.length / 2)) t = t.slice(0, t.length / 2);
    c.q = t;
    if (c.answer && c.answer[0]) c.answer[0] = c.answer[0].replace(/^[^：]{2,16}：/, t + "：");
    const k = t.replace(/\s/g, "");
    if (seenQ.has(k)) continue;
    seenQ.add(k); kept.push(c);
  }
  cards.length = 0;
  cards.push.apply(cards, kept);
}

// ---------- 3. 输出 ----------
const DECK_META = {
  mingci: { title: "名词解释", desc: "100 条高频名解，4 分/题" },
  jianda: { title: "简答题", desc: "60 题采分点清单" },
  lunshu: { title: "论述题", desc: "题库提纲 + 万能结构" },
  jisuan: { title: "计算题", desc: "8 类公式与例题" },
  anli:   { title: "案例分析", desc: "高频案例判定 + 满分范例" },
  yuanli: { title: "保险原理", desc: "教材要点卡片" },
  jinrong:{ title: "金融学", desc: "黄达教材高频点" },
  zhenti: { title: "历年真题", desc: "2011/2012 原卷 + 回忆版" },
  gongshi: { title: "公式速记", desc: "口算 / 通勤速刷" },
  yuanwen: { title: "原文考点", desc: "三份 PDF 自动摘要卡" },
  fushi:  { title: "复试面试", desc: "面试题自测" },
};
const decks = Object.entries(DECK_META).map(([id, m]) => ({
  id, title: m.title, desc: m.desc, count: cards.filter((c) => c.deck === id).length,
}));

const META = { appName: "南财保险 · 435", subtitle: "南京财经大学 0255 保险专硕", version: "1.5.0", builtAt: new Date().toISOString().slice(0, 10), decks, parts, books: bookStats, cardCount: cards.length, sectionCount: sections.length };

await mkdir(OUT_JSON, { recursive: true });
await mkdir(APP_JS, { recursive: true });
await writeFile(join(OUT_JSON, "cards.json"), JSON.stringify({ META, cards }, null, 1), "utf8");
await writeFile(join(OUT_JSON, "sections.json"), JSON.stringify({ parts, sections }, null, 1), "utf8");
const js = [
  "/* 自动生成，勿手改：由 tools/build-app-data.mjs 解析 src/*.md 生成 */",
  "export const META = " + JSON.stringify(Object.assign({}, META, { library: BOOKMETA })) + ";",
  "export const CARDS = " + JSON.stringify(cards) + ";",
  "export const SECTIONS = " + JSON.stringify(sections) + ";",
  "export const BOOKS = " + JSON.stringify(BOOKS) + ";",
  "export const BOOKMETA = " + JSON.stringify(BOOKMETA) + ";",
  "",
].join("\n");
await writeFile(join(APP_JS, "data.js"), js, "utf8");
console.log("cards=" + cards.length + " sections=" + sections.length + " parts=" + parts.length + " bytes=" + js.length);
console.log(decks.map((d) => d.title + ":" + d.count).join("  "));
