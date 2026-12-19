import * as branch from "../../../../src/index.ts";
import * as main from "<main checkout>/src/index.ts";
const R: Record<string, string> = { "i:": "ee", "ɪ": "i", "ɛ": "e", "ə": "uh", "ɜ": "ur", "ɚ": "ur", "æ": "a", "ɑ": "ah", "ɔ": "aw", "ʊ": "uu", "u": "oo", "ʌ": "u", "eɪ": "ay", "aɪ": "igh", "əʊ": "oh", "ɔɪ": "oy", "aʊ": "ow",
  j: "y", "ŋ": "ng", "θ": "th", "ð": "dh", "ʒ": "zh", "ʃ": "sh", "tʃ": "ch", "dʒ": "j" };
const respell = (w: any) => w.syllables.map((s: any) => { const t = [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => R[p.sound] ?? p.sound).join(""); return s.stress === "ˈ" && w.syllables.length > 1 ? t.toUpperCase() : t; }).join("-");
const N = 100000; let changed = 0, soundChanged = 0; const oneMain = new Map<string, number>(), oneBranch = new Map<string, number>();
const rows: string[] = [];
for (let seed = 0; seed < N; seed++) {
  const a: any = main.generateWord({ seed, morphology: true }), b: any = branch.generateWord({ seed, morphology: true });
  for (const [m, w] of [[oneMain, a], [oneBranch, b]] as const) if (w.written.clean.length === 1) m.set(w.written.clean + " " + respell(w), (m.get(w.written.clean + " " + respell(w)) ?? 0) + 1);
  if (a.written.clean !== b.written.clean) { changed++; if (rows.length < 24 && seed % 37 === 0) rows.push(`| ${seed} | ${a.written.clean} | ${respell(a)} | ${b.written.clean} | ${respell(b)} |`); }
  if (a.pronunciation !== b.pronunciation) soundChanged++;
}
console.log(`changed spelling ${(100 * changed / N).toFixed(1)}%, changed sounds ${(100 * soundChanged / N).toFixed(1)}%`);
console.log("one-letter words main:", JSON.stringify([...oneMain]), " branch:", JSON.stringify([...oneBranch]));
console.log("| seed | main | sounds | branch | sounds |\n|--:|---|---|---|---|\n" + rows.join("\n"));
