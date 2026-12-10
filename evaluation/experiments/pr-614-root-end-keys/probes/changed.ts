// #604 W5 hard c: every word the change alters, end to end through the public API, for one writer.
//   BEFORE=<checkout> AFTER=<checkout> bun changed.ts --out <dir> [--writer fitted-pair-trigram] [--first 3604000]
//     [--suffixed 5000] [--words 5000] [--roots 20000]
// Writes, as TSV (seed, sounds, parts before, parts after, word before, word after, fault before, sounds after):
//   <dir>/<writer>-suffixed.tsv   the changed words among the first `suffixed` words with a suffix (before);
//   <dir>/<writer>-words.tsv      the changed words among the first `words` words;
//   <dir>/<writer>-roots.tsv      the changed bare roots (`morphology: false`) among the first `roots`.
// "fault before" names each group the letter after it misreads in the word before (the check in
// `fitted-pair-trigram.test.ts`): `c` for /k/ before e, i or y, `c` or `sc` for /s/ before a, o or u.
import { writeFileSync } from "node:fs";

const BEFORE = process.env.BEFORE, AFTER = process.env.AFTER;
if (!BEFORE || !AFTER) throw new Error("Set BEFORE and AFTER to two checkouts of unglish/word-generator.");
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const OUT = arg("out", "."), WRITER = arg("writer", "fitted-pair-trigram"), FIRST = Number(arg("first", "3604000"));
const SUFFIXED = Number(arg("suffixed", "5000")), WORDS = Number(arg("words", "5000")), ROOTS = Number(arg("roots", "20000"));

async function generatorAt(repo: string) {
  const { createGenerator, englishConfig } = await import(`${repo}/src/index.ts`);
  if (WRITER === "legacy") return createGenerator(englishConfig);
  const doubling = { ...englishConfig.doubling };
  delete doubling.medialOnset;
  return createGenerator({ ...englishConfig, writer: WRITER, gapSpellings: [], doubling });
}
const before = await generatorAt(BEFORE), after = await generatorAt(AFTER);

const part = (word: any, role: string) => word.trace?.morphology?.realization?.assembledParts.find((p: any) => p.role === role)?.text;
const parts = (word: any) => word.trace?.morphology?.realization?.assembledParts.map((p: any) => p.text).join("·") ?? word.written.clean;
function letterGroups(word: any): { letters: string; sounds: string[] }[] {
  const { units, phones } = word.trace.baseSpelling;
  const groups: { letters: string; sounds: string[] }[] = [];
  units.forEach((unit: any, i: number) => {
    const sound = phones[i].soundAtSpelling;
    if (unit.selected) groups.push({ letters: unit.selected, sounds: [sound] });
    else groups.at(-1)!.sounds.push(sound);
  });
  return groups;
}
function misreadGroups(word: any): string[] {
  const attached = (part(word, "root") ?? word.written.clean) + (part(word, "suffix") ?? "");
  let offset = 0;
  return letterGroups(word).flatMap(({ letters, sounds }) => {
    const at = offset;
    offset += letters.length;
    if (sounds.length !== 1 || attached.slice(at, offset) !== letters) return [];
    const next = attached.slice(offset, offset + 1);
    const hard = sounds[0] === "k" && letters.endsWith("c") && /^[eiy]$/.test(next);
    const soft = sounds[0] === "s" && /^s?c$/.test(letters) && /^[aou]$/.test(next);
    return hard || soft ? [`${letters} /${sounds[0]}/ before ${next}`] : [];
  });
}

const HEADER = "seed\tsounds\tparts before\tparts after\tword before\tword after\tfault before\tsounds after (if different)";
function row(seed: number, a: any, b: any): string {
  return [seed, a.pronunciation, parts(a), parts(b), a.written.clean, b.written.clean, misreadGroups(a).join("; "),
    a.pronunciation === b.pronunciation ? "" : b.pronunciation].join("\t");
}
function summary(label: string, rows: string[], total: number) {
  const faulty = rows.filter((r) => r.split("\t")[6] !== "").length;
  console.log(`${WRITER} ${label}: ${rows.length} of ${total} changed, ${faulty} of them had a misread group before`);
}

const suffixedRows: string[] = [], wordRows: string[] = [];
let suffixed = 0;
for (let seed = FIRST; suffixed < SUFFIXED || seed < FIRST + WORDS; seed++) {
  const a = before.generateWord({ seed, trace: true }), b = after.generateWord({ seed, trace: true });
  const changed = a.written.clean !== b.written.clean || a.pronunciation !== b.pronunciation;
  if (seed < FIRST + WORDS && changed) wordRows.push(row(seed, a, b));
  if (suffixed < SUFFIXED && part(a, "suffix") !== undefined) {
    suffixed++;
    if (changed) suffixedRows.push(row(seed, a, b));
  }
}
const rootRows: string[] = [];
for (let seed = FIRST; seed < FIRST + ROOTS; seed++) {
  const a = before.generateWord({ seed, trace: true, morphology: false }), b = after.generateWord({ seed, trace: true, morphology: false });
  if (a.written.clean !== b.written.clean || a.pronunciation !== b.pronunciation) rootRows.push(row(seed, a, b));
}
writeFileSync(`${OUT}/${WRITER}-suffixed.tsv`, [HEADER, ...suffixedRows].join("\n") + "\n");
writeFileSync(`${OUT}/${WRITER}-words.tsv`, [HEADER, ...wordRows].join("\n") + "\n");
writeFileSync(`${OUT}/${WRITER}-roots.tsv`, [HEADER, ...rootRows].join("\n") + "\n");
summary(`first ${SUFFIXED} suffixed words from ${FIRST}`, suffixedRows, SUFFIXED);
summary(`first ${WORDS} words from ${FIRST}`, wordRows, WORDS);
summary(`first ${ROOTS} bare roots from ${FIRST}`, rootRows, ROOTS);
