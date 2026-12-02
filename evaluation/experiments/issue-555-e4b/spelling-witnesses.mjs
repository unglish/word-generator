import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const load = p => import(pathToFileURL(resolve(p)).href);
const {createGenerator,englishConfig:e,createSeededRng}=await load("src/index.ts");
const {buildGraphemeMaps}=await load("src/elements/graphemes/index.ts");
const weight=(config, p, form, factor=50)=>{ const graphemes=config.graphemes.map(g=>g.phoneme===p&&g.form===form?{...g,frequency:g.frequency*factor}:g); return {...config,graphemes,graphemeMaps:buildGraphemeMaps(graphemes).graphemeMaps}; };
const suffix=(e,s)=>{const w={bare:0,prefixed:0,suffixed:100,both:0};return {...e,morphology:{...e.morphology,suffixes:e.morphology.suffixes.filter(a=>a.written===s),templateWeights:{lexicon:w,text:w}}};};
for(const rootEngine of ["joint-rime-onset","legacy-weighted"]){
 const base={...e,rootEngine};
 const form=(p,f)=>weight(base,p,f);
 const hard=weight({...base,doubling:{...e.doubling,medialOnset:{...e.doubling.medialOnset,probability:{two:100,three:100,longer:100}}}},"k","c");
 const hardRaised=createGenerator({...hard,doubling:{...hard.doubling,maxPerWord:2}});
 const anyHard=w=>w.trace.baseSpelling.edits.some(i=>i.rule==="hardLetter:hard-c"&&i.before==="c"&&i.after==="ck");
 const last=w=>w.trace.graphemeSelections.at(-1);
 const shortConfig={...base,letterLengthTargets:{...e.letterLengthTargets,1:[2,2,3,3],2:[4,4,5,5]}};
 const testCases=[
 ["ure",suffix(form("ɚ","ure"),"ist"),{syllableCount:2},w=>{const l=last(w);return l?.position==="nucleus"&&l.phoneme==="ɚ"&&l.emitted==="ure"&&w.trace.baseSpelling.surface.endsWith("ure")&&w.lexical.root.at(-1)?.onset.length===0;},10000],
 ["hard",hard,{syllableCount:3,morphology:false},(w,i)=>{if(!anyHard(w))return false;const q=hardRaised.generateWord({syllableCount:3,morphology:false,mode:"lexicon",trace:true,seed:i});return anyHard(q)&&q.trace.baseSpelling.edits.some(j=>j.rule==="medialOnsetDoubling");},24000],
 ["ce",weight(weight(shortConfig,"s","ce"),"s","se"),{mode:"text",morphology:false,syllableCount:1},w=>{const l=last(w);return l.phoneme==="s"&&["ce","se"].includes(l.selected)&&l.respelled;},10000],
 ["coda-r",{...base,unstressedRootNuclei:{mode:"lexicon",initial:[],final:[{source:"ɔ",target:"ə",probability:100}],preserveCodaInitials:["r"]}},{morphology:false},w=>{const s=w.trace.stages.find(s=>s.name==="alternateUnstressedRootNuclei")?.before,f=s?.at(-1);return !!f&&!f.stress&&f.nucleus[0]==="ɔ"&&f.coda[0]==="r"&&s.at(-2)?.nucleus[0]!=="ə";},5500]
 ];
 for(const [name,config,opts,pred,limit] of testCases){const g=createGenerator(config);let found=null;for(let i=0;i<limit;i++){const w=g.generateWord({mode:"lexicon",trace:true,seed:i,...opts});if(pred(w,i)){found={seed:i,word:w.written.clean};break;}} console.log(JSON.stringify({rootEngine,name,found}));}
}
