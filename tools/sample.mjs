import {readFile} from "node:fs/promises";
const J=JSON.parse(await readFile("nufe-insurance/data/cards.json","utf8"));
const META=J.META, CARDS=J.cards;
const pick=(d,n)=>CARDS.filter(c=>c.deck===d).slice(0,n).map(c=>`[${c.chapter}] ${c.type} | Q: ${c.q.slice(0,55)} | A: ${(c.answer[0]||"").slice(0,45)} | detail:${c.detail?c.detail.length:0}`);
for(const d of META.decks.map(x=>x.id)){
  console.log("### "+d+" "+CARDS.filter(c=>c.deck===d).length);
  for(const l of pick(d,4)) console.log("  "+l);
}
const bad=CARDS.filter(c=>!c.q||c.q.length<3||(c.answer.length===0&&c.detail.length<20));
console.log("suspect="+bad.length+" ex:"+bad.slice(0,6).map(c=>c.deck+":"+c.q.slice(0,28)).join(" / "));