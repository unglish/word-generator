// The three gaps for one or more spellers: on the fixed-sound roots (sites only; every other root cannot count) and
// on the dictionary's own sounds respelled, 3 draws per root, seeds as the inventory's dict-respell.ts.
//   REPO=… ALIGNED=… bun measure.ts fixed.jsonl shipped,F,…  > out.json
import { aligned, createSeededRng, readFixed, soundsOfAligned, soundsOfSyllables, spellStream, type RootSound } from "./common.ts";
import { GapTally, anySite, gapsOf } from "./gaps.ts";
import { groupsOf } from "./model.ts";
import { makeSpeller } from "./variants.ts";
const [fixedPath, names] = process.argv.slice(2);
const roots = readFixed(fixedPath);
const result: Record<string, any> = {};
// Dictionary own spellings.
{
  const t = new GapTally();
  for (const r of aligned) {
    const sounds = soundsOfAligned(r); let at = 0;
    const groups = r.pairs.map((p) => { const g: [string, number[]] = [p.letters, p.sounds.map(() => at++)]; return g; });
    t.add(gapsOf(sounds, groups));
  }
  result.dictionary = t.row();
}
/** Dictionary sounds in syllable order (a swap such as `le` /ə l/ is respelled in sound order), as dict-respell.ts. */
const ORDER = ["onset", "nucleus", "coda"];
const dictSounds: RootSound[][] = aligned.map((r) => [...soundsOfAligned(r)].sort((a, b) => a.syl - b.syl || ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot)));
for (const name of names.split(",")) {
  const spell = makeSpeller(name);
  const t0 = performance.now();
  const fixed = new GapTally();
  for (const r of roots) {
    const sounds = soundsOfSyllables(r.syl);
    if (!anySite(sounds)) { fixed.roots++; continue; }
    fixed.add(gapsOf(sounds, groupsOf(spell(sounds, spellStream(r))), r.following));
  }
  const dict = new GapTally(); let seed = 0;
  for (const sounds of dictSounds) {
    for (let d = 0; d < 3; d++) {
      seed++;
      if (!anySite(sounds)) continue;
      try { dict.add(gapsOf(sounds, groupsOf(spell(sounds, createSeededRng(seed))))); } catch { /* a sound outside the inventory */ }
    }
  }
  result[name] = { fixed: fixed.row(), fixedBy: fixed.fslzk.by, dictRespelled: dict.row(), seconds: +((performance.now() - t0) / 1000).toFixed(1) };
  console.error(name, JSON.stringify(result[name]));
}
console.log(JSON.stringify(result, null, 1));
