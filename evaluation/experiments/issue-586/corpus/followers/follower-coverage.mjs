import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [baseline, candidate, profileId, out, mode = "maximum"] =
  process.argv.slice(2);
const load = (root, file) => import(pathToFileURL(resolve(root, file)));
const [{ generateWord: old, createSeededRng: oldRng }, api, { isVowelChar }] =
  await Promise.all([
    load(baseline, "src/index.ts"),
    load(candidate, "src/index.ts"),
    load(candidate, "src/utils/letters.ts"),
  ]);
const protocol = JSON.parse(
  readFileSync(join(candidate, "evaluation/quality/protocol.json"))
);
// A separate stream of per-word seeds reproduces the reviewer’s sampling style.
assert.ok(mode === "realized" || mode === "maximum");
const sensitivity = profileId === "lexicon-bare-independent";
const profile = sensitivity
  ? {
      options: { mode: "lexicon", morphology: false },
      seeds: { development: [1000000] },
    }
  : protocol.profiles.find((p) => p.id === profileId);
assert.ok(profile);
const { doubling } = api.englishConfig,
  medial = doubling.medialOnset,
  policy = medial.closureSpellings;
const labels = { k: "ck", tʃ: "tch", dʒ: "dg" };
const ruleBySound = new Map(
  policy.forms.map((f) => [
    f.phoneme,
    {
      allowBeforeTenseFinal: f.allowBeforeTenseFinal,
      ...(f.phoneme === "dʒ"
        ? {
            beforeVowelLetters: f.beforeVowelLetters,
            requireFollowingConsonant: f.requireFollowingConsonant,
          }
        : {}),
    },
  ])
);
const any = { two: 100, three: 100, longer: 100 };
const maxApi =
  mode === "maximum"
    ? api.createGenerator({
        ...api.englishConfig,
        doubling: {
          ...doubling,
          medialOnset: {
            ...medial,
            closureSpellings: {
              ...policy,
              forms: policy.forms.map((f) =>
                f.phoneme === "dʒ"
                  ? f
                  : {
                      ...f,
                      beforeVowelLetters: undefined,
                      probabilityByVowelLetters: undefined,
                      probability: any,
                    }
              ),
            },
          },
        },
      })
    : api;
function surfaceGroups(word) {
  const ledger = word.trace.baseSpelling;
  const root = word.lexical.root;
  const cells = ledger.cells;
  const groups = new Map();
  for (const [i, cell] of cells.entries()) {
    const o = cell.origin;
    const ids = o.kind === "rewrite" ? o.sourceUnitIds : [o.unitId];
    if (ids.length !== 1) continue;
    const phones = ledger.units[ids[0]].phoneIds;
    if (phones.length !== 1) continue;
    const id = phones[0],
      group = groups.get(id) ?? { text: "", first: i, last: i };
    group.text += cell.text;
    group.last = i;
    groups.set(id, group);
  }
  const positions = [];
  const written = ledger.surface;
  for (const phone of ledger.phones) {
    const rule = ruleBySound.get(phone.soundAtSpelling);
    if (!rule || phone.segment !== "onset" || !phone.syllableIndex) continue;
    const left = root[phone.syllableIndex - 1],
      right = root[phone.syllableIndex];
    if (
      !left.stress ||
      left.coda.length ||
      left.nucleus.length !== 1 ||
      right.onset.length !== 1 ||
      !right.nucleus.length
    )
      continue;
    const prev = groups.get(phone.id - 1),
      current = groups.get(phone.id),
      next = groups.get(phone.id + 1);
    if (
      !prev ||
      !current ||
      !next ||
      prev.text !== policy.nucleusSpellings[left.nucleus[0].sound] ||
      prev.last + 1 !== current.first ||
      current.last + 1 !== next.first ||
      !isVowelChar(written[next.first], next.first, written)
    )
      continue;
    const assembled = word.syllables,
      final = (word.lexical.rootSyllableStart ?? 0) + phone.syllableIndex;
    if (
      !assembled[final - 1]?.stress ||
      assembled[final - 1].nucleus[0]?.sound !== left.nucleus[0].sound ||
      left.nucleus[0].reduced
    )
      continue;
    let end = next.first;
    while (end < written.length && isVowelChar(written[end], end, written))
      end++;
    const letters = written.slice(next.first, end);
    if (rule.beforeVowelLetters && !rule.beforeVowelLetters.includes(letters))
      continue;
    if (rule.requireFollowingConsonant && end === written.length) continue;
    const following = ledger.phones[phone.id + 1];
    if (following.segment !== "nucleus") continue;
    const tense = right.nucleus[0].tense || assembled[final]?.nucleus[0]?.tense;
    const exception = rule.allowBeforeTenseFinal;
    const ownedFinal =
      next.text === written.slice(next.first) &&
      next.last === written.length - 1;
    if (
      tense &&
      !(
        exception &&
        assembled[final]?.nucleus[0]?.sound === following.soundAtSpelling &&
        exception.phoneme === following.soundAtSpelling &&
        ownedFinal &&
        exception.spellings.includes(next.text)
      )
    )
      continue;
    positions.push({
      t: labels[phone.soundAtSpelling],
      p: phone.id,
      form: current.text,
      prev: left.nucleus[0].sound,
      vowel: prev.text,
      follower: next.text,
      vowelRun: letters,
      tenseException: !!tense,
    });
  }
  return positions;
}

const counts = {};
for (const seed of profile.seeds.development) {
  const oldRand = oldRng(seed),
    newRand = api.createSeededRng(seed);
  for (
    let draw = 0;
    draw < (sensitivity ? 60000 : protocol.wordsPerReplicate);
    draw++
  ) {
    const before = old({
      ...profile.options,
      ...(sensitivity ? { seed: seed + draw } : { rand: oldRand }),
      trace: true,
    });
    const after = maxApi.generateWord({
      ...profile.options,
      ...(sensitivity ? { seed: seed + draw } : { rand: newRand }),
      trace: true,
    });
    assert.equal(before.trace.random.key, after.trace.random.key);
    const slots = surfaceGroups(before),
      next = surfaceGroups(after);
    for (const slot of slots) {
      if (slot.t === "dg") continue;
      const oth = next.find((r) => r.p === slot.p && r.t === slot.t);
      assert.ok(oth);
      assert.equal(oth.vowelRun, slot.vowelRun);
      const length = Math.min(4, before.lexical.root.length);
      const key = JSON.stringify([
        slot.t,
        slot.vowelRun,
        length,
        slot.form,
        oth.form,
      ]);
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }
}
mkdirSync(out, { recursive: true });
writeFileSync(
  join(out, profileId + ".json"),
  JSON.stringify(counts, null, 2) + "\n"
);
console.log(profileId, "complete");
