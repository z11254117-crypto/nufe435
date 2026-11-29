import { createRequire } from "module";
const require = createRequire("E:/DSH-home/profiles/desktop/node_modules/");
const puppeteer = require("puppeteer-core");
const browser = await puppeteer.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 250)));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 250)); });
await page.goto("http://127.0.0.1:8792/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 800));
const st = await page.evaluate(() => {
  const btn = document.getElementById("cardSrcBtn");
  return { q: (document.getElementById("cardQ")||{}).textContent, hasBtn: !!btn, hidden: btn ? btn.hidden : null, text: btn ? btn.textContent : null,
    cardTag: (document.getElementById("cardTag")||{}).textContent };
});
console.log(JSON.stringify({ st, errs: errs.slice(0, 3) }));
await browser.close();
