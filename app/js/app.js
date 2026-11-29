/* 南财保险 435 · 前端逻辑（背诵卡片 + 目录阅读 + 记录） */
import { META, CARDS, SECTIONS, BOOKS, BOOKMETA } from "./data.js";

var KEY = "nufe435.v2";
var FS = [15, 16.5, 18];
var DECK_ORDER = META.decks.map(function (d) { return d.id; });
var DECK = {};
META.decks.forEach(function (d) { DECK[d.id] = d; });
var CARD_BY_ID = {};
CARDS.forEach(function (c) { CARD_BY_ID[c.id] = c; });
var BOOK_IX = {};
BOOKS.forEach(function (b, i) { BOOK_IX[b.id] = i; });

var store = load();

function load() {
  var base = { marks: {}, deck: DECK_ORDER[0], idx: 0, pos: {}, order: "seq", queue: [], theme: "auto", fs: 1, lastSection: 0, updated: 0, bookmarks: {}, notes: {} };
  try {
    var raw = localStorage.getItem(KEY);
    if (!raw) return base;
    var o = JSON.parse(raw);
    var merged = Object.assign(base, o, { marks: o.marks || {}, pos: o.pos || {}, bookmarks: o.bookmarks || {}, notes: o.notes || {} });
    merged.idx = merged.pos[merged.deck] || 0;
    return merged;
  } catch (e) { return base; }
}
function save() {
  store.updated = Date.now();
  store.pos[store.deck] = store.idx;
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
}

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function inline(s) {
  var t = esc(s);
  t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  t = t.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  t = t.replace(/(^|[\s（(])(https?:\/\/[^\s)）]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  return t;
}

/* ---------- 极简 markdown ---------- */
function md(src) {
  var lines = String(src || "").replace(/\r/g, "").split("\n");
  var out = [], i = 0, para = [];
  function flushP() { if (para.length) { out.push("<p>" + para.map(inline).join("<br>") + "</p>"); para = []; } }
  while (i < lines.length) {
    var line = lines[i];
    var m;
    if (!line.trim()) { flushP(); i++; continue; }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { flushP(); out.push("<h" + m[1].length + ">" + inline(m[2]) + "</h" + m[1].length + ">"); i++; continue; }
    if (/^\s*---\s*$/.test(line)) { flushP(); out.push("<hr>"); i++; continue; }
    if (/^\s*>\s?/.test(line)) {
      flushP();
      var q = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
      out.push("<blockquote>" + md(q.join("\n")) + "</blockquote>");
      continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
      flushP();
      var head = splitRow(line), rows = [];
      i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      var h = "<table><thead><tr>" + head.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
      rows.forEach(function (r) { h += "<tr>" + r.map(function (c) { return "<td>" + inline(c) + "</td>"; }).join("") + "</tr>"; });
      out.push(h + "</tbody></table>");
      continue;
    }
    if ((m = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/))) {
      flushP();
      var items = [], baseIndent = m[1].length, ordered = /\d/.test(m[2]);
      var stack = [];
      var openList = function (tag) { out.push("<" + tag + ">"); stack.push(tag); };
      openList(ordered ? "ol" : "ul");
      var level = 0;
      while (i < lines.length) {
        var mm = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        if (!mm) break;
        var lv = Math.min(3, Math.floor((mm[1].length - baseIndent) / 2) + (mm[1].length >= baseIndent ? 0 : 0));
        var text = mm[3];
        var marker = mm[2];
        var isOrdered = /\d/.test(marker);
        if (lv > level) {
          while (level < lv) { out.push(isOrdered ? "<ol>" : "<ul>"); stack.push(isOrdered ? "ol" : "ul"); level++; }
          out.push("<li>" + inline(text) + "</li>");
        } else if (lv < level) {
          while (level > lv) { out.push("</" + stack.pop() + ">"); level--; }
          out.push("<li>" + inline(text) + "</li>");
        } else {
          out.push("<li>" + inline(text) + "</li>");
        }
        i++;
      }
      while (level > 0) { out.push("</" + stack.pop() + ">"); level--; }
      while (stack.length) out.push("</" + stack.pop() + ">");
      continue;
    }
    para.push(line.trim());
    i++;
  }
  flushP();
  return out.join("\n");
}
function splitRow(line) {
  return line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map(function (c) { return c.trim(); });
}

/* ---------- 视图切换 ---------- */
var el = {};
["subtitle","searchBtn","fontBtn","themeBtn","deckRow","studyMeta","studyPos","randomBtn","card","cardTag","cardFreq","cardQ","cardAns","cardDetail",
 "revealBtn","markRow","prevBtn","orderBtn","nextBtn","viewStudy","viewOutline","viewReader","viewRecords","outlineSearch","partList","outlineEmpty",
 "readerBack","readerPos","readerPrev","readerNext","readerBody","recStats","deckStats","weakList","weakCount","exportBtn","importBtn","resetBtn",
 "aboutText","searchSheet","searchInput","searchClose","searchHint","searchResults","importInput","toast","stage",
 "examHome","examSession","examResult","startFull","startQuick","examHistory","examHistoryCount","examTimer","examCount","examSheetBtn","examSubmit","examTag","examPts","examQ","examPrev","examNext","examSheet","scoreNum","resultMeta","resultBody","resultDone",
 "drillBar","drillTitle","drillExit","readerDrill","viewBooks","bookList","bookNote",
 "libHome","libBooks","libNote","libChapters","libBack","libBookName","libChapterList",
 "viewLibrary","viewBookreader","bkBack","bkPos","bkCards","bkPrev","bkNext","bkBody","cardSrcBtn","bmList","bmCount","examPauseBtn","examPause","examResume","examReview","wrongChapters","wrongCount"].forEach(function (id) {
  el[id] = document.getElementById(id);
});
el.viewStudy = document.getElementById("view-study");
el.viewOutline = document.getElementById("view-outline");
el.viewReader = document.getElementById("view-reader");
el.viewRecords = document.getElementById("view-records");
el.viewExam = document.getElementById("view-exam");
el.viewBooks = document.getElementById("view-books");
el.viewLibrary = document.getElementById("view-library");
el.viewBookreader = document.getElementById("view-bookreader");
function el2(name, parent, cls, html) {
  var e = document.createElement(name);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
var view = "study";
function setView(v) {
  view = v;
  el.viewStudy.hidden = v !== "study";
  el.viewOutline.hidden = v !== "outline";
  el.viewReader.hidden = v !== "reader";
  el.viewRecords.hidden = v !== "records";
  el.viewExam.hidden = v !== "exam";
  el.viewBooks.hidden = v !== "books";
  el.viewLibrary.hidden = v !== "library";
  el.viewBookreader.hidden = v !== "bookreader";
  var tabOf = v === "reader" ? "outline" : (v === "bookreader" ? "library" : v);
  document.querySelectorAll(".tab").forEach(function (t) { t.setAttribute("aria-pressed", String(t.dataset.view === tabOf)); });
  if (v === "records") renderRecords();
  if (v === "outline") renderOutline();
  if (v === "exam") renderExam(); else stopExamClock();
  if (v === "books") renderBooks();
  if (v === "library") renderLibrary();
  window.scrollTo(0, 0);
}
document.querySelectorAll(".tab").forEach(function (t) { t.addEventListener("click", function () { setView(t.dataset.view); }); });

/* ---------- 背诵 ---------- */
function deckCards(id) { return CARDS.filter(function (c) { return c.deck === id; }); }
function curDeck() { return DECK[store.deck] ? store.deck : DECK_ORDER[0]; }
function curCards() { return deckCards(curDeck()); }
function activeCards() {
  if (store.custom && store.custom.ids) {
    return store.custom.ids.map(function (id) { return CARD_BY_ID[id]; }).filter(Boolean);
  }
  return curCards();
}
function chapterCards(name) {
  if (!name) return [];
  var exact = CARDS.filter(function (c) { return c.chapter === name; });
  if (exact.length) return exact;
  return CARDS.filter(function (c) { return c.chapter && (c.chapter.indexOf(name) >= 0 || name.indexOf(c.chapter) >= 0); });
}
function chapterDrill(name) {
  var list = chapterCards(name);
  if (!list.length) { toast("本章暂无背诵卡，可读正文"); return; }
  store.custom = { title: name, ids: list.map(function (c) { return c.id; }) };
  store.order = "seq"; store.idx = 0; store.queue = []; save();
  setView("study");
  renderDecks(); renderCard();
  toast("章节练习 · " + name + "：" + list.length + " 张");
}
function exitDrill() {
  if (!store.custom) return;
  store.custom = null; store.idx = 0; store.queue = []; save();
  renderDecks(); renderCard();
}

function renderDecks() {
  el.deckRow.innerHTML = "";
  el.drillBar.hidden = !store.custom;
  if (store.custom) {
    el.drillTitle.textContent = "章节练习 · " + store.custom.title + " · " + store.custom.ids.length + " 张";
  }
  META.decks.forEach(function (d) {
    var list = deckCards(d.id);
    var ok = list.filter(function (c) { var m = store.marks[c.id]; return m && m.v === "ok"; }).length;
    var b = el2("button", el.deckRow, "chip");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-pressed", String(d.id === curDeck()));
    var pct = list.length ? Math.round(ok / list.length * 100) : 0;
    b.innerHTML = "<b>" + esc(d.title) + " · " + list.length + "</b><i>已会 " + ok + " · " + pct + "%</i>";
    b.addEventListener("click", function () {
      if (store.deck === d.id && !store.custom) return;
      store.custom = null;
      store.deck = d.id; store.idx = store.pos[d.id] || 0; store.queue = []; save();
      renderDecks(); renderCard();
    });
  });
}

function queue() {
  if (store.order !== "random") return activeCards();
  var list = activeCards();
  if (!store.queue || !store.queue.length) {
    var ids = list.map(function (c) { return c.id; });
    for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    store.queue = ids; save();
  }
  var q = store.queue.map(function (id) { return CARD_BY_ID[id]; }).filter(Boolean).filter(function (c) { return c.deck === store.deck; });
  return q.length ? q : list;
}
function currentCard() {
  var list = queue();
  if (!list.length) return null;
  if (store.idx < 0) store.idx = 0;
  if (store.idx >= list.length) store.idx = list.length - 1;
  return list[store.idx];
}
var revealed = false;

function renderCard() {
  var c = currentCard();
  revealed = false;
  if (!c) {
    el.cardQ.textContent = "这个题库暂时没有卡片";
    el.cardAns.hidden = true; el.cardDetail.hidden = true;
    el.revealBtn.hidden = true; el.markRow.hidden = true;
    return;
  }
  var d = DECK[c.deck] || { title: c.deck };
  var m = store.marks[c.id];
  el.cardTag.textContent = c.type || "卡片";
  var yrs = c.years && c.years.length ? c.years.join(" / ") : "";
  var bookBadge = c.book ? ((c.book === "sun" ? "孙" : "黄") + "·第" + c.bn + "章") : "";
  el.cardFreq.textContent = yrs || bookBadge;
  el.cardFreq.hidden = !(yrs || bookBadge);
  var srcBi = c.src ? BOOK_IX[c.src.b] : undefined;
  var srcOk = srcBi != null && BOOKS[srcBi] && BOOKS[srcBi].chapters[c.src.ci];
  el.cardSrcBtn.hidden = !srcOk;
  if (srcOk) {
    var pm = String(c.srcText || "").match(/P\d+/);
    el.cardSrcBtn.textContent = "📖 " + (BOOKS[srcBi].name.replace(/（.*?）/g, "").slice(0, 4) + (pm ? " " + pm[0] : "原文"));
    el.cardSrcBtn.onclick = function (e) { e.stopPropagation(); openBookChapter(srcBi, c.src.ci, c.src.si, c.srcQuote); };
  }
  el.cardQ.textContent = c.q;
  var ansHtml = "";
  if (c.answer && c.answer.length) {
    ansHtml += "<ol>" + c.answer.map(function (a) { return "<li>" + inline(a) + "</li>"; }).join("") + "</ol>";
  }
  if (!c.answer || !c.answer.length) {
    if (c.detail) ansHtml += md(c.detail);
  }
  el.cardAns.innerHTML = ansHtml;
  var det = "";
  var extra = "";
  if (c.srcText) extra += "<div class='srcline'>原文出处：" + esc(c.srcText) + "</div>";
  if (c.oldAnswer && c.oldAnswer.length) extra += "<div class='srcline'>资料表述：" + esc(c.oldAnswer.join(" / ")) + "</div>";
  if ((c.detail && c.answer && c.answer.length) || extra) {
    det = "<details" + (c.oldAnswer || !c.detail ? " open" : "") + "><summary>详解 / 原文对照</summary>" + extra + (c.detail ? md(c.detail) : "") + "</details>";
  }
  el.cardDetail.innerHTML = det;
  el.cardAns.hidden = true; el.cardDetail.hidden = true;
  el.revealBtn.hidden = false; el.markRow.hidden = true;
  el.revealBtn.textContent = "看答案";
  el.card.scrollTop = 0;
  el.studyMeta.textContent = store.custom ? ("章节练习 · " + store.custom.title) : (d.title + " · " + (c.chapter || ""));
  el.studyPos.textContent = (store.idx + 1) + " / " + queue().length + (m ? " · " + markText(m.v) : "");
  el.orderBtn.textContent = store.order === "random" ? "随机" : "顺序";
  el.prevBtn.disabled = store.idx <= 0;
  el.nextBtn.disabled = store.idx >= queue().length - 1;
  el.prevBtn.style.opacity = el.prevBtn.disabled ? .4 : 1;
  el.nextBtn.style.opacity = el.nextBtn.disabled ? .4 : 1;
  document.querySelectorAll(".mark").forEach(function (b) { b.dataset.on = m && b.dataset.m === m.v ? "1" : "0"; });
}
function markText(v) { return v === "ok" ? "已会" : (v === "fuzzy" ? "模糊" : "不会"); }

function reveal() {
  if (revealed) return;
  revealed = true;
  el.cardAns.hidden = !el.cardAns.innerHTML;
  el.cardDetail.hidden = !el.cardDetail.innerHTML;
  el.revealBtn.hidden = true;
  el.markRow.hidden = false;
}
el.revealBtn.addEventListener("click", function (e) { e.stopPropagation(); reveal(); });
el.card.addEventListener("click", function (e) { if (!revealed) reveal(); });

function mark(v) {
  var c = currentCard(); if (!c) return;
  store.marks[c.id] = { v: v, t: Date.now() };
  save();
  var list = queue();
  if (store.idx < list.length - 1) { store.idx++; save(); }
  renderCard();
  if (store.idx >= list.length - 1) toast("这一题库已到末尾，可切「随机」继续");
}
el.markRow.addEventListener("click", function (e) {
  var b = e.target.closest(".mark"); if (!b) return;
  mark(b.dataset.m);
});
el.prevBtn.addEventListener("click", function () { if (store.idx > 0) { store.idx--; save(); renderCard(); } });
el.nextBtn.addEventListener("click", function () { if (store.idx < queue().length - 1) { store.idx++; save(); renderCard(); } });
el.orderBtn.addEventListener("click", function () {
  store.order = store.order === "random" ? "seq" : "random";
  store.idx = 0; store.queue = []; save(); renderCard();
});
el.randomBtn.addEventListener("click", function () {
  store.order = "random"; store.queue = []; store.idx = 0; save(); renderCard(); toast("已打乱顺序");
});

/* 左右滑动 */
var tx = 0, ty = 0, tmove = false;
el.stage.addEventListener("touchstart", function (e) { var t = e.touches[0]; tx = t.clientX; ty = t.clientY; tmove = false; }, { passive: true });
el.stage.addEventListener("touchmove", function () { tmove = true; }, { passive: true });
el.stage.addEventListener("touchend", function (e) {
  if (!tmove) return;
  var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
  if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  if (dx < 0 && store.idx < queue().length - 1) { store.idx++; save(); renderCard(); }
  else if (dx > 0 && store.idx > 0) { store.idx--; save(); renderCard(); }
}, { passive: true });

/* ---------- 原文书库（三份 PDF） ---------- */
function renderLibrary() {
  el.libHome.hidden = false;
  el.libChapters.hidden = true;
  el.libBooks.innerHTML = "";
  BOOKS.forEach(function (b, bi) {
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "libbook";
    var roleHtml = b.role ? "<span class='role " + (b.role === "主" ? "main" : "sub") + "'>" + esc(b.role) + "</span>" : "";
    btn.innerHTML = "<div class='lt'><h3>" + esc(b.name) + "</h3>" + roleHtml + "</div>" +
      "<p>" + b.chapters.length + " 章 · 共 " + b.pages + " 页 · " + esc(b.note) + "<br>来源文件：" + esc(b.file) + "</p>";
    btn.addEventListener("click", function () { renderBookChapters(bi); });
    el.libBooks.appendChild(btn);
  });
  if (store.bookPos && BOOKS[store.bookPos.b]) {
    var b0 = BOOKS[store.bookPos.b], c0 = b0.chapters[store.bookPos.c];
    if (c0) {
      var cont = document.createElement("button");
      cont.type = "button"; cont.className = "continue";
      cont.innerHTML = "继续阅读 · " + esc(b0.name) + " · " + esc(c0.label + " " + c0.title) + " <i>上次位置</i>";
      cont.addEventListener("click", function () { openBookChapter(store.bookPos.b, store.bookPos.c); });
      el.libBooks.insertBefore(cont, el.libBooks.firstChild);
    }
  }
  el.libNote.textContent = (META.library && META.library.note) || "";
}
function renderBookChapters(bi) {
  var b = BOOKS[bi];
  el.libHome.hidden = true;
  el.libChapters.hidden = false;
  el.libBookName.textContent = b.name + " · " + b.chapters.length + " 章";
  el.libChapterList.innerHTML = "";
  b.chapters.forEach(function (c, ci) {
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "lib-ch";
    btn.innerHTML = "<span class='lno'>" + esc(c.label) + "</span><span class='lt2'>" + esc(c.title) + "</span><span class='lp'>P" + c.from + (c.to > c.from ? "–P" + c.to : "") + "</span>";
    btn.addEventListener("click", function () { openBookChapter(bi, ci); });
    el.libChapterList.appendChild(btn);
  });
}
function matchBookCards(title) {
  var t = String(title || "").replace(/[（(].*?[)）]/g, "").replace(/[·\s]/g, "");
  if (!t || !META.books) return null;
  for (var i = 0; i < META.books.length; i++) {
    var b = META.books[i];
    for (var j = 0; j < b.chapters.length; j++) {
      var ch = b.chapters[j], ct = ch.title.replace(/\s/g, "");
      if (!ch.count) continue;
      if (t.indexOf(ct) >= 0 || ct.indexOf(t) >= 0) return { book: b, ch: ch };
    }
  }
  return null;
}
function secKey(b, ci, si) { return b + ":" + ci + ":" + si; }
function secCards(b, ci, si) {
  return CARDS.filter(function (c) { return c.src && c.src.b === b && c.src.ci === ci && (si == null || c.src.si === si); });
}
function chapterText(c) { return c.sections.map(function (s) { return s.text; }).join("\n\n"); }
function openBookChapter(bi, ci, focusSi, quote) {
  var b = BOOKS[bi], c = b && b.chapters[ci];
  if (!c) return;
  store.bookPos = { b: bi, c: ci }; save();
  el.bkPos.textContent = b.name + " · " + c.label + " · " + (ci + 1) + "/" + b.chapters.length;
  var src = "<div class='srcline'>来源：《" + esc(b.name) + "》（文件：" + esc(b.file) + "）" + c.label + (c.to > c.from ? " · P" + c.from + "–P" + c.to : " · P" + c.from) + " · " + esc(b.note) + " · 文字由 PDF 提取，仅供私人复习</div>";
  var html = "<h2>" + esc(c.label + " " + c.title) + "</h2>" + src;
  c.sections.forEach(function (sec, si) {
    var key = secKey(bi, ci, si);
    var bm = store.bookmarks[key];
    var note = store.notes[key] || "";
    var secCardsN = secCards(b.id, ci, si).length;
    html += "<div class='bsec' id='bs" + bi + "_" + ci + "_" + si + "'>" +
      "<div class='bsec-h'><b>" + esc(sec.label || "正文") + (sec.title && sec.title !== c.title ? " " + esc(sec.title) : "") + "</b>" +
      "<span class='bp'>P" + sec.from + (sec.to > sec.from ? "–P" + sec.to : "") + " · 本节约 " + secCardsN + " 张卡</span>" +
      "<span class='bsec-btns'>" +
      "<button class='drill' data-act='drill' data-b='" + bi + "' data-c='" + ci + "' data-s='" + si + "' type='button'>背这一节" + (secCardsN ? "(" + secCardsN + ")" : "") + "</button>" +
      "<button data-act='bm' data-b='" + bi + "' data-c='" + ci + "' data-s='" + si + "' class='" + (bm ? "on" : "") + "' type='button'>" + (bm ? "★" : "☆") + "</button>" +
      "<button data-act='note' data-b='" + bi + "' data-c='" + ci + "' data-s='" + si + "' type='button'>笔记</button>" +
      "</span></div>" +
      "<div class='bsec-note'" + (note ? "" : " hidden") + "><textarea data-note='" + key + "' placeholder='写这一节的笔记（保存在本机）…'>" + esc(note) + "</textarea></div>" +
      "<div class='bsec-text'>" + sec.text.split("\n").filter(function (x) { return x.trim(); }).map(function (p) { return "<p" + (quote && p.indexOf(quote.slice(0, 18)) >= 0 ? " class='quote-hl'" : "") + ">" + inline(p) + "</p>"; }).join("") + "</div></div>";
  });
  el.bkBody.innerHTML = html;
  el.bkBody.querySelectorAll(".bsec-btns button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var b2 = Number(btn.dataset.b), c2 = Number(btn.dataset.c), s2 = Number(btn.dataset.s);
      var key = secKey(b2, c2, s2);
      if (btn.dataset.act === "drill") {
        var list = secCards(BOOKS[b2].id, c2, s2);
        if (!list.length) list = secCards(BOOKS[b2].id, c2);
        if (!list.length) { toast("这一节暂时没有对应卡片，可先读原文"); return; }
        store.custom = { title: "原文 · " + BOOKS[b2].name + " " + BOOKS[b2].chapters[c2].label + (BOOKS[b2].chapters[c2].sections[s2].label || ""), ids: list.map(function (x) { return x.id; }) };
        store.order = "seq"; store.idx = 0; store.queue = []; save();
        setView("study"); renderDecks(); renderCard();
        toast("背这一节：" + list.length + " 张");
      } else if (btn.dataset.act === "bm") {
        if (store.bookmarks[key]) { delete store.bookmarks[key]; btn.textContent = "☆"; btn.classList.remove("on"); }
        else { store.bookmarks[key] = { t: Date.now() }; btn.textContent = "★"; btn.classList.add("on"); }
        save();
      } else if (btn.dataset.act === "note") {
        var box = btn.closest(".bsec").querySelector(".bsec-note");
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector("textarea").focus();
      }
    });
  });
  el.bkBody.querySelectorAll("textarea[data-note]").forEach(function (ta) {
    var timer = null;
    ta.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var k = ta.dataset.note;
        if (ta.value.trim()) store.notes[k] = ta.value; else delete store.notes[k];
        save();
      }, 400);
    });
  });
  el.bkPrev.disabled = ci <= 0; el.bkNext.disabled = ci >= b.chapters.length - 1;
  el.bkPrev.style.opacity = el.bkPrev.disabled ? .4 : 1;
  el.bkNext.style.opacity = el.bkNext.disabled ? .4 : 1;
  var m = matchBookCards(c.title);
  el.bkCards.hidden = !m;
  el.bkCards.onclick = function () { if (m) startBookDrill(m.book.id, m.ch.no, m.ch.title); };
  setView("bookreader");
  window.scrollTo(0, 0);
  if (focusSi != null) {
    var target = document.getElementById("bs" + bi + "_" + ci + "_" + focusSi);
    if (target) setTimeout(function () { target.scrollIntoView({ block: "center" }); }, 60);
  }
}
el.libBack.addEventListener("click", function () { renderLibrary(); });
el.bkBack.addEventListener("click", function () { renderBookChapters(store.bookPos ? store.bookPos.b : 0); setView("library"); });
el.bkPrev.addEventListener("click", function () { if (store.bookPos && store.bookPos.c > 0) openBookChapter(store.bookPos.b, store.bookPos.c - 1); });
el.bkNext.addEventListener("click", function () {
  if (!store.bookPos) return;
  var b = BOOKS[store.bookPos.b];
  if (b && store.bookPos.c < b.chapters.length - 1) openBookChapter(store.bookPos.b, store.bookPos.c + 1);
});

