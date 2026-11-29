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
await new Promise((r) => setTimeout(r, 700));
const tabs = await page.evaluate(() => ({ tabs: document.querySelectorAll(".tab").length, labels: [...document.querySelectorAll(".tab span")].map((x) => x.textContent) }));
await page.evaluate(() => document.querySelector('.tab[data-view="books"]').click());
await new Promise((r) => setTimeout(r, 500));
const books = await page.evaluate(() => ({ books: document.querySelectorAll(".book").length, chapters: document.querySelectorAll(".bch").length, head: (document.querySelector(".book-head h2") || {}).textContent }));
await page.screenshot({ path: OUT + "/80-books.png" });
// 点孙第3章（保险合同）
await page.evaluate(() => { const rows = [...document.querySelectorAll(".bch")]; const r = rows.find((x) => x.textContent.indexOf("保险合同") >= 0); r.click(); });
await new Promise((r) => setTimeout(r, 500));
const drill = await page.evaluate(() => ({ bar: !document.getElementById("drillBar").hidden, title: document.getElementById("drillTitle").textContent, meta: document.getElementById("studyMeta").textContent, badge: document.getElementById("cardFreq").textContent, pos: document.getElementById("studyPos").textContent }));
await page.screenshot({ path: OUT + "/81-book-drill.png" });
// 滚到底看黄书
await page.evaluate(() => document.querySelector('.tab[data-view="books"]').click());
await new Promise((r) => setTimeout(r, 300));
const huang = await page.evaluate(() => { const b = document.querySelectorAll(".book")[1]; return { title: b.querySelector("h2").textContent, first: b.querySelector(".bch").textContent }; });
console.log(JSON.stringify({ tabs, books, drill, huang, errs: errs.slice(0, 5) }, null, 1));
await browser.close();
