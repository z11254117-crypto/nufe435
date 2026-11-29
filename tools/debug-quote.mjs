import {readFile} from "node:fs/promises";
const B=JSON.parse(await readFile("nufe-insurance/data/books.json","utf8"));
const bk=B.books.find(b=>b.id==="ins");
const ch=bk.chapters[0];
console.log("chapter", ch.label, ch.title, "sections", ch.sections.length);
ch.sections.forEach((s,i)=>console.log(i, s.label, s.title, "len", s.text.length, "has风险", s.text.indexOf("风险")));
const sec=ch.sections[0];
const lines=sec.text.split("\n");
console.log("lines", lines.length, "first3:", lines.slice(0,3).map(x=>x.slice(0,60)));
const term="风险";
for (let j=0;j<lines.length;j++){ const ln=lines[j].trim(); if(ln && ln.length>=12 && ln.indexOf(term)>=0){ console.log("FOUND line",j,ln.length,ln.slice(0,100)); break; } }