/* ---------- 教材（按参考书目） ---------- */
function bookCards(book, no) { return CARDS.filter(function (c) { return c.book === book && c.bn === no; }); }
function startBookDrill(book, no, title) {
  var list = bookCards(book, no);
  if (!list.length) { toast("这一章暂时没有卡片，可先看正文"); return; }
  var short = book === "sun" ? "孙" : "黄";
  store.custom = { title: short + "·第" + no + "章 " + title, ids: list.map(function (c) { return c.id; }) };
  store.order = "seq"; store.idx = 0; store.queue = []; save();
  setView("study"); renderDecks(); renderCard();
  toast("教材章节练习 · " + short + "第" + no + "章 · " + list.length + " 张");
}
function renderBooks() {
  if (!META.books || !META.books.length) return;
  el.bookList.innerHTML = "";
  META.books.forEach(function (b) {
    var box = document.createElement("div");
    box.className = "book";
    var total = b.chapters.reduce(function (s, c) { return s + c.count; }, 0);
    box.innerHTML = "<div class='book-head'><h2>" + esc(b.title) + "</h2><p>" + esc(b.author) + " · " + esc(b.pub) + " · 本章卡片合计 " + total + " 张</p></div>";
    var parts = b.parts || [{ name: "", chs: b.chapters.map(function (c) { return c.no; }) }];
    parts.forEach(function (p) {
      if (p.name) { var ph = document.createElement("div"); ph.className = "book-part"; ph.textContent = p.name; box.appendChild(ph); }
      p.chs.forEach(function (no) {
        var ch = b.chapters.filter(function (c) { return c.no === no; })[0];
        if (!ch) return;
        var ids = bookCards(b.id, no).map(function (c) { return c.id; });
        var ok = ids.filter(function (id) { var m = store.marks[id]; return m && m.v === "ok"; }).length;
        var pct = ids.length ? Math.round(ok / ids.length * 100) : 0;
        var row = document.createElement("button");
        row.type = "button"; row.className = "bch";
        row.innerHTML = "<span class='bno'>" + ch.no + "</span><span class='bt2'>" + esc(ch.title) + "</span>" +
          "<span class='bar'><i style='width:" + pct + "%'></i></span><span class='bc'>" + ids.length + "</span>";
        row.addEventListener("click", function () { startBookDrill(b.id, ch.no, ch.title); });
        box.appendChild(row);
      });
    });
    el.bookList.appendChild(box);
  });
  el.bookNote.textContent = "章名依据：孙祁祥《保险学》（第七版，北大社 2021）六篇二十四章；黄达《金融学（精编版）》（第六版，人大社 2024）四篇十八章。若你手上版次页码不同，按章名对应即可；面试题、行业热点等不归属教材章节的卡片放在各自题库里。";
}

