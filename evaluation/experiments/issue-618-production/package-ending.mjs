import assert from 'node:assert/strict';
import { generateWord, generateWords, englishConfig, createGenerator, createSeededRng } from '@unglish/word-generator';
const without = createGenerator({...englishConfig,pronunciation:{...englishConfig.pronunciation,unstressedRootEnding:undefined}});
for (const seed of [2605229,2604250,3031502,2614591,3017785,3002117,618289582,618126162,618100102]){
  const control=without.generateWord({seed,trace:true});
  const word=generateWord({seed,trace:true});
  assert.deepEqual(control.trace.selection,word.trace.selection);
  assert.deepEqual(control.written,word.written);
  const changed = [2605229,2604250,3031502,618100102].includes(seed);
  assert.equal(word.pronunciation!==control.pronunciation,changed);
  if(changed){
    assert.equal(word.lexical.root.at(-1).nucleus[0].sound,'ɪ');
    assert.equal(word.trace.graphemeSelections.at(-2).phoneme,'ɪ');
  }else assert.deepEqual(word,control);
  const batch=generateWords(4,{seed,trace:true}),rand=createSeededRng(seed);
  assert.deepEqual(batch[0],word);
  for(const next of batch)assert.deepEqual(generateWord({rand,trace:true}),next);
  console.log(seed,word.written.clean,control.pronunciation,word.pronunciation,word.trace.selection.selectedAttempt);
}
