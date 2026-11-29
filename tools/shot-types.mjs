import { createRequire } from "module";
const require = createRequire("E:/DSH-home/profiles/desktop/node_modules/");
const puppeteer = require("puppeteer-core");
const OUT = "E:/xin/dshwork/nufe-insurance/app/.shots";
const browser = await puppeteer.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 150)));
await page.goto("http://127.0.0.1:8792/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 700));
async function deck(title) {
  await page.evaluate((t) => { const b = [...document.querySelectorAll(".chip")].find((x) => x.textContent.indexOf(t) === 0); b && b.click(); }, title);
  await new Promise((r) => setTimeout(r, 350));
}
async function shot(name) { await page.evaluate(() => document.getElementById("revealBtn").click()); await new Promise((r) => setTimeout(r, 300)); await page.screenshot({ path: OUT + "/" + name + ".png" }); }
await deck("论述题"); await shot("20-lunshu");
await deck("计算题"); await shot("21-jisuan");
await deck("案例分析"); await page.evaluate(() => { const b = document.querySelectorAll(".chip")[4]; });
await new Promise((r) => setTimeout(r, 200));
await page.evaluate(() => document.getElementById("revealBtn").click());
await new Promise((r) => setTimeout(r, 250));
await page.evaluate(() => document.getElementById("nextBtn").click());
await new Promise((r) => setTimeout(r, 250));
await page.evaluate(() => document.getElementById("revealBtn").click());
await new Promise((r) => setTimeout(r, 300));
await page.screenshot({ path: OUT + "/22-anli.png" });
await deck("历年真题"); await shot("23-zhenti");
console.log(JSON.stringify({ errs: errs.slice(0, 5) }));
await browser.close();