/* ---------- 目录 ---------- */
var partsIndex = [];
function buildParts() {
  var map = new Map();
  SECTIONS.forEach(function (s, i) {
    if (!map.has(s.part)) { map.set(s.part, []); partsIndex.push(s.part); }
    map.get(s.part).push(i);
  });
  return map;
}
var PART_MAP = buildParts();

function renderOutline(q) {
  var query = (q || "").trim().toLowerCase();
  el.partList.innerHTML = "";
  if (!query && store.lastSection > 0 && SECTIONS[store.lastSection]) {
    var cont = document.createElement("button");
    cont.type = "button";
    cont.className = "continue";
    cont.innerHTML = "继续阅读 · " + esc(SECTIONS[store.lastSection].title.replace(/★+/g, "")) + " <i>上次位置</i>";
    cont.addEventListener("click", function () { openSection(store.lastSection); });
    el.partList.appendChild(cont);
  }
  var shown = 0;
  partsIndex.forEach(function (p) {
    var ids = PART_MAP.get(p) || [];
    var secs = ids.map(function (i) { return SECTIONS[i]; }).filter(function (s) {
      return !query || (s.title + " " + s.md).toLowerCase().indexOf(query) >= 0;
    });
    if (!secs.length) return;
    shown += secs.length;
    var det = document.createElement("details");
    det.className = "part";
    if (query) det.open = true;
    var sum = document.createElement("summary");
    sum.textContent = p;
    det.appendChild(sum);
    secs.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "sec";
      b.innerHTML = esc(s.title) + (query ? "<small>命中</small>" : "");
      b.addEventListener("click", function () { openSection(SECTIONS.indexOf(s)); });
      det.appendChild(b);
    });
    el.partList.appendChild(det);
  });
  el.outlineEmpty.hidden = shown > 0;
}
el.outlineSearch.addEventListener("input", function () { renderOutline(el.outlineSearch.value); });

