import assert from 'node:assert/strict';
import { isDeepStrictEqual as equal } from 'node:util';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [baseline, candidate, profileName, out, limit] = process.argv.slice(2);
const moduleFrom = (root, file) => import(pathToFileURL(resolve(root, file)));
const [oldApi, newApi, { isVowelChar }] = await Promise.all([
  moduleFrom(baseline, 'src/index.ts'), moduleFrom(candidate, 'src/index.ts'),
  moduleFrom(candidate, 'src/utils/letters.ts'),
]);
const protocolAt = root => JSON.parse(readFileSync(join(root, 'evaluation/quality/protocol.json')));
const protocol = protocolAt(candidate);
assert.deepEqual(protocol, protocolAt(baseline));
const profile = protocol.profiles.find(p => p.id === profileName);
assert.ok(profile);
const count = limit === undefined ? protocol.wordsPerReplicate : Number(limit);
const policy = newApi.englishConfig.doubling.medialOnset.closureSpellings;
const ruleBySound = new Map(policy.forms.map(f => [f.phoneme, f]));
const labels = { k: 'ck', 'tʃ': 'tch', 'dʒ': 'dg' };
const rule = 'medialClosureSpelling';
const counts = {};
const followerCounts = {};
const bump = (table, key) => { table[key] = (table[key] ?? 0) + 1; };
const stats = { profile: profile.id, options: profile.options, draws: 0, identicalCompletePayloads: 0, changes: 0,
  fieldsDifferingOnChangedWords: {}, templates: {}, spellings: {}, countsByVowel: {}, seeds: [], controls: {} };
