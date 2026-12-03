/** Decompose frozen bigram scores on the exact official captures. No generator calls. */
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { gzipSync,gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [mode,...args]=process.argv.slice(2);
if (!['scan','compare'].includes(mode)) throw new Error('Use scan capture stats.gz or compare fitted.gz pooled.gz revised.gz report.json');
const load = p => import(pathToFileURL(resolve(p)).href);
const {readCapturedDraws, readRun} = await load('evaluation/quality/capture.ts');
const {loadReference, projectSurface} = await load('evaluation/quality/uci/reference.ts');
const {fitUci} = await load('evaluation/quality/uci/scorer.ts');
const {VOWELS} = await load('evaluation/corpus/cmu.ts');
const ref = await loadReference();
const scorer = fitUci(ref.descriptor,ref.rows);
const bump=(bag,key,value=1)=>bag[key]=(bag[key]??0)+value;
function metrics(){ return {n:0,share:{},percentiles:[],length:0,target:0,elig:0,raw:0,firstOnset:0,endCoda:0,
    run:0,boundaryCount:0,emptyRuns:0,projectedPairCount:0, positions:{}, families:{}, junctions:{}, vcontext:{}, grams:{}, familyCounts:{}, gramCounts:{}, slotPairs:{}, vowelSlot:{}, rawShape:{}}; }
function account(w, m, symbols, score, parts) {
  const raw=w.trace.stages.find(s=>s.name==='engineDraws').after;
  const slot=i=>i===0?'first':i===raw.length-1?'last':'middle';
  m.n++; m.length+=symbols.length; m.target+=w.trace.targetPhonemeCount;
  if(score.bigram.percentile!==null) {m.percentiles.push(score.bigram.percentile);m.elig++;}
  m.raw+=score.bigram.raw-1;
  m.firstOnset+=raw[0].onset.length; m.endCoda+=raw.at(-1).coda.length;
  const loc=[];
  for(const [i,s] of w.syllables.entries()) for(const phase of ['onset','nucleus','coda']) {
    for(const p of s[phase])loc.push({i,phase});
  }
  assert.equal(loc.length,symbols.length);
  for(let i=0;i<raw.length;i++){
    const s=raw[i];
    if(i>0){
      const length=raw[i-1].coda.length+s.onset.length;
      const where=i===raw.length-1?'lastInterlude':'earlierInterlude';
      bump(m.rawShape,where+'/'+length); m.run+=length;m.boundaryCount++;m.emptyRuns+=Number(length===0);
    }
    bump(m.vowelSlot,slot(i)+'/'+s.nucleus.join(' '));
  }
  m.projectedPairCount+=parts.length;
  for(const p of parts){
    const [a,b]=p.symbols, pos=p.position, q=p.probability;
    const family=(VOWELS.has(a)?'V':'C')+(VOWELS.has(b)?'V':'C');
    const cluster=loc[pos].i===loc[pos+1].i?'within':'across';
    const where=loc[pos].i===0?'first':loc[pos].i===w.syllables.length-1?'last':'middle';
    bump(m.positions,''+(pos+1),q);
    bump(m.families,family,q);bump(m.familyCounts,family);
    bump(m.junctions,where+'/'+cluster,q);
    bump(m.slotPairs,where+'/'+family,q);
    bump(m.vcontext,family+'/'+(VOWELS.has(a)?a:VOWELS.has(b)?b:'-'),q);
    const gram=a+' '+b;
    bump(m.grams,gram,q);bump(m.gramCounts,gram);
  }
}
const median=(values)=>{const a=[...values].sort((a,b)=>a-b); return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
const merge=(target,source)=>{for(const[k,v] of Object.entries(source))bump(target,k,v);};
async function scan(capture) {
  const {manifest}=await readRun(capture);
  assert.equal(manifest.cohort,'development');
  const samples={};
  for(const profile of manifest.protocol.profiles.filter(p=>['lexicon-default','lexicon-bare'].includes(p.id))){
    for(const seed of profile.seeds.development)for await(const{word:w} of readCapturedDraws(capture,manifest,profile.id,seed)){
      const rootN=w.lexical.root.length;
      if(rootN<2)continue;
      const arm=samples[profile.id+'/'+(rootN===2?'2':'3+')]??={};
      const p=projectSurface(w);
      assert.equal(p.kind,'projected');
      const score=scorer.score(p.phones);
      const parts=scorer.explain(p.phones).bigram;
      assert.ok(Math.abs(1+parts.reduce((a,b)=>a+b.probability,0)-score.bigram.raw)<1e-10);
      account(w,arm[rootN+'/'+p.phones.length]??=metrics(),p.phones,score,parts);
    }
  }
  return samples;
}
function plain(strata){
  const sum=metrics();
  for(const m of Object.values(strata)){
    for(const k of ['n','raw','target','length','firstOnset','endCoda','run','boundaryCount','emptyRuns','projectedPairCount'])sum[k]+=m[k];
    for(const k of ['vowelSlot','rawShape'])merge(sum[k],m[k]);
    sum.percentiles.push(...m.percentiles);
  }
  return {n:sum.n,matched:sum.percentiles.length,medianPercentile:median(sum.percentiles),
    meanRawMinusOne:sum.raw/sum.n,meanLength:sum.length/sum.n,meanTargetPhones:sum.target/sum.n,
    meanInitialOnset:sum.firstOnset/sum.n,meanFinalCoda:sum.endCoda/sum.n,
    meanRawInterlude:sum.run/sum.boundaryCount,emptyRawInterlude:sum.emptyRuns/sum.boundaryCount,
    rawNucleus:sum.vowelSlot,rawInterludeLengths:sum.rawShape};
}

function standardize(samples) {
  const engines=['fitted','pooled','revised'];
  const keys=Object.keys(samples.fitted).filter(k=>engines.every(engine=>samples[engine][k]?.n>=10));
  const retained=Object.fromEntries(engines.map(engine=>[engine,keys.reduce((n,k)=>n+samples[engine][k].n,0)]));
  const total=Object.values(retained).reduce((sum,n)=>sum+n,0);
  const means=Object.fromEntries(engines.map(engine=>[engine,{raw:0,rank:0,vc:0,ahN:0,ahNCount:0}]));
  for(const k of keys) {
    const w=engines.reduce((n,engine)=>n+samples[engine][k].n,0)/total;
    for(const engine of engines) {
      const m=samples[engine][k];const r=means[engine];
      r.raw+=w*m.raw/m.n;
      r.rank+=w*m.percentiles.reduce((a,b)=>a+b,0)/m.percentiles.length;
      r.vc+=w*(m.families.VC??0)/m.n;
      r.ahN+=w*(m.grams['AH N']??0)/m.n;
      r.ahNCount+=w*(m.gramCounts['AH N']??0)/m.n;
    }
  }
  return {retained,total,means};
}
if(mode==='scan'){const [capture,out]=args;writeFileSync(out,gzipSync(JSON.stringify(await scan(capture))));process.exit(0);}
const [base,pooled,candidate,out]=args;
const [fitted,first,revised]=[base,pooled,candidate].map(p=>JSON.parse(gunzipSync(readFileSync(p))));
const result={reference:ref.descriptorSha256,profiles:{}};
for(const k of Object.keys(fitted)) {
  const samples={fitted:fitted[k],pooled:first[k],revised:revised[k]};
  const arms=Object.fromEntries(Object.entries(samples).map(([name,data])=>[name,plain(data)]));
  result.profiles[k]={...arms,matched:standardize(samples)};
}
writeFileSync(out,JSON.stringify(result,null,2)+'\n');
