/**
 * Reuse #587's independently specified onset inventory, diagnostic, mode, RNGs
 * and corpus mapping. Requires git fetch origin tag archive/issue-587.
 * From a checkout with dependencies, run once for each --engine:
 * node --import tsx /path/to/boundary-diagnostic.mjs --engine sound-first --checkout . --out /tmp/sound-first.json
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  checkout: { type: 'string', default: '.' }, engine: { type: 'string' }, out: { type: 'string' },
  'words-per-seed': { type: 'string' },
} });
assert.ok(['joint-rime-onset', 'sound-first'].includes(values.engine));
assert.ok(values.out);
const load = (file) => import(pathToFileURL(resolve(values.checkout, file)).href);
const { createGenerator, createSeededRng, englishConfig } = await load('src/index.ts');
if (values.engine === 'sound-first') await load('src/core/engines/sound-first.ts');
const { configClusterLicense, inferSyllables } = await load('evaluation/corpus/syllabified-reference.ts');
const { cmuLegacyEnglishAdapter } = await load('evaluation/corpus/variety-adapter.ts');
const source = execFileSync('git', ['show', 'archive/issue-587:evaluation/experiments/issue-587/audited-onsets.json']);
const onsetSha256 = createHash('sha256').update(source).digest('hex');
assert.equal(onsetSha256, '13e7ae0617996a6dcdca562b0641db953b9eda99a9be8567232e8224a4021004');
const license = configClusterLicense(englishConfig);
const inventories = { minimumThree: new Set(JSON.parse(source)), frozen: new Set(), audited: new Set(), configLicense: license };
const protocol = JSON.parse(readFileSync(resolve(values.checkout, 'evaluation/quality/protocol.json')));
const { options, seeds } = protocol.profiles.find(p => p.id === 'lexicon-bare');
const wordsPerSeed = Number(values['words-per-seed'] ?? protocol.wordsPerReplicate);
assert.ok(Number.isSafeInteger(wordsPerSeed) && wordsPerSeed > 0);
const generator = createGenerator({ ...englishConfig, rootEngine: values.engine });
const names = ['engineDraws','lexical'];
function tally() { return { boundaries: 0, auditedMismatch: 0, strictUnsupported: 0, strictAlternateOnly: 0,
  wordsAuditedMismatch: 0, wordsStrictUnsupported: 0 }; }
function batch() { return { words: 0, polysyllables: 0, engineDraws: tally(), lexical: tally(),
  newlyUnsupportedAtLexical: 0, resolvedAtLexical: 0, newlyMismatchedAtLexical: 0, resolvedMismatchAtLexical: 0 }; }
const perSeed = {};
const witnesses = {};
const unsupported = { engineDraws: {}, lexical: {} };
const lexicalWitnessByCluster = {};
const engineDrawToLexical = { added: {}, removed: {} };
function bump(record, key) { record[key] = (record[key] ?? 0) + 1; }
function inspect(root, counts, stage) {
  const phones = cmuLegacyEnglishAdapter.mapGenerated({ syllables: root });
  const inferred = inferSyllables(phones, 'audited-min3', inventories);
  assert.equal(inferred.status, 'inferred');
  const states = inferred.boundaries.map((b,i) => {
    const from = root[i].coda.length;
    const to = b.chosenCodaSize;
    const run = b.cluster.map(j => phones[j]);
    const guarded = b.splits.find(split => split.licensed && license({
      leftNucleus: phones[b.leftNucleus], rightNucleus: phones[b.rightNucleus], syllableCount: root.length,
      coda: run.slice(0, split.codaSize), onset: run.slice(split.codaSize),
    }));
    const auditedMismatch = from !== to;
    const strictUnsupported = !guarded;
    const strictAlternateOnly = !!guarded && guarded.codaSize !== to;
    const junction = [phones[b.leftNucleus].raw, ...run.slice(0,from).map(p=>p.raw), '.', ...run.slice(from).map(p=>p.raw), phones[b.rightNucleus].raw].join(' ');
    counts.boundaries++;
    counts.auditedMismatch += Number(auditedMismatch);
    counts.strictUnsupported += Number(strictUnsupported);
    counts.strictAlternateOnly += Number(strictAlternateOnly);
    if (strictUnsupported) bump(unsupported[stage], junction);
    return { junction, suppliedCoda: from, auditedCoda: to, strictCoda: guarded?.codaSize ?? null,
      auditedMismatch, strictUnsupported, strictAlternateOnly };
  });
  counts.wordsAuditedMismatch += Number(states.some(s => s.auditedMismatch));
  counts.wordsStrictUnsupported += Number(states.some(s => s.strictUnsupported));
  return states;
}

for (const seed of seeds.development) {
  const rand = createSeededRng(seed);
  const row = perSeed[seed] = batch();
  for (let draw = 0; draw < wordsPerSeed; draw++) {
    const word = generator.generateWord({ ...options, trace: true, rand });
    assert.equal(word.trace.engine, values.engine);
    assert.ok(!word.trace.summary.morphologyApplied);
    const before = word.trace.stages.find(s => s.name === 'engineDraws').after;
    const wrap = sound => ({ sound });
    const input = before.map(({onset,nucleus,coda}) => ({onset:onset.map(wrap), nucleus:nucleus.map(wrap), coda:coda.map(wrap)}));
    const root = word.lexical.root;
    assert.equal(before.length, root.length);
    row.words++;
    row.polysyllables += Number(root.length > 1);
    const initial = inspect(input, row.engineDraws, 'engineDraws');
    const repaired = inspect(root, row.lexical, 'lexical');
    for (let left = 0; left < initial.length; left++) {
      const a = initial[left], b = repaired[left];
      if (b.strictUnsupported) {
        const cluster = b.junction.split(' ').slice(1,-1).join(' ');
        lexicalWitnessByCluster[cluster] ??= { seed, draw, left, spelling: word.written.clean, pronunciation: word.pronunciation, junction: b.junction };
      }
      if (!a.strictUnsupported && b.strictUnsupported) { row.newlyUnsupportedAtLexical++; bump(engineDrawToLexical.added, a.junction+' → '+b.junction); }
      if (a.strictUnsupported && !b.strictUnsupported) { row.resolvedAtLexical++; bump(engineDrawToLexical.removed, a.junction+' → '+b.junction); }
      if (!a.auditedMismatch && b.auditedMismatch) row.newlyMismatchedAtLexical++;
      if (a.auditedMismatch && !b.auditedMismatch) row.resolvedMismatchAtLexical++;
      const wanted = names.flatMap((n,i) => ['strictUnsupported','auditedMismatch','strictAlternateOnly'].filter(k=>[a,b][i][k]).map(k=>n+'/'+k));
      if (a.strictUnsupported !== b.strictUnsupported) wanted.push('repairs/'+(b.strictUnsupported?'newly-unsupported':'resolved'));
      for (const key of wanted) if (!witnesses[key]) {
        witnesses[key] = {seed,draw,left,word:word.written.clean,pronunciation:word.pronunciation,engineDraws:a,lexical:b,
          stages: word.trace.stages.filter(s=>s.after.length===root.length).map(s=>({name:s.name,left:s.after[left],right:s.after[left+1]}))};
      }
    }
  }
}
const totals = batch();
for (const row of Object.values(perSeed)) {
  for (const [k,v] of Object.entries(row)) {
    if (typeof v === 'number') totals[k] += v;
    else for (const [stat,n] of Object.entries(v)) totals[k][stat] += n;
  }
}
const result = {engine:values.engine,profile:'lexicon-bare',seeds:seeds.development,wordsPerSeed, onsetSha256, totals, perSeed, unsupported, engineDrawToLexical, lexicalWitnessByCluster, witnesses};
writeFileSync(values.out, JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(totals));
