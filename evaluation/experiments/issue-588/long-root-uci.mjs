/** Decompose frozen bigram scores on the exact official captures. No generator calls. */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [base, candidate, out] = process.argv.slice(2);
if (!out) throw new Error('Usage: node --import tsx long-root-uci.mjs fitted-capture candidate-capture output.json');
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
const top=(a,n=15)=>Object.fromEntries(Object.entries(a).sort(([,x],[,y])=>Math.abs(y)-Math.abs(x)).slice(0,n));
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
function standardize(before,after){
  const keys=Object.keys(before).filter(k=>before[k].n>=10 && after[k]?.n>=10);
  const rows={fitted:keys.reduce((n,k)=>n+before[k].n,0),soundFirst:keys.reduce((n,k)=>n+after[k].n,0)};
  const total=rows.fitted+rows.soundFirst;
  const deltas={},means={fittedRaw:0,soundFirstRaw:0,fittedPercentile:0,soundFirstPercentile:0};
  const bags=['positions','families','junctions','slotPairs','vcontext','grams','familyCounts','gramCounts'];
  for(const k of keys){
    const a=before[k],b=after[k],weight=(a.n+b.n)/total;
    for(const [arm,x] of [['fitted',a],['soundFirst',b]]){
      means[arm+'Raw']+=weight*x.raw/x.n;
      means[arm+'Percentile']+=weight*x.percentiles.reduce((s,y)=>s+y,0)/x.percentiles.length;
    }
    for(const bag of bags){
      const delta=deltas[bag]??={};
      for(const feature of new Set([...Object.keys(a[bag]),...Object.keys(b[bag])])){
        bump(delta,feature,weight*((b[bag][feature]??0)/b.n-(a[bag][feature]??0)/a.n));
      }
    }
  }
  for(const k of ['positions','families','junctions','slotPairs','vcontext','grams']){
    assert.ok(Math.abs(Object.values(deltas[k]).reduce((x,y)=>x+y,0)-(means.soundFirstRaw-means.fittedRaw))<1e-10);
  }
  const major=top(deltas.grams,20);
  deltas.majorGrams=Object.fromEntries(Object.entries(major).map(([g,d])=>[g,{rawDelta:d,occurrencesDeltaPerWord:deltas.gramCounts[g]}]));
  delete deltas.grams;delete deltas.gramCounts;
  return {rows,means,deltas};
}
const [before,after]=await Promise.all([scan(base),scan(candidate)]);
const result={reference:ref.descriptorSha256,profiles:{}};
for(const k of Object.keys(before)){
  result.profiles[k]={fitted:plain(before[k]),soundFirst:plain(after[k]),fixedLengths:standardize(before[k],after[k])};
}
writeFileSync(out,JSON.stringify(result,null,2)+'\n');
