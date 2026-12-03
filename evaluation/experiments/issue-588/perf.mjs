// Untraced public APIs in one warmed process, alternating adjacent arm order.
import { readFileSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cpus } from 'node:os';
const [output]=process.argv.slice(2);
await import(pathToFileURL(resolve('src/core/engines/sound-first.ts')));
const {createSeededRng,createGenerator,englishConfig}=await import(pathToFileURL(resolve('src/index.ts')));
const protocol=JSON.parse(readFileSync('evaluation/quality/protocol.json','utf8'));
const engines=[englishConfig.rootEngine,'sound-first'];
const make=Object.fromEntries(engines.map(name=>[name,createGenerator({...englishConfig,rootEngine:name}).generateWord]));
function run(profile,seed,count,engine) {
  const options={...profile.options,rand:createSeededRng(seed)};
  let sum=0;
  const cpuStart=process.cpuUsage();
  const start=performance.now();
  for(let n=0;n<count;n++) {
    const w=make[engine](options);
    sum+=w.written.clean.length+w.pronunciation.length;
  }
  const elapsed=performance.now()-start;
  const cpu=process.cpuUsage(cpuStart);
  return {profile:profile.id, seed, engine,count,sum,seconds:elapsed/1000,wordsPerSecond:1000*count/elapsed,processCpuSeconds:(cpu.user+cpu.system)/1e6};
}
for(const profile of protocol.profiles) for(const engine of engines) run(profile,profile.seeds.development[0],1000,engine);
const results=[];
for(let i=0;i<5;i++) for(const [j,profile] of protocol.profiles.entries()) {
  const seed=profile.seeds.development[i];
  for(const engine of (i+j)%2===0?engines:engines.toReversed()) results.push(run(profile,seed,3000,engine));
}
writeFileSync(output,JSON.stringify({node:process.version,cpu:cpus()[0].model,engines,results},null,2)+'\n',{flag:'wx'});
