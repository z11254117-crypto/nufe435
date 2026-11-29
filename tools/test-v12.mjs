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
const log = {};
const step = async (name, fn) => { try { log[name] = await fn(); } catch (e) { log[name] = "ERR " + String(e.message).slice(0, 150); } };
await page.goto("http://127.0.0.1:8792/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 700));
await step("chips", () => page.evaluate(() => ({ n: document.querySelectorAll(".chip").length, titles: [...document.querySelectorAll(".chip b")].map((x) => x.textContent) })));
// 公式速记
await step("formula", async () => { await page.evaluate(() => { [...document.querySelectorAll(".chip")].find((x) => x.textContent.indexOf("公式速记") === 0).click(); }); await new Promise((r) => setTimeout(r, 350)); return page.evaluate(() => ({ q: document.getElementById("cardQ").textContent, meta: document.getElementById("studyMeta").textContent, pos: document.getElementById("studyPos").textContent })); });
await page.screenshot({ path: OUT + "/60-formula.png" });
// 目录 → 打开一节 → 练本章
await step("drill", async () => {
  await page.evaluate(() => document.querySelector('.tab[data-view="outline"]').click());
  await new Promise((r) => setTimeout(r, 400));
  await page.evaluate(() => { const p = [...document.querySelectorAll(".part")].find((x) => x.textContent.indexOf("保险学原理") >= 0); p.open = true; const s = [...p.querySelectorAll(".sec")].find((x) => x.textContent.indexOf("保险合同") >= 0); s.click(); });
  await new Promise((r) => setTimeout(r, 400));
  const btn = await page.evaluate(() => ({ hidden: document.getElementById("readerDrill").hidden, text: document.getElementById("readerDrill").textContent }));
  await page.evaluate(() => document.getElementById("readerDrill").click());
  await new Promise((r) => setTimeout(r, 400));
  return { btn, study: await page.evaluate(() => ({ bar: !document.getElementById("drillBar").hidden, title: document.getElementById("drillTitle").textContent, q: document.getElementById("cardQ").textContent, pos: document.getElementById("studyPos").textContent })) };
});
await page.screenshot({ path: OUT + "/61-drill.png" });
// 退出章节
await step("exitDrill", async () => { await page.evaluate(() => document.getElementById("drillExit").click()); await new Promise((r) => setTimeout(r, 300)); return page.evaluate(() => ({ bar: !document.getElementById("drillBar").hidden })); });
// 考试：快速自测 → 暂停 → 继续 → 交卷 → 复盘
await step("examPause", async () => {
  await page.evaluate(() => document.querySelector('.tab[data-view="exam"]').click());
  await new Promise((r) => setTimeout(r, 400));
  await page.evaluate(() => document.getElementById("startQuick").click());
  await new Promise((r) => setTimeout(r, 300));
  const t1 = await page.evaluate(() => document.getElementById("examTimer").textContent);
  await page.evaluate(() => document.getElementById("examPauseBtn").click());
  await new Promise((r) => setTimeout(r, 1200));
  const paused = await page.evaluate(() => ({ t: document.getElementById("examTimer").textContent, panel: !document.getElementById("examPause").hidden, btn: document.getElementById("examPauseBtn").textContent }));
  await page.screenshot({ path: OUT + "/62-pause.png" });
  await page.evaluate(() => document.getElementById("examResume").click());
  await new Promise((r) => setTimeout(r, 900));
  const resumed = await page.evaluate(() => ({ t: document.getElementById("examTimer").textContent, panel: !document.getElementById("examPause").hidden, btn: document.getElementById("examPauseBtn").textContent }));
  return { t1, paused, resumed };
});
await step("review", async () => {
  await page.evaluate(() => document.getElementById("examSubmit").click());
  await new Promise((r) => setTimeout(r, 600));
  await page.evaluate(() => { const b = document.querySelectorAll(".rq"); b[0].querySelector('button[data-m="ok"]').click(); b[1].querySelector('button[data-m="bad"]').click(); });
  await new Promise((r) => setTimeout(r, 400));
  return page.evaluate(() => ({ score: document.getElementById("scoreNum").textContent, review: !document.getElementById("examReview").hidden, rows: document.querySelectorAll(".rev-row").length, tip: (document.querySelector(".rev-tip") || {}).textContent }));
});
await page.screenshot({ path: OUT + "/63-review.png" });
// 记录：错题本
await step("wrongbook", async () => {
  await page.evaluate(() => document.querySelector('.tab[data-view="records"]').click());
  await new Promise((r) => setTimeout(r, 400));
  return page.evaluate(() => ({ count: document.getElementById("wrongCount").textContent, items: document.querySelectorAll("#wrongChapters .weak").length, first: (document.querySelector("#wrongChapters .weak") || {}).textContent }));
});
console.log(JSON.stringify({ log, errs: errs.slice(0, 6) }, null, 1));
await browser.close();
