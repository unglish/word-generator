import assert from "node:assert/strict";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { createGenerator } from "./engine-vowels/src/index.js";
import { withExperimentalRootStress, type StressTemplate, type PlaceContour } from "./engine-vowels/src/core/experimental-root-stress.js";
import { resolveStressRules } from "./engine-vowels/src/config/language.js";
import { loadSurfaceScorer, projectSurface } from "./engine-vowels/evaluation/quality/uci/reference.js";
import { jointStrategies } from "./engine-vowels/evaluation/x2/joint-strategies.js";
import { targets, profiles } from "./engine-vowels/evaluation/x2/config.js";
import { vowelSensitiveSlots } from "./engine-vowels/evaluation/x2/vowel-compatibility.js";
import type { Word } from "./engine-vowels/src/types.js";

const packet = new URL("./",import.meta.url).pathname;
const dir = resolve(packet,"development-vowels");
process.chdir(packet+"engine-vowels");
process.env.X2_RHYTHM_VARIANT="stable-topup";
process.env.X2_RHYTHM_FIT="evaluation/x2/fits/stable-topup.json";
const fitPath=packet+"vowel-fit.json";
const {C,M}=await jointStrategies(fitPath);
assert(C.kind==="early" && M.kind==="early" && M.lateFour);
const reference=await loadSurfaceScorer();
const config=targets.production;
const bans=resolveStressRules(config.pronunciation.stress).nucleus;
const phonesBySound=new Map(config.phonemes.map(p=>[p.sound,p]));
const fit:{target:Record<string,number>}=JSON.parse(await readFile(fitPath,"utf8"));
const contour=(stress:StressTemplate)=>stress.map(v=>v==="ˈ"?"1":v==="ˌ"?"2":"0").join("");
const snapshots=(word: Word,name:string)=>word.trace?.stages.find(s=>s.name===name);
const templates=Object.keys(fit.target);
const cvt=(c:string):StressTemplate=>[...c].map(v=>v==="1"?"ˈ":v==="2"?"ˌ":undefined);
const generators = new Map(templates.map(key => {
  const desired=cvt(key);
  const pick:PlaceContour=({syllables})=>desired.every((mark,i)=>mark==="ˈ"
    ? !bans.stressedNucleusBan?.includes(syllables[i].nucleus[0].sound)
    : mark==="ˌ"
      ? !syllables[i].nucleus.some(v=>bans.secondaryStressBan?.includes(v.sound))
      : true) ? desired : undefined;
  return [key,createGenerator(withExperimentalRootStress(config,{stress:{...C,lateFour:pick}}))] as const;
}));
const baseline=createGenerator(withExperimentalRootStress(config,{stress:C}));
const measure=(word:Word)=>{
  const p=projectSurface(word);
  assert(p.kind==="projected");
  return {phones:p.phones,score:reference.scorer.score(p.phones).bigram.percentile};
};
function same<T>(a:T,b:T){return JSON.stringify(a)===JSON.stringify(b);}
type Compact = {r:string; i:number|null; w:number; text:string; ipa:string; t:boolean};
const results=[];
for(const file of (await readdir(dir)).filter(v=>v.startsWith("production")&&v.endsWith(".pairs.gz")).sort()){
  const profile=profiles.find(p=>file.includes(p.id));
  assert(profile);
  const raw=gunzipSync(await readFile(resolve(dir,file))).toString();
  let witnesses=0;
  for(const row of raw.split("\n")){
    const [key,,,stable,prior]:[string,Compact,Compact,Compact,Compact]=JSON.parse(row);
    if(stable.r.length!==4 || parseInt(key.slice(-4),16)%32!==0) continue;
    const input=profile.options;
    const draws=[parseInt(key.slice(0,8),16)/2**32,parseInt(key.slice(8),16)/2**32];
    const replay=(g:ReturnType<typeof createGenerator>)=>{
      let next=0;
      const w=g.generateWord({...input,trace:true,rand:()=>draws[next++]});
      assert.equal(next,2);assert.equal(w.trace?.random?.key,key);
      return w;
    };
    const base=replay(baseline);
    assert.equal(base.written.clean,stable.text);
    assert.equal(base.pronunciation,stable.ipa);
    const native=(word:Word)=>word.syllables.map(s=>[s.onset,s.nucleus,s.coda].map(slots=>slots.map(p=>p.sound)));
    const basePhones=native(base);
    const baseScore=measure(base);
    assert.equal(baseScore.score,stable.i);
    if (baseScore.score===null) continue;
    const stage=snapshots(base,"applyStress");
    assert(stage);
    const phonemes=(sounds:string[])=>sounds.map(s=>{const p=phonesBySound.get(s);assert(p);return p;});
    const sensitive=vowelSensitiveSlots(stage.before.map(s=>({
      onset:phonemes(s.onset),nucleus:phonemes(s.nucleus),coda:phonemes(s.coda),
    })),{prefix:!!base.trace?.morphology?.prefix,suffix:!!base.trace?.morphology?.suffix});
    const current=stage.after.map(s=>s.stress);
    const options=[];
    for(const [expected,g] of generators){
      const candidate=replay(g);
      const realized=snapshots(candidate,"applyStress");
      assert(realized && candidate.lexical);
      if(contour(realized.after.map(s=>s.stress))!==expected) continue;
      const score=measure(candidate);
      const changes=cvt(expected).filter((s,i)=>sensitive[i]&&!!s!==!!current[i]).length;
      options.push({expected,retained:contour(candidate.lexical.root.map(s=>s.stress)),changes,
        delta: score.score===null ? null : score.score-baseScore.score,
        samePhones:same(score.phones,baseScore.phones),nativeSame:same(native(candidate),basePhones),
        sameWinner:candidate.trace?.selection?.selectedAttempt===stable.w,
        sameWriter:same(snapshots(candidate,"generateWrittenForm")?.before.map(s=>s.nucleus),
          snapshots(base,"generateWrittenForm")?.before.map(s=>s.nucleus))});
    }
    results.push({profile:profile.id,key,stable,prior,options});
    witnesses++;
  }
  console.log("enumerated",file,witnesses);
}
await writeFile(dir+"/envelope-native.json",JSON.stringify(results)+"\n",{flag:"wx"});
