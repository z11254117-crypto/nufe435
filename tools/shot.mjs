import { createRequire } from "module";
const require = createRequire("E:/DSH-home/profiles/desktop/node_modules/");
const puppeteer = require("puppeteer-core");
const OUT = "E:/xin/dshwork/nufe-insurance/app/.shots";
const browser = await puppeteer.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on("pageerror", (e) => errs.push("pageerror: " + String(e)));
page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text().slice(0, 200)); });
const log = {};
async function step(name, fn) { try { log[name] = await fn(); } catch (e) { log[name] = "ERR " + String(e.message).slice(0, 120); } }
await page.goto("http://127.0.0.1:8792/", { waitUntil: "networkidle0", timeout: 8000 });
await new Promise((r) => setTimeout(r, 800));
await step("init", () => page.evaluate(() => ({
  title: document.title, chips: document.querySelectorAll(".chip").length,
  q: (document.getElementById("cardQ") || {}).textContent,
  pos: (document.getElementById("studyPos") || {}).textContent,
  tag: (document.getElementById("cardTag") || {}).textContent,
  meta: (document.getElementById("studyMeta") || {}).textContent,
  deckRows: document.querySelectorAll(".chip[aria-pressed=true]").length,
})));
await page.screenshot({ path: OUT + "/01-study.png" });
await step("reveal", async () => { await page.click("#revealBtn"); await new Promise((r) => setTimeout(r, 300)); return page.evaluate(() => ({
  ans: !document.getElementById("cardAns").hidden, lis: document.querySelectorAll("#cardAns li").length,
  marks: !document.getElementById("markRow").hidden, detail: document.querySelectorAll(".detail").length })); });
await page.screenshot({ path: OUT + "/02-answer.png" });
await step("mark", async () => { await page.click('.mark[data-m="fuzzy"]'); await new Promise((r) => setTimeout(r, 300)); return page.evaluate(() => ({ pos: (document.getElementById("studyPos") || {}).textContent })); });
await step("outlineClick", async () => { await page.click('.tab[data-view="outline"]'); await new Promise((r) => setTimeout(r, 500)); return page.evaluate(() => ({
  hidden: document.getElementById("view-outline").hidden, parts: document.querySelectorAll(".part").length, secs: document.querySelectorAll(".part .sec").length,
  html: document.getElementById("partList").innerHTML.slice(0, 120) })); });
await page.screenshot({ path: OUT + "/03-outline.png" });
await step("openSection", async () => {
  await page.evaluate(() => { const p = document.querySelectorAll(".part")[0]; if (!p) throw new Error("no part"); p.open = true; const s = p.querySelector(".sec"); if (!s) throw new Error("no sec"); s.click(); });
  await new Promise((r) => setTimeout(r, 500));
  return page.evaluate(() => ({ reader: !document.getElementById("view-reader").hidden, h: (document.querySelector("#readerBody h2") || {}).textContent, len: document.getElementById("readerBody").textContent.length })); });
await page.screenshot({ path: OUT + "/04-reader.png" });
await step("records", async () => { await page.click('.tab[data-view="records"]'); await new Promise((r) => setTimeout(r, 400)); return page.evaluate(() => ({
  stats: document.querySelectorAll(".stat").length, rows: document.querySelectorAll(".drow").length, weak: document.querySelectorAll(".weak").length,
  text: (document.getElementById("recStats") || {}).textContent })); });
await page.screenshot({ path: OUT + "/05-records.png" });
await step("search", async () => { await page.click("#searchBtn"); await new Promise((r) => setTimeout(r, 300)); await page.type("#searchInput", "保险利益"); await new Promise((r) => setTimeout(r, 600)); return page.evaluate(() => ({
  hint: (document.getElementById("searchHint") || {}).textContent, results: document.querySelectorAll(".sr").length })); });
await page.screenshot({ path: OUT + "/06-search.png" });
await step("dark", async () => { await page.click("#searchClose"); await page.evaluate(() => { document.documentElement.setAttribute("data-theme", "dark"); }); await new Promise((r) => setTimeout(r, 300)); return page.evaluate(() => getComputedStyle(document.body).backgroundColor); });
await page.screenshot({ path: OUT + "/07-dark.png" });
console.log(JSON.stringify({ log, errs: errs.slice(0, 10) }, null, 1));
await browser.close();
