// Pair before/after dumps by seed: changed words, spelling budgets exceeded,
// c misreads, and the spelling of /dʒ/ and /ʒ/ by next-letter class.
// Usage: node --import tsx compare.mts <repoRoot> <before.jsonl> <after.jsonl> <pairs_out.tsv>
import { readFileSync, writeFileSync } from "node:fs";

const [repo, beforePath, afterPath, pairsOut] = process.argv.slice(2);
const { measureSpellingBudgets } = await import(`${repo}/src/core/spelling-budget.ts`);
const { englishConfig } = await import(`${repo}/src/config/english.ts`);
const wfc = englishConfig.writtenFormConstraints;

const read = (p: string) => readFileSync(p, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const before = read(beforePath);
const after = read(afterPath);

/** Each grapheme selection with the letter after it in the finished word (or root, then suffix). */
function sites(d: any): { sound: string; emitted: string; next: string }[] {
  const pre = d.pre ?? "";
  const rootW = d.rootW ?? d.w;
  const inWord = d.w.startsWith(pre) && d.w.slice(pre.length).startsWith(rootW);
  let offset = 0;
  return d.gs.map((sel: string) => {
    const [sound, emitted] = sel.split(">");
    const end = offset + emitted.length;
    offset = end;
    const rest = inWord ? d.w.slice(pre.length + end) : rootW.slice(end) || (d.suf ?? "");
    return { sound, emitted, next: rest.slice(0, 1) };
  });
}

const cMisreads = (d: any) => sites(d).filter(({ sound, emitted, next }) =>
  (sound === "k" && emitted.endsWith("c") && /^[eiy]$/.test(next)) ||
  (sound === "s" && /^s?c$/.test(emitted) && /^[aou]$/.test(next))).length;

const tally = (rows: any[]) => {
  const budgets: Record<string, number> = {};
  let c = 0;
  const spellings: Record<string, number> = {};
  for (const d of rows) {
    if (d.error) continue;
    for (const key of measureSpellingBudgets(d.w, wfc).exceeded) budgets[key] = (budgets[key] ?? 0) + 1;
    c += cMisreads(d);
    for (const { sound, emitted, next } of sites(d)) {
      if (sound !== "dʒ" && sound !== "ʒ") continue;
      const where = next === "" ? "end" : /^[eiy]$/.test(next) ? "eiy" : "other";
      const key = `${sound} ${emitted} ${where}`;
      spellings[key] = (spellings[key] ?? 0) + 1;
    }
  }
  return { budgets, c, spellings };
};

let changed = 0;
let threwBefore = 0, threwAfter = 0;
const changedBefore: any[] = [], changedAfter: any[] = [];
const lines: string[] = [];
for (let k = 0; k < before.length; k++) {
  const b = before[k], a = after[k];
  if (b.seed !== a.seed) throw new Error(`seed mismatch at ${k}`);
  threwBefore += b.error ? 1 : 0;
  threwAfter += a.error ? 1 : 0;
  if (b.w === a.w && b.ipa === a.ipa) continue;
  changed++;
  changedBefore.push(b);
  changedAfter.push(a);
  lines.push([b.seed, b.w, a.w, b.ipa, a.ipa, b.ipa === a.ipa ? "same-ipa" : "ipa-changed"].join("\t"));
}
writeFileSync(pairsOut, lines.join("\n") + "\n");
const all = { before: tally(before), after: tally(after) };
const onChanged = { before: tally(changedBefore), after: tally(changedAfter) };
const sameIpa = lines.filter((l) => l.endsWith("same-ipa")).length;
console.log(JSON.stringify({ words: before.length, changed, sameIpa, threwBefore, threwAfter,
  budgetsAll: { before: all.before.budgets, after: all.after.budgets },
  budgetsChanged: { before: onChanged.before.budgets, after: onChanged.after.budgets },
  cMisreads: { before: all.before.c, after: all.after.c },
  spellingsChanged: { before: onChanged.before.spellings, after: onChanged.after.spellings },
}, null, 1));
