// bun sample.ts BASE CANDIDATE FIRST COUNT [minRootSyllables]
const [BASE, CAND, FIRST, COUNT, MIN = "0"] = process.argv.slice(2);
const a = await import(`${BASE}/src/index.ts`);
const b = await import(`${CAND}/src/index.ts`);
const lvl = (s: any) => (s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U");
const snd = (r: any[]) => r.map((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join("")).join(".");
const cons = (r: any[]) => r.map((s) => [...s.onset, "_", ...s.coda].map((p: any) => p.sound ?? p).join("")).join(".");
function kind(x: any, y: any) {
  if (x.written.clean === y.written.clean && x.pronunciation === y.pronunciation) return "same";
  const rx = x.lexical.root, ry = y.lexical.root;
  if (cons(rx) !== cons(ry)) return "different root";
  if (snd(rx) === snd(ry)) return "stress only";
  return "vowels + stress";
}
const rows: string[] = [];
let seed = Number(FIRST);
while (rows.length < Number(COUNT)) {
  const x = a.generateWord({ seed }), y = b.generateWord({ seed });
  if (Math.max(x.lexical.root.length, y.lexical.root.length) >= Number(MIN)) {
    const k = kind(x, y);
    const p = (w: any) => w.lexical.root.map(lvl).join("");
    rows.push(`| ${seed} | ${x.written.clean} | /${x.pronunciation}/ | ${p(x)} | ${y.written.clean} | /${y.pronunciation}/ | ${p(y)} | ${k} |`);
  }
  seed++;
}
console.log("| Seed | Before | IPA | Root stress | After | IPA | Root stress | Change |\n| ---: | --- | --- | --- | --- | --- | --- | --- |");
console.log(rows.join("\n"));
