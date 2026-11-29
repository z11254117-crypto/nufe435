import {readFile} from "node:fs/promises";
const J=JSON.parse(await readFile("nufe-insurance/data/cards.json","utf8"));
const M=J.META, C=J.cards;
console.log("tagged", C.filter(c=>c.book).length, "/", C.length, " unmapped", C.filter(c=>!c.book).length);
for(const b of M.books){ const n=C.filter(c=>c.book===b.id).length; console.log(b.short, b.title, n); console.log("  ", b.chapters.map(ch=>ch.no+":"+ch.count).join(" ")); }
console.log("unmapped samples:", C.filter(c=>!c.book).slice(0,12).map(c=>c.deck+"/"+c.q.slice(0,18)).join(" | "));
