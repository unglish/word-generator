const output = process.env.EVIDENCE_OUT;
if (!output) throw new Error("Set EVIDENCE_OUT to an empty output directory.");
import {createGenerator, createSeededRng, englishConfig} from "../../../src/index.ts";
import {writeFileSync} from "node:fs";
for (const engine of ["legacy-weighted", "joint-rime-onset"]) {
  const {generateWord} = createGenerator({...englishConfig, rootEngine:engine});
  const rand = createSeededRng(42);
  const contexts={}, witnesses={}, affixes={}, counts={i:0, ng:0, j:0};
  for(let n=0;n<4000;n++) {
    const word=generateWord({rand, mode:"lexicon",morphology:true,trace:true});
    const trace=word.trace;
    const root=trace.stages.find(s=>s.name==="generateSyllables").after;
    for(const syl of root) {
      if(!syl.onset.includes("j"))continue;
      const onset=syl.onset.join(".");
      contexts[onset]=(contexts[onset]??0)+1;
      witnesses[onset]??={index:n,key:trace.random.key,word:word.written.clean,pronunciation:word.pronunciation,onset:syl.onset};
    }
    const phones=word.syllables.flatMap(s=>[...s.onset,...s.nucleus,...s.coda]).map(p=>p.sound);
    const suffix=trace.morphology?.suffix??"(none)";
    const ing=affixes[suffix]??={words:0,i:0,ng:0};
    ing.words++;ing.i+=phones.filter(p=>p==="ɪ").length;ing.ng+=phones.filter(p=>p==="ŋ").length;
    counts.i+=phones.filter(p=>p==="ɪ").length;counts.ng+=phones.filter(p=>p==="ŋ").length;counts.j+=phones.filter(p=>p==="j").length;
  }
  writeFileSync(`${output}/english-${engine}-sound-contexts.json`, JSON.stringify({engine,words:4000,contexts,counts,witnesses,affixes},null,2));
}
