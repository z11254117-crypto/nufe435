import {readFile} from "node:fs/promises";
const J=JSON.parse(await readFile("nufe-insurance/data/cards.json","utf8"));
const m={};
for(const c of J.cards){ const k=c.deck; m[k]=m[k]||{sun:0,huang:0,none:0}; m[k][c.book||"none"]++; }
console.log(JSON.stringify(m,null,1));
