const output = process.env.EVIDENCE_OUT;
if (!output) throw new Error("Set EVIDENCE_OUT to an empty output directory.");
import {readFileSync, writeFileSync, existsSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
const candidate=fileURLToPath(new URL("../../../",import.meta.url));
const controls=candidate;
const reference=JSON.parse(readFileSync(new URL("../../../data/cmu/ordinary/trigrams.json",import.meta.url)));
const referenceTotal=Object.values(reference).reduce((a,b)=>a+b,0);
const eligible=Object.entries(reference).map(([gram,n])=>[gram,n/referenceTotal]).filter(([,freq])=>freq>0.001);
const seeds=[42,123,456,789,1337];
for(const seed of seeds) for(const [engine,dir] of [["joint-rime-onset",candidate],["legacy-weighted",controls]]){
  const path=`${output}/english-ngram-${engine}-${seed}.json`;
  if(existsSync(path)) continue;
  const api=await import(pathToFileURL(dir+"src/index.ts").href);
  const generator=api.createGenerator({...api.englishConfig,rootEngine:engine});
  const stream=api.createSeededRng(seed);
  const counts = new Map(), origins={}, examples={};
  let total=0,capture=[];
  const rand=()=>{const sample=stream();capture.push(sample);return sample};
  for(let i=0;i<200000;++i){
    capture.length=0;
    const word=generator.generateWord({rand}), written=word.written.clean.toLowerCase();
    for(let pos=0;pos<written.length-2;++pos){
      const gram=written.slice(pos,pos+3);
      counts.set(gram,(counts.get(gram)??0)+1);total++;
    }
    if(!written.includes("ans")) continue;
    let n=0;const traced=generator.generateWord({rand:()=>capture[n++],trace:true});
    if(traced.written.clean!==word.written.clean||n!==capture.length)throw new Error("trace replay mismatch at "+i);
    const pieces=traced.trace.morphology?.realization?.assembledParts??[{role:"root",text:traced.trace.baseSpelling.surface}];
    const assembled=pieces.map(p=>p.text).join("");
    const roles=pieces.flatMap(p=>Array.from(p.text,()=>p.role));
    for(let pos=written.indexOf("ans");pos>=0;pos=written.indexOf("ans",pos+1)){
      const origin=assembled===written?[...new Set(roles.slice(pos,pos+3))].join("+"):"post-assembly-edit";
      origins[origin]=(origins[origin]??0)+1;
      if(!examples[origin]) examples[origin]={drawIndex:i,key:traced.trace.random.key,written,pronunciation:traced.pronunciation,pieces,suffix:traced.trace.morphology?.suffix,selected:traced.trace.selection.selectedAttempt,root:traced.trace.stages.find(s=>s.name==="generateSyllables").after};
    }
  }
  const metrics=eligible.map(([gram,frequency])=>({gram,count:counts.get(gram)??0,ratio:(counts.get(gram)??0)/total/frequency})).sort((a,b)=>b.ratio-a.ratio);
  const result={engine,seed,draws:200000,total,highest:metrics.slice(0,5),ans:metrics.find(x=>x.gram==="ans"),missing:metrics.filter(x=>x.count===0).map(x=>x.gram),origins,examples};
  console.log(seed,engine,result.highest[0],origins);writeFileSync(path,JSON.stringify(result));
}
