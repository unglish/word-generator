import { pathToFileURL } from "node:url";
import {resolve} from "node:path";
const { createGenerator, englishConfig, createSeededRng } = await import(pathToFileURL(resolve("src/index.ts")));
const neighbors=new Set(["b","d","f","g","h","m","n","p"]);
const full=new Set(["ɛ","æ","ʌ","ɑ","ɔ"]);
for(const rootEngine of ["joint-rime-onset","legacy-weighted"]){
  const generator=createGenerator({...englishConfig,rootEngine});
  for (const seed of [476,42,123,456,789,1337,20261123]){
    const rand=createSeededRng(seed);
    const total=seed===20261123?40000:12000;
    const counts={finals:0,rhotic:0,primary:0,secondary:0,fullShort:0,medial:0,k:0,preferred:0,preferredK:0,beforeT:0,cBeforeT:0,glide:0,y:0};
    const samples={};
    for(let i=0;i<total;i++){
      const trace=seed===20261123;
      const word=generator.generateWord({rand,trace});
      const final=word.syllables.at(-1);
      if(word.syllables.length>1){counts.finals++;if(final.nucleus[0]?.sound==="ɚ"){counts.rhotic++;counts.primary+=Number(final.stress==="ˈ");counts.secondary+=Number(final.stress==="ˌ");}counts.fullShort+=Number(!final.stress&&full.has(final.nucleus[0]?.sound));}
      if(!trace)continue;
      const base=word.trace.baseSpelling;
      const forms=new Map();
      for(const {origin,text} of base.cells)if(origin.kind!=="rewrite")forms.set(origin.unitId,(forms.get(origin.unitId)??"")+text);
      for(const unit of base.units){const p=base.phones[unit.phoneIds[0]],n=base.phones[p.id+1],s=forms.get(unit.id);
        if(p.soundAtSpelling==="j"){counts.glide++;counts.y+=Number(s==="y");}
        if(p.soundAtSpelling!=="k"||p.segment!=="coda"||n?.segment!=="onset")continue;
        const allow=neighbors.has(n.soundAtSpelling)&&word.lexical.root[p.syllableIndex].coda.length===1,k=s==="k"||s==="ck";
        counts.medial++;counts.k+=Number(k);counts.preferred+=Number(allow);counts.preferredK+=Number(allow&&k);
        counts.beforeT+=Number(n.soundAtSpelling==="t");counts.cBeforeT+=Number(n.soundAtSpelling==="t"&&s==="c");
        if(allow&&k&&!samples.medial)samples.medial={i,word:word.written.clean,phone:p.soundAtSpelling,next:n.soundAtSpelling,form:s,selected:unit.selected};
      }
      if(!samples.ses&&word.written.clean.includes("ses"))samples.ses={i,word:word.written.clean,parts:word.trace.morphology?.realization?.assembledParts,root:word.trace.baseSpelling.surface};
    }
    console.log(JSON.stringify({rootEngine,seed,total,counts,samples}));
  }
}