const changed = [];
const allowedTraceChanges = new Set(['baseSpelling','graphemeSelections','orthography','repairs','morphology','spellingBudgets','summary']);
function surfaceGroups(word) {
  const ledger = word.trace.baseSpelling;
  const root = word.lexical.root;
  const cells = ledger.cells;
  const groups = new Map();
  for (const [i, cell] of cells.entries()) {
    const o = cell.origin;
    const ids = o.kind === 'rewrite' ? o.sourceUnitIds : [o.unitId];
    if (ids.length !== 1) continue;
    const phones = ledger.units[ids[0]].phoneIds;
    if (phones.length !== 1) continue;
    const id = phones[0], group = groups.get(id) ?? { text: '', first: i, last: i };
    group.text += cell.text;
    group.last = i;
    groups.set(id, group);
  }
  const positions = [];
  const written = ledger.surface;
  for (const phone of ledger.phones) {
    const rule = ruleBySound.get(phone.soundAtSpelling);
    if (!rule || phone.segment !== 'onset' || !phone.syllableIndex) continue;
    const left = root[phone.syllableIndex - 1], right = root[phone.syllableIndex];
    if (!left.stress || left.coda.length || left.nucleus.length !== 1 || right.onset.length !== 1 || !right.nucleus.length) continue;
    const prev = groups.get(phone.id - 1), current = groups.get(phone.id), next = groups.get(phone.id+1);
    if (!prev || !current || !next || prev.text !== policy.nucleusSpellings[left.nucleus[0].sound] ||
        prev.last + 1 !== current.first || current.last + 1 !== next.first || !isVowelChar(written[next.first],next.first,written)) continue;
    const assembled = word.syllables, final = (word.lexical.rootSyllableStart ?? 0) + phone.syllableIndex;
    if (!assembled[final-1]?.stress || assembled[final-1].nucleus[0]?.sound !== left.nucleus[0].sound ||
        left.nucleus[0].reduced) continue;
    let end = next.first;
    while (end < written.length && isVowelChar(written[end], end, written)) end++;
    const letters = written.slice(next.first, end);
    if (rule.beforeVowelLetters && (!rule.beforeVowelLetters.includes(letters) || end-1 > next.last)) continue;
    if (rule.requireFollowingConsonant && end === written.length) continue;
    const following = ledger.phones[phone.id + 1];
    if (following.segment !== 'nucleus') continue;
    const tense = right.nucleus[0].tense || assembled[final]?.nucleus[0]?.tense;
    const exception = rule.allowBeforeTenseFinal;
    const ownedFinal = next.text === written.slice(next.first) && next.last === written.length - 1;
    if (tense && !(exception && assembled[final]?.nucleus[0]?.sound === following.soundAtSpelling &&
        exception.phoneme === following.soundAtSpelling && ownedFinal && exception.spellings.includes(next.text))) continue;
    positions.push({ t: labels[phone.soundAtSpelling], p: phone.id, form: current.text, prev: left.nucleus[0].sound,
      vowel: prev.text, follower: next.text, vowelRun: letters, tenseException: !!tense });
  }
  return positions;
}
function measure(side, positions) {
  for (const p of positions) {
    const forms = (counts[p.t] ??= {})[side] ??= {};
    bump(forms,p.form);
    const follower = ((followerCounts[p.t] ??= {})[p.vowelRun] ??= {})[side] ??= {};
    bump(follower,p.form);
  }
}
function changedFields(old, current) {
  return [...new Set([...Object.keys(old), ...Object.keys(current)])].filter(k => !equal(old[k],current[k]));
}
function editsOf(word) { return word.trace.baseSpelling.edits.filter(e => e.rule === rule); }
function verifyAndRecord(old, current, beforePositions, afterPositions, seed, draw) {
  const traceFields = changedFields(old.trace,current.trace);
  const fields = changedFields(old,current);
  assert.deepEqual(fields.sort(), ['trace','written']);
  assert.ok(traceFields.every(f => allowedTraceChanges.has(f)), 'unexpected trace fields ' + traceFields.join(','));
  for (const f of traceFields) bump(stats.fieldsDifferingOnChangedWords,f);
  assert.notDeepEqual(old.written.clean, current.written.clean);
  const edits = editsOf(current);
  assert.ok(edits.length); assert.equal(editsOf(old).length,0);
  const inputs = edits.map(e => e.input.map(c => c.origin.unitId));
  const choiceIds = inputs.map(ids => current.trace.baseSpelling.units[ids[0]].choiceId);
  assert.equal(current.trace.graphemeSelections.length,old.trace.graphemeSelections.length);
  for (const [i,choice] of old.trace.graphemeSelections.entries()) {
    const next=current.trace.graphemeSelections[i];
    if (choiceIds.includes(i)) {
      const {letterRespelled:oldRespelling,...original}=choice;
      const {letterRespelled:replacement,...retained}=next;
      assert.equal(oldRespelling,undefined); assert.equal(replacement.rule,rule); assert.deepEqual(retained,original);
    } else assert.deepEqual(next,choice);
  }
  assert.deepEqual(current.trace.repairs.filter(r => r.rule !== rule), old.trace.repairs);
  assert.deepEqual(current.trace.baseSpelling.edits.filter(e=>e.rule!==rule),old.trace.baseSpelling.edits);
  for (const key of ['units','phones','certificates']) assert.deepEqual(current.trace.baseSpelling[key],old.trace.baseSpelling[key]);
  const visible = edits.map((edit, i) => {
    assert.equal(new Set(inputs[i]).size,1);
    const pos = afterPositions.find(p=>p.p===choiceIds[i]);
    assert.ok(pos, 'edit is outside independently screened contexts: ' + current.written.clean);
    assert.equal(pos.form,edit.after);
    assert.equal(current.trace.graphemeSelections[choiceIds[i]].doubling?.attempted,false, 'closure re-rolled an initial decision');
    bump(stats.spellings,edit.after); bump(stats.countsByVowel,pos.prev+'/'+edit.after);
    return { rule:edit.rule, before:edit.before, after:edit.after, start:edit.start, selection:choiceIds[i], ownerUnit:inputs[i][0] };
  });
  const parts = w=>w.trace.morphology?.realization?.emittedParts ?? null;
  const template = current.trace.morphology?.template ?? 'bare';
  bump(stats.templates,template);
  changed.push({profile:profile.id,seed,draw,key:current.trace.random.key,before:old.written.clean,after:current.written.clean,
    beforeHyphenated:old.written.hyphenated,afterHyphenated:current.written.hyphenated,beforeBase:old.trace.baseSpelling.surface,
    afterBase:current.trace.baseSpelling.surface,beforeParts:parts(old),afterParts:parts(current),pronunciation:current.pronunciation,
    template,edits:visible,beforePositions,afterPositions});
}
for(const seed of profile.seeds.development) {
  const a=oldApi.createSeededRng(seed), b=newApi.createSeededRng(seed);
  const keys=createHash('sha256'), beforeHash=createHash('sha256'), afterHash=createHash('sha256');
  let exact=0;
  for(let draw=0;draw<count;draw++) {
    const old=oldApi.generateWord({...profile.options,rand:a,trace:true}), current=newApi.generateWord({...profile.options,rand:b,trace:true});
    const key=current.trace.random.key; assert.equal(key,old.trace.random.key);
    keys.update(key+'\n'); beforeHash.update(old.written.clean+'\n'); afterHash.update(current.written.clean+'\n');
    const before=surfaceGroups(old);
    const same=equal(old,current);
    const after=same?before:surfaceGroups(current);
    measure('before',before); measure('after',after);
    if (same) {
      exact++;
      for (const p of after) {
        const label=p.t+'/'+p.form;const examples=stats.controls[label] ??= [];
        if(examples.length<3) examples.push({seed,draw,key,word:current.written.clean,pronunciation:current.pronunciation,context:p});
      }
    } else {
      try { verifyAndRecord(old,current,before,after,seed,draw); }
      catch (error) { console.error(profileName,seed,draw,key,old.written.clean,current.written.clean,old.trace?.repairs,current.trace?.repairs); throw error; }
    }
  }
  stats.draws+=count; stats.identicalCompletePayloads+=exact; stats.changes+=count-exact;
  stats.seeds.push({seed,draws:count,identical:exact,changed:count-exact,keys:keys.digest('hex'),
    baselineWords:beforeHash.digest('hex'),candidateWords:afterHash.digest('hex')});
}
stats.coverage=counts;
stats.coverageByFollower=followerCounts;
for(const rows of Object.values(counts)) assert.equal(Object.values(rows.before).reduce((a,b)=>a+b,0),Object.values(rows.after).reduce((a,b)=>a+b,0));
assert.equal(changed.length,stats.changes);
mkdirSync(out,{recursive:true});
writeFileSync(join(out,profileName+'.json'),JSON.stringify(stats,null,2)+'\n');
writeFileSync(join(out,profileName+'-changes.json'),JSON.stringify(changed)+'\n');
console.log(profileName,stats.identicalCompletePayloads,stats.changes,JSON.stringify(stats.spellings));