/* ---------- 阅读 ---------- */
var readerIdx = 0;
function openSection(i) {
  if (i < 0 || i >= SECTIONS.length) return;
  readerIdx = i;
  store.lastSection = i; save();
  var s = SECTIONS[i];
  el.readerBody.innerHTML = "<h2>" + inline(s.title.replace(/★+/g, "")) + "</h2>" + md(s.md);
  el.readerPos.textContent = (i + 1) + " / " + SECTIONS.length + " · " + s.part;
  var chName = s.title.replace(/^[0-9.]+\s*/, "").replace(/★+/g, "").trim();
  var chList = chapterCards(chName);
  el.readerDrill.hidden = !chList.length;
  el.readerDrill.textContent = "练本章（" + chList.length + "）";
  el.readerDrill.onclick = function () { chapterDrill(chName); };
  el.readerPrev.disabled = i <= 0; el.readerNext.disabled = i >= SECTIONS.length - 1;
  el.readerPrev.style.opacity = i <= 0 ? .4 : 1; el.readerNext.style.opacity = i >= SECTIONS.length - 1 ? .4 : 1;
  setView("reader");
  window.scrollTo(0, 0);
}
el.readerBack.addEventListener("click", function () { setView("outline"); renderOutline(el.outlineSearch.value); });
el.readerPrev.addEventListener("click", function () { openSection(readerIdx - 1); });
el.readerNext.addEventListener("click", function () { openSection(readerIdx + 1); });

