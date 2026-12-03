// Use public API and the actual word key to replay scheduled and unusual-spelling examples.
import { readFileSync,writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [examplesFile,out]=process.argv.slice(2);
await import(pathToFileURL(resolve('src/core/engines/sound-first.ts')));
const {createGenerator,englishConfig}=await import(pathToFileURL(resolve('src/index.ts')));
const protocol=JSON.parse(readFileSync('evaluation/quality/protocol.json','utf8'));
const words=JSON.parse(readFileSync(examplesFile));
const generators={fitted:createGenerator(englishConfig),soundFirst:createGenerator({...englishConfig,rootEngine:'sound-first'})};
for(const row of words) {
  for(const [arm,gen] of Object.entries(generators)) {
    const options=protocol.profiles.find(p=>p.id===row.profile).options;
    const random=()=>{const parts=row.key.match(/.{8}/g).map(hex=>parseInt(hex,16)/2**32);return ()=>{assert.ok(parts.length);return parts.shift();};};
    const untraced=gen.generateWord({...options,rand:random()}), w=gen.generateWord({...options,rand:random(),trace:true});
    assert.equal(w.trace.random.key,row.key);
    assert.equal(w.written.clean,row[arm].word);
    assert.equal(w.pronunciation,row[arm].ipa);
    const {trace,...rest}=w;
    assert.deepEqual(untraced,rest);
    row[arm].trace=trace;
  }
}
writeFileSync(out,gzipSync(JSON.stringify(words)+'\n'),{flag:'wx'});
