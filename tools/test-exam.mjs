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
await page.click('.tab[data-view="exam"]');
await new Promise((r) => setTimeout(r, 500));
const home = await page.evaluate(() => ({ home: !document.getElementById("examHome").hidden, full: !!document.getElementById("startFull"), hist: document.querySelectorAll(".exrow").length }));
await page.screenshot({ path: OUT + "/40-exam-home.png" });
await page.click("#startFull");
await new Promise((r) => setTimeout(r, 600));
const session = await page.evaluate(() => ({
  session: !document.getElementById("examSession").hidden,
  timer: document.getElementById("examTimer").textContent,
  count: document.getElementById("examCount").textContent,
  q: document.getElementById("examQ").textContent,
  pts: document.getElementById("examPts").textContent,
}));
await page.screenshot({ path: OUT + "/41-exam-session.png" });
for (let i = 0; i < 3; i++) { await page.click("#examNext"); await new Promise((r) => setTimeout(r, 150)); }
await page.click("#examSheetBtn");
await new Promise((r) => setTimeout(r, 300));
const sheet = await page.evaluate(() => ({ grid: document.querySelectorAll(".sheet-grid button").length, cur: document.querySelectorAll(".sheet-grid button.cur").length }));
await page.screenshot({ path: OUT + "/42-exam-sheet.png" });
await page.click("#examSubmit");
await new Promise((r) => setTimeout(r, 700));
const result0 = await page.evaluate(() => ({ result: !document.getElementById("examResult").hidden, score: document.getElementById("scoreNum").textContent, rows: document.querySelectorAll(".rq").length }));
// 自评前 3 题：会 / 模糊 / 不会
await page.evaluate(() => { const boxes = document.querySelectorAll(".rq"); boxes[0].querySelector('button[data-m="ok"]').click(); boxes[1].querySelector('button[data-m="fuzzy"]').click(); boxes[2].querySelector('button[data-m="bad"]').click(); });
await new Promise((r) => setTimeout(r, 400));
const result1 = await page.evaluate(() => ({ score: document.getElementById("scoreNum").textContent, marks: document.querySelectorAll(".rq-marks button[data-on='1']").length }));
await page.screenshot({ path: OUT + "/43-exam-result.png" });
await page.click("#resultDone");
await new Promise((r) => setTimeout(r, 400));
const hist1 = await page.evaluate(() => ({ rows: document.querySelectorAll(".exrow").length, firstScore: (document.querySelector(".exrow b") || {}).textContent }));
await page.reload({ waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 700));
await page.click('.tab[data-view="exam"]');
await new Promise((r) => setTimeout(r, 400));
const hist2 = await page.evaluate(() => ({ rows: document.querySelectorAll(".exrow").length, label: (document.querySelector(".exrow") || {}).textContent }));
await page.screenshot({ path: OUT + "/44-exam-history.png" });
console.log(JSON.stringify({ home, session, sheet, result0, result1, hist1, hist2, errs: errs.slice(0, 6) }, null, 1));
await browser.close();