/* ---------- 记录 ---------- */
function statCounts() {
  var total = CARDS.length, ok = 0, fuzzy = 0, bad = 0, today = 0;
  var t0 = new Date(); t0.setHours(0, 0, 0, 0);
  Object.keys(store.marks).forEach(function (id) {
    var m = store.marks[id]; if (!m || !CARD_BY_ID[id]) return;
    if (m.v === "ok") ok++; else if (m.v === "fuzzy") fuzzy++; else if (m.v === "bad") bad++;
    if (m.t && m.t >= t0.getTime()) today++;
  });
  return { total: total, ok: ok, fuzzy: fuzzy, bad: bad, today: today, none: total - ok - fuzzy - bad };
}
function renderRecords() {
  var s = statCounts();
  el.recStats.innerHTML = [
    ["已会", s.ok, "ok"], ["模糊", s.fuzzy, "warn"], ["不会", s.bad, "bad"], ["今日", s.today, ""]
  ].map(function (x) { return "<div class=\"stat " + x[2] + "\"><b>" + x[1] + "</b><i>" + x[0] + "</i></div>"; }).join("");
  el.deckStats.innerHTML = META.decks.map(function (d) {
    var list = deckCards(d.id);
    var ok = list.filter(function (c) { var m = store.marks[c.id]; return m && m.v === "ok"; }).length;
    var pct = list.length ? Math.round(ok / list.length * 100) : 0;
    return "<div class=\"drow\"><span>" + esc(d.title) + "</span><div class=\"bar\"><i style=\"width:" + pct + "%\"></i></div><em>" + ok + "/" + list.length + "</em></div>";
  }).join("");
  var weak = Object.keys(store.marks).map(function (id) { var c = CARD_BY_ID[id]; var m = store.marks[id]; return c && m && m.v !== "ok" ? { c: c, m: m } : null; })
    .filter(Boolean).sort(function (a, b) { return (a.m.t || 0) - (b.m.t || 0); }).slice(0, 80);
  el.weakCount.textContent = "共 " + Object.keys(store.marks).filter(function (id) { var m = store.marks[id]; return m && m.v !== "ok" && CARD_BY_ID[id]; }).length + " 张";
  el.weakList.innerHTML = "";
  if (!weak.length) { el.weakList.innerHTML = "<p class=\"empty\">还没有标记。去「背诵」点不会/模糊，这里会汇总。</p>"; }
  weak.forEach(function (w) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "weak";
    b.innerHTML = "<span class=\"wq\">" + esc(w.c.q) + "</span><span class=\"wm " + w.m.v + "\">" + markText(w.m.v) + "</span>";
    b.addEventListener("click", function () {
      store.deck = w.c.deck; store.order = "seq"; store.idx = deckCards(w.c.deck).indexOf(w.c); save();
      setView("study"); renderDecks(); renderCard(); reveal();
    });
    el.weakList.appendChild(b);
  });
  // 书签与笔记
  var bmRows = [];
  var keys = {};
  Object.keys(store.bookmarks || {}).forEach(function (k) { keys[k] = true; });
  Object.keys(store.notes || {}).forEach(function (k) { keys[k] = true; });
  Object.keys(keys).forEach(function (k) {
    var p = k.split(":"), bi = Number(p[0]), ci = Number(p[1]), si = Number(p[2]);
    var b = BOOKS[bi], c = b && b.chapters[ci], sec = c && c.sections[si];
    if (!sec) return;
    bmRows.push({ k: k, bi: bi, ci: ci, si: si,
      label: b.name + " · " + c.label + (sec.label ? " " + sec.label : "") + (sec.title && sec.title !== c.title ? " " + sec.title : ""),
      note: store.notes[k] || "", bm: !!store.bookmarks[k], t: (store.bookmarks[k] && store.bookmarks[k].t) || 0 });
  });
  bmRows.sort(function (a, b) { return (b.bm - a.bm) || (b.t - a.t); });
  el.bmCount.textContent = bmRows.length ? "共 " + bmRows.length + " 处" : "";
  el.bmList.innerHTML = "";
  if (!bmRows.length) el.bmList.innerHTML = "<p class=\"empty\">还没有书签。读原文时点每节右边的「☆」收藏、「笔记」写备注，这里会汇总。</p>";
  bmRows.slice(0, 30).forEach(function (r) {
    var box = document.createElement("div");
    box.className = "bm-item";
    box.innerHTML = "<span class='bmt'>" + esc(r.label) + (r.note ? " · " + esc(r.note.slice(0, 24)) : "") + "</span><span class='bms'>" + (r.bm ? "★" : "✎") + "</span>";
    var go = document.createElement("button");
    go.type = "button"; go.className = "mini-btn"; go.textContent = "打开";
    go.addEventListener("click", function () { openBookChapter(r.bi, r.ci, r.si); });
    var del = document.createElement("button");
    del.type = "button"; del.className = "bmd"; del.textContent = "删除";
    del.addEventListener("click", function () { delete store.bookmarks[r.k]; delete store.notes[r.k]; save(); renderRecords(); });
    box.appendChild(go); box.appendChild(del);
    el.bmList.appendChild(box);
  });

  var byCh = {}, wrongTotal = 0;
  Object.keys(store.marks).forEach(function (id) {
    var m = store.marks[id], c = CARD_BY_ID[id];
    if (!c || !m || m.v === "ok") return;
    wrongTotal++;
    var o = byCh[c.chapter] || (byCh[c.chapter] = { bad: 0, fuzzy: 0 });
    if (m.v === "bad") o.bad++; else o.fuzzy++;
  });
  el.wrongCount.textContent = wrongTotal ? "共 " + wrongTotal + " 张" : "";
  el.wrongChapters.innerHTML = "";
  var chs = Object.keys(byCh).sort(function (a, b) { return (byCh[b].bad * 2 + byCh[b].fuzzy) - (byCh[a].bad * 2 + byCh[a].fuzzy); }).slice(0, 12);
  if (!chs.length) el.wrongChapters.innerHTML = "<p class=\"empty\">还没有错题。背的时候点「不会/模糊」，模考交卷后自评，这里会自动按章汇总。</p>";
  chs.forEach(function (ch) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "weak";
    b.innerHTML = "<span class=\"wq\">" + esc(ch) + "</span><span class=\"wm bad\">不会 " + byCh[ch].bad + "</span><span class=\"wm fuzzy\">模糊 " + byCh[ch].fuzzy + "</span>";
    b.addEventListener("click", function () { chapterDrill(ch); });
    el.wrongChapters.appendChild(b);
  });
  el.aboutText.innerHTML = "题库 " + META.cardCount + " 张 · 章节 " + META.sectionCount + " 节 · 生成于 " + esc(META.builtAt) + "<br>全部内容离线存在本机，不上传；记录只保存在这台设备的浏览器里。";
}
function exportPayload() {
  return JSON.stringify({ app: "nufe435", version: 2, exportedAt: new Date().toISOString(), marks: store.marks }, null, 1);
}
function importMarks(raw) {
  try {
    var o = JSON.parse(String(raw));
    var marks = o.marks || o;
    var n = 0;
    Object.keys(marks).forEach(function (id) { if (CARD_BY_ID[id] && marks[id] && marks[id].v) { store.marks[id] = marks[id]; n++; } });
    save(); renderDecks(); renderCard(); if (view === "records") renderRecords();
    toast("已导入 " + n + " 条记录");
    return n;
  } catch (e) { toast("导入失败：不是有效的备份文件"); return 0; }
}
function nativeBridge() { return (typeof window.NufeNative !== "undefined") ? window.NufeNative : null; }
el.exportBtn.addEventListener("click", function () {
  var data = exportPayload();
  var nb = nativeBridge();
  if (nb && nb.saveBackup) { nb.saveBackup(data); return; }
  var blob = new Blob([data], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "南财保险435-记录-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  toast("已导出备份");
});
el.importBtn.addEventListener("click", function () {
  var nb = nativeBridge();
  if (nb && nb.pickBackup) { nb.pickBackup(); return; }
  el.importInput.click();
});
el.importInput.addEventListener("change", function () {
  var f = el.importInput.files && el.importInput.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function () { importMarks(String(r.result)); };
  r.readAsText(f);
  el.importInput.value = "";
});

/* Android 外壳调用：导入备份 / 返回键 */
window.__nufeImport = function (raw) { return importMarks(raw); };
window.__nufeBack = function () {
  if (!el.searchSheet.hidden) { closeSearch(); return true; }
  if (view === "bookreader") { setView("library"); if (store.bookPos) renderBookChapters(store.bookPos.b); return true; }
  if (view === "library") {
    if (!el.libChapters.hidden) { renderLibrary(); return true; }
    setView("study"); return true;
  }
  if (view !== "study") { setView("study"); return true; }
  return false;
};
el.resetBtn.addEventListener("click", function () {
  if (!confirm("清空本机所有背诵记录？（卡片内容不受影响）")) return;
  store.marks = {}; save(); renderRecords(); renderDecks(); renderCard(); toast("记录已清空");
});

/* ---------- 搜索 ---------- */
var IDX = CARDS.map(function (c) {
  return (c.q + " " + c.chapter + " " + c.type + " " + (c.answer || []).join(" ") + " " + (c.detail || "") + " " + ((c.years || []).join(" "))).toLowerCase();
});
var SIDX = SECTIONS.map(function (s) { return (s.title + " " + s.part + " " + s.md).toLowerCase(); });
var BIDX = [];
BOOKS.forEach(function (b, bi) {
  b.chapters.forEach(function (c, ci) {
    BIDX.push({ b: bi, c: ci, book: b.name, label: c.label, title: c.title, from: c.from, to: c.to, text: (c.label + " " + c.title + " " + c.text).toLowerCase() });
  });
});
var searchTimer = null;
function openSearch() { el.searchSheet.hidden = false; el.searchInput.value = ""; el.searchResults.innerHTML = ""; el.searchHint.textContent = "输入关键词，回车或停顿后自动搜索"; setTimeout(function () { el.searchInput.focus(); }, 60); }
function closeSearch() { el.searchSheet.hidden = true; }
el.searchBtn.addEventListener("click", openSearch);
el.searchClose.addEventListener("click", closeSearch);
el.searchSheet.addEventListener("click", function (e) { if (e.target === el.searchSheet) closeSearch(); });
el.searchInput.addEventListener("input", function () {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () { doSearch(el.searchInput.value); }, 140);
});
el.searchInput.addEventListener("keydown", function (e) { if (e.key === "Enter") doSearch(el.searchInput.value); });
function hl(text, q) {
  var t = esc(text);
  if (!q) return t;
  try { return t.replace(new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>"); }
  catch (e) { return t; }
}
function doSearch(raw) {
  var q = String(raw || "").trim().toLowerCase();
  if (!q) { el.searchResults.innerHTML = ""; el.searchHint.textContent = "输入关键词，回车或停顿后自动搜索"; return; }
  var hits = [];
  for (var i = 0; i < IDX.length; i++) {
    if (IDX[i].indexOf(q) >= 0) hits.push(CARDS[i]);
    if (hits.length >= 40) break;
  }
  var shits = [];
  for (var j = 0; j < SIDX.length; j++) { if (SIDX[j].indexOf(q) >= 0) shits.push(SECTIONS[j]); if (shits.length >= 12) break; }
  var bhits = [];
  for (var k = 0; k < BIDX.length; k++) { if (BIDX[k].text.indexOf(q) >= 0) bhits.push(BIDX[k]); if (bhits.length >= 15) break; }
  el.searchHint.textContent = "卡片 " + hits.length + " · 章节 " + shits.length + " · 原文 " + bhits.length + (hits.length >= 40 ? "（卡片只显示前 40）" : "");
  el.searchResults.innerHTML = "";
  shits.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "sr";
    b.innerHTML = "<b>" + hl(s.title, q) + "</b><i>章节 · " + esc(s.part) + "</i>";
    b.addEventListener("click", function () { closeSearch(); openSection(SECTIONS.indexOf(s)); });
    el.searchResults.appendChild(b);
  });
  bhits.forEach(function (it) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "sr";
    b.innerHTML = "<b>" + hl(it.label + " " + it.title, q) + "</b><i>原文 · " + esc(it.book) + " · P" + it.from + (it.to > it.from ? "–P" + it.to : "") + "</i>";
    b.addEventListener("click", function () { closeSearch(); openBookChapter(it.b, it.c); });
    el.searchResults.appendChild(b);
  });
  hits.forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "sr";
    b.innerHTML = "<b>" + hl(c.q, q) + "</b><i>" + esc((DECK[c.deck] || {}).title || "") + " · " + esc(c.chapter) + "</i>";
    b.addEventListener("click", function () {
      closeSearch();
      store.deck = c.deck; store.order = "seq"; store.idx = deckCards(c.deck).indexOf(c); save();
      setView("study"); renderDecks(); renderCard(); reveal();
    });
    el.searchResults.appendChild(b);
  });
  if (!shits.length && !hits.length) {
    el.searchResults.innerHTML = "<p class=\"empty\">没有找到「" + esc(raw) + "」。试试更短的关键词（如「告知」「乘数」「2021」）。</p>";
  }
}

