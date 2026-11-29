import {readFile,writeFile} from "node:fs/promises";
const p="nufe-insurance/data/book-map.json"; const j=JSON.parse(await readFile(p,"utf8"));
for(const r of j.rules){ if(r.book==="sun"&&r.ch===17) r.kw=r.kw.filter(k=>k!=="定价"); }
await writeFile(p, JSON.stringify(j,null,1));
console.log("ok");
