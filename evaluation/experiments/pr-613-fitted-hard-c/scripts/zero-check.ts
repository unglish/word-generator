// #604 W5 hard c: the public-API zero-count check of `fitted-pair-trigram.test.ts`, run against any checkout.
//   REPO=<checkout> bun zero-check.ts [--first 3604000] [--count 3000]
// Prints every group the letter after it misreads once the suffix is attached, and the time per word.
const R = process.env.REPO;
if (!R) throw new Error("Set REPO to a checkout of unglish/word-generator.");
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const FIRST = Number(arg("first", "3604000")), COUNT = Number(arg("count", "3000"));
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const doubling = { ...englishConfig.doubling };
delete doubling.medialOnset;
const generator = createGenerator({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling });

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
const part = (word: any, role: string) => word.trace.morphology?.realization?.assembledParts.find((p: any) => p.role === role)?.text;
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
    return hard || soft ? [`${word.written.clean}: ${letters} /${sounds[0]}/ before ${next}`] : [];
  });
}
const t0 = performance.now();
const found: string[] = [];
for (let seed = FIRST; seed < FIRST + COUNT; seed++) for (const m of misreadGroups(generator.generateWord({ seed, trace: true }))) found.push(`${seed} ${m}`);
console.log(`${COUNT} traced words from ${FIRST}: ${found.length} misread groups, ${((performance.now() - t0) / COUNT).toFixed(3)} ms per traced word`);
for (const f of found) console.log("  " + f);