/* ---------- 模拟考试 ---------- */
var EXAM_DEFS = {
  full: { name: "全真模拟", minutes: 180, parts: [
    { deck: "mingci", n: 5, pts: 4, ratio: { bao: 3, jin: 2 } },
    { deck: "jianda", n: 5, pts: 6, ratio: { bao: 3, jin: 2 } },
    { deck: "anli", n: 3, pts: 10, ratio: { bao: 2, jin: 1 } },
    { deck: "jisuan", n: 4, pts: 10, ratio: { bao: 2, jin: 2 } },
    { deck: "lunshu", n: 3, pts: 10, ratio: { bao: 2, jin: 1 } }
  ] },
  quick: { name: "快速自测", minutes: 40, parts: [
    { deck: "mingci", n: 3, pts: 4 },
    { deck: "jianda", n: 3, pts: 6 },
    { deck: "jisuan", n: 2, pts: 10 },
    { deck: "lunshu", n: 2, pts: 10 }
  ] }
};
var examClock = null;

function cardWeight(c) {
  var m = store.marks[c.id];
  if (!m) return 3;
  if (m.v === "bad") return 6;
  if (m.v === "fuzzy") return 4;
  return 1;
}
function pickFrom(pool, n) {
  var arr = pool.slice(), out = [];
  while (out.length < n && arr.length) {
    var total = 0, i;
    for (i = 0; i < arr.length; i++) total += cardWeight(arr[i]);
    var r = Math.random() * total, idx = arr.length - 1;
    for (i = 0; i < arr.length; i++) { r -= cardWeight(arr[i]); if (r <= 0) { idx = i; break; } }
    out.push(arr.splice(idx, 1)[0]);
  }
  return out;
}
function buildPaper(kind) {
  var def = EXAM_DEFS[kind], items = [], no = 0;
  def.parts.forEach(function (p) {
    var pool = CARDS.filter(function (c) { return c.deck === p.deck; });
    var chosen = [];
    if (p.ratio) {
      chosen = pickFrom(pool.filter(function (c) { return c.area !== "jin"; }), p.ratio.bao || 0)
        .concat(pickFrom(pool.filter(function (c) { return c.area === "jin"; }), p.ratio.jin || 0));
      if (chosen.length < p.n) {
        chosen = chosen.concat(pickFrom(pool.filter(function (c) { return chosen.indexOf(c) < 0; }), p.n - chosen.length));
      }
    } else {
      chosen = pickFrom(pool, p.n);
    }
    chosen.forEach(function (c) { no++; items.push({ id: c.id, points: p.pts, no: no }); });
  });
  return { kind: kind, name: def.name, minutes: def.minutes, total: items.reduce(function (s, x) { return s + x.points; }, 0),
    items: items, startedAt: Date.now(), idx: 0, marks: {}, submitted: false, finishedAt: 0 };
}
function paperCards(paper) {
  return paper.items.map(function (it) {
    var c = CARD_BY_ID[it.id] || { q: "（卡片已删除）", answer: [], detail: "" };
    return { it: it, c: c };
  });
}
function scoreOf(paper) {
  var s = 0;
  paper.items.forEach(function (it) {
    var m = paper.marks[it.id];
    if (m === "ok") s += it.points;
    else if (m === "fuzzy") s += it.points * 0.6;
  });
  var total = paper.total || 150;
  return { score: Math.round(s), total: total };
}
function showExamPanel(which) {
  el.examHome.hidden = which !== "home";
  el.examSession.hidden = which !== "session";
  el.examResult.hidden = which !== "result";
}
function stopExamClock() { if (examClock) { clearInterval(examClock); examClock = null; } }
function fmtClock(sec) {
  sec = Math.max(0, sec);
  var m = Math.floor(sec / 60), s = sec % 60;
  return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}
