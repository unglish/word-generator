import assert from "node:assert/strict";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { createGenerator } from "./engine-preview/src/index.js";
import { withExperimentalRootStress, type StressTemplate, type PlaceContour } from "./engine-preview/src/core/experimental-root-stress.js";
import { jointStrategies } from "./engine-preview/evaluation/x2/joint-strategies.js";
import { eligibleContour, vowelDistance, samePhones } from "./engine-preview/evaluation/x2/phonological-preview.js";
import { endingShape } from "./engine-preview/evaluation/x2/joint-reference.js";
import { targets, profiles } from "./engine-preview/evaluation/x2/config.js";
import { add } from "./engine-preview/evaluation/x2/rime-audit.js";
import type { Syllable } from "./engine-preview/src/types.js";

const packet = new URL("./",import.meta.url).pathname;
const source=resolve(packet,"development-vowels");
process.chdir(packet+"engine-preview");
process.env.X2_RHYTHM_VARIANT="stable-topup";
process.env.X2_RHYTHM_FIT="evaluation/x2/fits/stable-topup.json";
const {C}=await jointStrategies(packet+"vowel-fit.json");
assert(C.kind==="early");
const sourceFit:{target:Record<string,number>}=JSON.parse(await readFile(packet+"vowel-fit.json","utf8"));
const ordinary=Object.keys(sourceFit.target).sort().map((id)=>{
  const template:StressTemplate=[...id].map(c=>c==="1"?"ˈ":c==="2"?"ˌ":undefined);
  return {id,template};
});
interface Mask { shape:string; exact:string[]; bounded:string[]; spoken:readonly Syllable[]; root:readonly Syllable[] }
const masks: Mask[]=[];
const observe: PlaceContour=({syllables,preview})=>{
  assert(preview);
  const base=preview();
  const exact:string[]=[];
  const bounded:string[]=[];
  for (const {id,template} of ordinary) {
    if (!eligibleContour(syllables,template)) continue;
    const result=preview(template);
    if (!result.root.every((slot,i)=>slot.stress===template[i])) continue;
    const distance=vowelDistance(base.spoken,result.spoken);
    if (distance===0) exact.push(id);
    if (distance<=1) bounded.push(id);
  }
  const shape=endingShape(syllables.map(slot=>({codaLength:slot.coda.length})));
  masks.push({shape,exact,bounded,spoken:base.spoken,root:base.root});
  return undefined;
};
const generator=createGenerator(withExperimentalRootStress(targets.production,{stress:{...C,lateFour:observe,previewFour:true}}));
const samples:Record<string,Record<string,number>>={};
type Compact = {r:string; i:number|null; w:number; text:string; ipa:string; t:boolean};
for(const file of (await readdir(source)).filter(n=>n.startsWith("production")&&n.endsWith(".pairs.gz")).sort()){
  const profile=profiles.find(p=>file.includes(p.id));
  assert(profile);
  const text=gunzipSync(await readFile(resolve(source,file))).toString();
  const counts:Record<string,number>={};
  for(const line of text.split("\n")){
    const [key,,,stable]:[string,Compact,Compact,Compact]=JSON.parse(line);
    if(stable.r.length!==4 || parseInt(key.slice(-4),16)%4!==0) continue;
    const values=[parseInt(key.slice(0,8),16)/2**32,parseInt(key.slice(8),16)/2**32];
    let next=0;
    const actual=generator.generateWord({...profile.options,rand:()=>values[next++],trace:true});
    assert.equal(next,2);
    assert.equal(actual.written.clean,stable.text);
    assert.equal(actual.pronunciation,stable.ipa);
    assert.equal(actual.trace?.selection?.selectedAttempt,stable.w);
    assert.equal(actual.trace?.selection?.attemptsExecuted,masks.length);
    const mask=masks[stable.w];
    assert(actual.lexical && samePhones(actual.syllables,mask.spoken),key);
    assert.deepEqual(actual.lexical.root.map(s=>s.stress),mask.root.map(s=>s.stress),key);
    add(counts,[mask.shape,mask.exact.join(",")].join("/"),0.875);
    add(counts,[mask.shape,mask.bounded.join(",")].join("/"),0.125);
    masks.length=0;
  }
  samples[file]=counts;
  console.log("preview capacity",file,Object.values(counts).reduce((a,b)=>a+b,0));
}
await writeFile(packet+"preview-capacity-bounded.json",JSON.stringify(samples,null,2)+"\n",{flag:"wx"});
