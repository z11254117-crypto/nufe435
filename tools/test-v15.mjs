import { createRequire } from "module";
const require = createRequire("E:/DSH-home/profiles/desktop/node_modules/");
const puppeteer = require("puppeteer-core");
const OUT = "E:/xin/dshwork/nufe-insurance/app/.shots";
const browser = await puppeteer.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });
page.on("dialog", (d) => d.accept());
await page.goto("http://127.0.0.1:8792/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 800));
const decks = await page.evaluate(() => ({ chips: [...document.querySelectorAll(".chip b")].map((x) => x.textContent) }));
// 名解卡：原文按钮 + 原文出处
const card = await page.evaluate(() => ({ q: document.getElementById("cardQ").textContent, srcBtn: !document.getElementById("cardSrcBtn").hidden, srcText: document.getElementById("cardSrcBtn").textContent }));
await page.evaluate(() => document.getElementById("revealBtn").click());
await new Promise((r) => setTimeout(r, 300));
const detail = await page.evaluate(() => { const d = document.querySelector("#cardDetail details"); return d ? { open: d.open, text: d.textContent.slice(0, 120) } : null; });
await page.screenshot({ path: OUT + "/95-card-src.png" });
// 点原文按钮 → 跳到书里对应节
await page.evaluate(() => document.getElementById("cardSrcBtn").click());
await new Promise((r) => setTimeout(r, 700));
const jump = await page.evaluate(() => ({ view: !document.getElementById("view-bookreader").hidden, title: (document.querySelector("#bkBody h2") || {}).textContent, secs: document.querySelectorAll(".bsec").length, hl: document.querySelectorAll(".quote-hl").length }));
await page.screenshot({ path: OUT + "/96-jump.png" });
// 背这一节
const drill = await page.evaluate(() => { const b = document.querySelector(".bsec-btns button.drill"); b.click(); return true; });
await new Promise((r) => setTimeout(r, 500));
const drillRes = await page.evaluate(() => ({ bar: !document.getElementById("drillBar").hidden, title: document.getElementById("drillTitle").textContent }));
// 书签 + 笔记
await page.evaluate(() => document.querySelector('.tab[data-view="library"]').click());
await new Promise((r) => setTimeout(r, 400));
await page.evaluate(() => document.querySelectorAll(".libbook")[2].click());
await new Promise((r) => setTimeout(r, 300));
await page.evaluate(() => document.querySelectorAll(".lib-ch")[1].click());
await new Promise((r) => setTimeout(r, 500));
const secs = await page.evaluate(() => document.querySelectorAll(".bsec").length);
await page.evaluate(() => { document.querySelector(".bsec-btns button[data-act='bm']").click(); document.querySelector(".bsec-btns button[data-act='note']").click(); });
await new Promise((r) => setTimeout(r, 300));
await page.type(".bsec-note textarea", "这节要背：风险的三个特征");
await new Promise((r) => setTimeout(r, 700));
const saved = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("nufe435.v2")); return { bm: Object.keys(s.bookmarks || {}).length, notes: Object.values(s.notes || {})[0] }; });
await page.evaluate(() => document.querySelector('.tab[data-view="records"]').click());
await new Promise((r) => setTimeout(r, 500));
const rec = await page.evaluate(() => ({ bmCount: document.getElementById("bmCount").textContent, items: document.querySelectorAll("#bmList .bm-item").length, text: (document.querySelector("#bmList .bmt") || {}).textContent }));
await page.screenshot({ path: OUT + "/97-bookmarks.png" });
console.log(JSON.stringify({ decks, card, detail, jump, drillRes, secs, saved, rec, errs: errs.slice(0, 5) }, null, 1));
await browser.close();