function isPaused(p) { return !!(p && p.pauseStart); }
function elapsedMs(p) {
  var end = p.pauseStart ? p.pauseStart : Date.now();
  return end - p.startedAt - (p.pausedMs || 0);
}
function remainingSec(paper) {
  return paper.minutes * 60 - Math.floor(elapsedMs(paper) / 1000);
}
function startExamClock() {
  stopExamClock();
  if (!store.exam || store.exam.submitted || isPaused(store.exam)) return;
  tickExam();
  examClock = setInterval(tickExam, 1000);
}
function tickExam() {
  if (!store.exam || store.exam.submitted || isPaused(store.exam) || view !== "exam" || el.examSession.hidden) return;
  var left = remainingSec(store.exam);
  el.examTimer.textContent = fmtClock(left);
  el.examTimer.classList.toggle("low", left <= 300);
  if (left <= 0) submitExam(true);
}
function renderExam() {
  if (store.exam && !store.exam.submitted) {
    showExamPanel("session");
    renderExamQuestion();
    startExamClock();
  } else {
    stopExamClock();
    showExamPanel("home");
    renderExamHistory();
  }
}
function startExam(kind) {
  if (store.exam && !store.exam.submitted && !confirm("已有未交卷的试卷，重新开始会丢弃它。继续？")) return;
  store.exam = buildPaper(kind);
  save();
  showExamPanel("session");
  renderExamQuestion();
  startExamClock();
}
function renderExamQuestion() {
  var p = store.exam;
  if (!p || p.submitted) return;
  var list = paperCards(p);
  if (p.idx < 0) p.idx = 0;
  if (p.idx >= list.length) p.idx = list.length - 1;
  var cur = list[p.idx];
  el.examTag.textContent = (cur.c.type || "题") + " · " + (cur.c.chapter || "");
  el.examPts.textContent = cur.it.points + " 分 · 第 " + cur.it.no + " 题";
  el.examQ.textContent = cur.c.q;
  el.examCount.textContent = (p.idx + 1) + " / " + list.length;
  el.examPrev.disabled = p.idx <= 0;
  el.examNext.disabled = p.idx >= list.length - 1;
  el.examPrev.style.opacity = el.examPrev.disabled ? .4 : 1;
  el.examNext.style.opacity = el.examNext.disabled ? .4 : 1;
  el.examTimer.textContent = fmtClock(remainingSec(p));
  var paused = isPaused(p);
  el.examPause.hidden = !paused;
  el.examPauseBtn.textContent = paused ? "继续" : "暂停";
  if (paused) stopExamClock();
  if (!el.examSheet.hidden) renderExamSheet();
}
function renderExamSheet() {
  var p = store.exam;
  if (!p) return;
  el.examSheet.innerHTML = "";
  p.items.forEach(function (it, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = String(i + 1);
    b.className = i === p.idx ? "cur" : (p.marks[it.id] ? "done" : "");
    b.addEventListener("click", function () { p.idx = i; save(); renderExamQuestion(); });
    el.examSheet.appendChild(b);
  });
}
function submitExam(auto) {
  var p = store.exam;
  if (!p || p.submitted) return;
  if (!auto && !confirm("确认交卷？交卷后逐题对答案并自评。")) return;
  p.submitted = true;
  p.finishedAt = Date.now();
  stopExamClock();
  var s = scoreOf(p);
  var usedSec = Math.floor(elapsedMs(p) / 1000);
  p.pauseStart = 0; p.pausedMs = p.pausedMs || 0;
  var rec = { id: "e" + p.startedAt, kind: p.kind, name: p.name, at: p.startedAt, usedSec: usedSec,
    total: p.total, score: s.score, items: p.items, marks: p.marks };
  store.exams = store.exams || [];
  store.exams.unshift(rec);
  store.exams = store.exams.slice(0, 30);
  store.lastExamId = rec.id;
  save();
  renderExamResult();
  if (auto) toast("时间到，已自动交卷");
}
function renderExamResult() {
  var rec = (store.exams || []).filter(function (e) { return e.id === store.lastExamId; })[0] || (store.exams || [])[0];
  if (!rec) { renderExam(); return; }
  showExamPanel("result");
  var s = scoreOf({ items: rec.items, marks: rec.marks, total: rec.total });
  el.scoreNum.textContent = s.score;
  el.resultMeta.innerHTML = esc(rec.name) + " · " + new Date(rec.at).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) +
    "<br>用时 " + fmtClock(rec.usedSec) + " · " + rec.items.length + " 题 · 满分 " + rec.total;
  renderReview(rec);
  el.resultBody.innerHTML = "";
  rec.items.forEach(function (it) {
    var c = CARD_BY_ID[it.id] || { q: "（卡片已删除）", answer: [], detail: "", type: "", chapter: "" };
    var box = document.createElement("div");
    box.className = "rq";
    var ansHtml = "";
    if (c.answer && c.answer.length) ansHtml = "<ol>" + c.answer.map(function (a) { return "<li>" + inline(a) + "</li>"; }).join("") + "</ol>";
    else if (c.detail) ansHtml = md(c.detail);
    box.innerHTML = "<div class='rq-head'><b>" + it.no + "</b>" + esc(c.type || "") + " · " + esc(c.chapter || "") + " · " + it.points + " 分</div>" +
      "<div class='rq-q'>" + esc(c.q) + "</div>" +
      "<div class='rq-ans'>" + ansHtml + (c.answer && c.answer.length && c.detail ? "<details class='detail'><summary>详解</summary>" + md(c.detail) + "</details>" : "") + "</div>" +
      "<div class='rq-marks'><button data-m='bad' class='bad' type='button'>不会</button><button data-m='fuzzy' class='fuzzy' type='button'>模糊</button><button data-m='ok' class='ok' type='button'>会了</button></div>";
    box.querySelectorAll(".rq-marks button").forEach(function (b) {
      if (rec.marks[it.id] === b.dataset.m) b.dataset.on = "1";
      b.addEventListener("click", function () {
        rec.marks[it.id] = b.dataset.m;
        store.marks[it.id] = { v: b.dataset.m, t: Date.now() };
        var now = scoreOf({ items: rec.items, marks: rec.marks, total: rec.total });
        rec.score = now.score;
        el.scoreNum.textContent = now.score;
        box.querySelectorAll(".rq-marks button").forEach(function (x) { x.dataset.on = x.dataset.m === b.dataset.m ? "1" : "0"; });
        renderReview(rec);
        save(); renderDecks();
      });
    });
    el.resultBody.appendChild(box);
  });
}
function renderReview(rec) {
  if (!rec || !rec.items || !rec.items.length) { el.examReview.hidden = true; return; }
  var byCh = {};
  rec.items.forEach(function (it) {
    var c = CARD_BY_ID[it.id];
    var ch = c && c.chapter ? c.chapter : "其他";
    var o = byCh[ch] || (byCh[ch] = { n: 0, pts: 0, got: 0 });
    o.n++; o.pts += it.points;
    var m = rec.marks[it.id];
    o.got += m === "ok" ? it.points : (m === "fuzzy" ? it.points * 0.6 : 0);
  });
  var rows = Object.keys(byCh).map(function (k) {
    return { ch: k, n: byCh[k].n, pts: byCh[k].pts, got: byCh[k].got, rate: byCh[k].pts ? byCh[k].got / byCh[k].pts : 0 };
  }).sort(function (a, b) { return a.rate - b.rate; });
  var weak = rows.filter(function (r) { return r.rate < 0.9; }).slice(0, 3).map(function (r) { return r.ch; });
  var html = "<h3>复盘：按章节得分率</h3>";
  rows.slice(0, 8).forEach(function (r) {
    var pct = Math.round(r.rate * 100);
    var cnt = chapterCards(r.ch).length;
    html += "<div class='rev-row'><span class='rn'>" + esc(r.ch) + "</span><div class='bar'><i class='" + (pct < 60 ? "low" : "") + "' style='width:" + pct + "%'></i></div><em>" + pct + "%</em>" +
      (cnt ? "<button data-ch='" + esc(r.ch) + "' type='button'>练</button>" : "") + "</div>";
  });
  if (weak.length) html += "<p class='rev-tip'>最该补的 " + weak.length + " 块：" + esc(weak.join(" / ")) + "</p>";
  else if (rows.length) html += "<p class='rev-tip'>这份卷子得分率不错，保持！可以把「公式速记」再过一遍。</p>";
  el.examReview.innerHTML = html;
  el.examReview.hidden = false;
  el.examReview.querySelectorAll("button[data-ch]").forEach(function (b) {
    b.addEventListener("click", function () { chapterDrill(b.dataset.ch); });
  });
}
function renderExamHistory() {
  var list = store.exams || [];
  el.examHistoryCount.textContent = list.length ? "共 " + list.length + " 次" : "";
  el.examHistory.innerHTML = "";
  if (!list.length) { el.examHistory.innerHTML = "<p class='empty'>还没有做过试卷。点上面的按钮开始第一套。</p>"; return; }
  list.forEach(function (rec) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "exrow";
    b.innerHTML = "<b>" + rec.score + "</b><span>" + esc(rec.name) + " · " + rec.items.length + " 题</span><i>" +
      new Date(rec.at).toLocaleDateString("zh-CN") + "</i>";
    b.addEventListener("click", function () { store.lastExamId = rec.id; save(); renderExamResult(); });
    el.examHistory.appendChild(b);
  });
}
function toggleExamPause() {
  var p = store.exam;
  if (!p || p.submitted) return;
  if (isPaused(p)) {
    p.pausedMs = (p.pausedMs || 0) + (Date.now() - p.pauseStart);
    p.pauseStart = 0;
    save();
    el.examPause.hidden = true;
    renderExamQuestion();
    startExamClock();
    toast("继续考试");
  } else {
    p.pauseStart = Date.now();
    save();
    stopExamClock();
    renderExamQuestion();
    el.examPause.hidden = false;
    toast("已暂停，计时停止");
  }
}
el.examPauseBtn.addEventListener("click", toggleExamPause);
el.examResume.addEventListener("click", toggleExamPause);
el.drillExit.addEventListener("click", exitDrill);
el.startFull.addEventListener("click", function () { startExam("full"); });
el.startQuick.addEventListener("click", function () { startExam("quick"); });
el.examPrev.addEventListener("click", function () { if (store.exam && store.exam.idx > 0) { store.exam.idx--; save(); renderExamQuestion(); } });
el.examNext.addEventListener("click", function () { var n = store.exam ? store.exam.items.length : 0; if (store.exam && store.exam.idx < n - 1) { store.exam.idx++; save(); renderExamQuestion(); } });
el.examSubmit.addEventListener("click", function () { submitExam(false); });
el.examSheetBtn.addEventListener("click", function () { el.examSheet.hidden = !el.examSheet.hidden; if (!el.examSheet.hidden) renderExamSheet(); });
el.resultDone.addEventListener("click", function () { store.exam = null; save(); renderExam(); });

