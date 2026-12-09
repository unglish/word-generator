// Of the 5,000 fixed roots (seeds 604000 + 25*i), how many control spellings changed, and how many of those roots
// hold a two-sound sequence the control table dropped (so the control draws one number fewer from its stream).
//   REPO=$PWD BEFORE=<before-tree> bun control-shift.ts
import { after, before, clean, rootOf, soundList } from "./common.ts";
const tb = (await import(`${process.env.BEFORE}/src/core/writers/fitted-writer-data.ts`)).loadFittedWriterTable();
const ta = (await import(`${process.env.REPO}/src/core/writers/fitted-writer-data.ts`)).loadFittedWriterTable();
const gone = new Set(Object.keys(tb.sequences).filter((k) => !ta.sequences[k]));
let changed = 0, withGone = 0, changedWithGone = 0;
for (let i = 0; i < 5000; i++) {
  const seed = 604_000 + 25 * i; const root = rootOf(seed); const s = soundList(root);
  const has = s.slice(1).some((x, j) => gone.has(`${s[j]} ${x}`)); if (has) withGone++;
  if (clean(before, "control", root, seed) !== clean(after, "control", root, seed)) { changed++; if (has) changedWithGone++; }
}
console.log(JSON.stringify({ droppedSequences: [...gone], changed, rootsWithDroppedSequence: withGone, changedWithDroppedSequence: changedWithGone }));
