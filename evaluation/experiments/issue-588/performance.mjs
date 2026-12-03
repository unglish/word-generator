// Same keys, three separate checkouts, public APIs, all six arm orders across profiles/seeds.
import { readFileSync,writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
const [fittedRoot,pooledRoot,revisedRoot,out]=process.argv.slice(2);
const names=['fitted','pooled','revised'];
const generators={};
for(const [i,root] of [fittedRoot,pooledRoot,revisedRoot].entries()){
  if(i>0) await import(pathToFileURL(resolve(root,'src/core/engines/sound-first.ts')));
  const api=await import(pathToFileURL(resolve(root,'src/index.ts')));
  const config=i>0?{...api.englishConfig,rootEngine:'sound-first'}:api.englishConfig;
  generators[names[i]]={generate:api.createGenerator(config).generateWord,rng:api.createSeededRng};
}
const protocol=JSON.parse(readFileSync(resolve(fittedRoot,'evaluation/quality/protocol.json')));
const orders=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]];
function benchmark(name,profile,i,count){
  const {generate,rng}=generators[name],seed=profile.seeds.development[i];
  const opts={...profile.options,rand:rng(seed)};
  let checksum=0;const cpuStart=process.cpuUsage(),start=performance.now();
  for(let j=0;j<count;j++){const w=generate(opts);checksum+=w.written.clean.length+w.pronunciation.length;}
  const elapsed=(performance.now()-start)/1000,cpu=process.cpuUsage(cpuStart);
  return {engine:name,profile:profile.id,seed,count,checksum,seconds:elapsed,wordsPerSecond:count/elapsed,processCpuSeconds:(cpu.user+cpu.system)/1e6};
}
for(const profile of protocol.profiles)for(const name of names)benchmark(name,profile,0,1500);
const results=[];
for(let i=0;i<5;i++)for(const [j,profile] of protocol.profiles.entries()){
  for(const index of orders[(i+2*j)%6])results.push(benchmark(names[index],profile,i,6000));
}
writeFileSync(out,JSON.stringify({cpu:cpus()[0].model,node:process.version,results},null,2)+'\n',{flag:'wx'});