/* ---------- 设置：字号/主题 ---------- */
function applyFs() { document.documentElement.style.setProperty("--fs", FS[store.fs] + "px"); }
function applyTheme() { document.documentElement.setAttribute("data-theme", store.theme); }
el.fontBtn.addEventListener("click", function () {
  store.fs = (store.fs + 1) % 3; save(); applyFs();
  toast(["小字", "标准", "大字"][store.fs]);
});
el.themeBtn.addEventListener("click", function () {
  var order = ["auto", "light", "dark"];
  store.theme = order[(order.indexOf(store.theme) + 1) % 3]; save(); applyTheme();
  toast(store.theme === "auto" ? "跟随系统" : (store.theme === "light" ? "浅色" : "深色"));
});

/* ---------- toast ---------- */
var toastTimer = null;
function toast(msg) {
  el.toast.textContent = msg; el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.toast.hidden = true; }, 1600);
}

/* ---------- 键盘（桌面调试） ---------- */
document.addEventListener("keydown", function (e) {
  if (el.searchSheet.hidden === false) { if (e.key === "Escape") closeSearch(); return; }
  if (view === "exam") {
    var inSession = !el.examSession.hidden;
    if (inSession) {
      if (e.key === "ArrowRight") el.examNext.click();
      if (e.key === "ArrowLeft") el.examPrev.click();
    }
    return;
  }
  if (view !== "study") return;
  if (e.key === "ArrowRight") el.nextBtn.click();
  if (e.key === "ArrowLeft") el.prevBtn.click();
  if (e.key === " ") { e.preventDefault(); reveal(); }
});

/* ---------- SW ---------- */
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && document.querySelector('link[rel="manifest"]')) {
  navigator.serviceWorker.register("./sw.js").catch(function () {});
}

/* ---------- 启动 ---------- */
applyFs(); applyTheme();
el.subtitle.textContent = META.subtitle;
renderDecks();
renderCard();
if (store.lastSection > 0 && store.lastSection < SECTIONS.length) {
  // 记住上次读到哪一节，仅在目录里高亮
}
