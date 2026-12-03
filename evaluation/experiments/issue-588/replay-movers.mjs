// Word keys reproduce both parent RNG draws. Assert the complete traced and untraced public return values agree.
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [base,first,last,examples,out]=process.argv.slice(2);
const protocol=JSON.parse(readFileSync(resolve(base,'evaluation/quality/protocol.json')));
const generators={};
for(const [arm,root] of Object.entries({fitted:base,pooled:first,revised:last})){
  if(arm!=='fitted')await import(pathToFileURL(resolve(root,'src/core/engines/sound-first.ts')));
  const {englishConfig,createGenerator}=await import(pathToFileURL(resolve(root,'src/index.ts')));
  generators[arm]=createGenerator(arm==='fitted'?englishConfig:{...englishConfig,rootEngine:'sound-first'});
}
const report=JSON.parse(readFileSync(examples));const seen=new Map();
for(const group of report)for(const type of ['first','higher','lower']){
  const row=group[type];if(!row||seen.has(row.key))continue;
  const opts=protocol.profiles.find(p=>p.id===row.profile).options;
  const traces={};
  for(const [arm,gen] of Object.entries(generators)){
    function rng(){const bytes=row.key.match(/.{8}/g).map(s=>Number.parseInt(s,16)/2**32);return ()=>{assert.ok(bytes.length);return bytes.shift();};}
    const word=gen.generateWord({...opts,rand:rng(),trace:true}), control=gen.generateWord({...opts,rand:rng()});
    const {trace,...fields}=word; assert.deepEqual(fields,control);assert.equal(trace.random.key,row.key);
    assert.equal(word.written.clean,row[arm].word);assert.equal(word.pronunciation,row[arm].ipa);traces[arm]=trace;
  }
  seen.set(row.key,{...row,traces});
}
writeFileSync(out,gzipSync(JSON.stringify([...seen.values()])+'\n'));
