import { createGenerator, englishConfig } from "../../../src/index.js";
import "../../../src/core/engines/sound-first.js";
const N = 20000, BASE = 9000000;
const engines: Record<string, any> = {
  "joint-rime-onset": createGenerator(englishConfig),
  "sound-first": createGenerator({ ...englishConfig, rootEngine: "sound-first" } as any),
};
const TENSE_NG = new Set(["i:", "əʊ", "eɪ", "u", "aɪ", "aʊ", "ɜ", "ɔɪ"]);
const TENSE_R = new Set(["i:", "əʊ", "eɪ", "aɪ", "u"]);
const LONG = new Set(["i:", "u", "eɪ", "aɪ", "əʊ", "aʊ", "ɔɪ"]);
const OBSTR = new Set(["p","b","t","d","k","g","f","v","s","z","θ","ð","ʃ","ʒ","tʃ","dʒ"]);
const out: Record<string, Record<string, number | string>> = {};
for (const [name, gen] of Object.entries(engines)) {
  const c: Record<string, number> = {};
  const ex: Record<string, string[]> = {};
  const hit = (k: string, w?: any) => { c[k] = (c[k] ?? 0) + 1; if (w) { (ex[k] ??= []); if (ex[k].length < 4) ex[k].push(`${w.written.clean} /${w.pronunciation}/`); } };
  const rules: Record<string, number> = {};
  let syl = 0, attempts = 0, bare = 0, letters = 0, fallback = 0;
  const t0 = performance.now();
  for (let s = BASE; s < BASE + N; s++) {
    const w = gen.generateWord({ seed: s, trace: true }) as any;
    const tr = w.trace;
    const stage = tr.stages.find((x: any) => x.name === "repairNucleusWordPositions");
    const root: any[] = stage.after;
    const fin: any[] = w.syllables.map((y: any) => ({ onset: y.onset.map((p: any) => p.sound), nucleus: y.nucleus.map((p: any) => p.sound), coda: y.coda.map((p: any) => p.sound) }));
    const written: string = w.written.clean;
    const isBare = tr.morphology?.template === "bare" || !tr.morphology;
    syl += fin.length; letters += written.length; attempts += tr.selection.attemptsExecuted; if (isBare) bare++;
    if (tr.selection.status === "fallback") fallback++;
    const once = new Set<string>();
    const word = (k: string) => { if (!once.has(k)) { once.add(k); hit(k, w); } };
    root.forEach((y, i) => {
      const nu = y.nucleus[0], co = y.coda, next = root[i + 1], last = i === root.length - 1;
      if (TENSE_NG.has(nu) && co[0] === "ŋ") word("463 tense V + ŋ (root)");
      if (TENSE_R.has(nu) && co[0] === "r") word("497 tense V + coda r");
      if ((nu === "ə" || nu === "ʌ") && co[0] === "r") word("497 ə/ʌ + coda r");
      if (last && nu === "ɚ" && co.length === 1 && co[0] === "l") word("497 final ɚl");
      if (last && co.length >= 2 && (co.at(-1) === "s" || co.at(-1) === "z")) word("484 root-final C+s/z");
      if (last && co.length >= 2 && co.at(-1) === "t" && ["k","p","f"].includes(co.at(-2)) && LONG.has(nu)) word("539 long V + kt/pt/ft");
      if (next) {
        if (co.length && next.onset.length === 1 && next.onset[0] === "h" && ["s","z","ʒ","k","t","p","g"].includes(co.at(-1))) word("514 C.h false digraph exposure");
        if (co.length === 1 && OBSTR.has(co[0]) && next.onset.length === 1 && next.onset[0] === "j" && !["u","ʊ","ə","ɚ"].includes(next.nucleus[0])) word("538 obstruent.j + full V");
        if (co.length === 1 && next.onset.length === 1) {
          const j = co[0] + "." + next.onset[0];
          if (["ŋ.g","ŋ.k","n.k","n.g"].includes(j)) hit("558 join " + j);
          if (["dʒ.g","dʒ.d"].includes(j)) word("534 dʒ.g / dʒ.d join");
        }
        if (co.length === 0 && next.onset.length === 0) word("hiatus inside root");
      }
    });
    const f0 = fin[0];
    if (f0.onset.length === 0 && f0.nucleus[0] === "ʊ") word("500 initial ʊ");
    if (f0.onset.length === 0 && f0.nucleus[0] === "u") word("500 initial u");
    if (f0.onset.length === 1 && f0.onset[0] === "j" && f0.nucleus[0] !== "u") word("500 initial j + non-u");
    if (f0.onset[0] === "ð") word("511 initial ð");
    if (fin.some((y) => y.nucleus[0] === "ʊ" && (y.coda[0] === "n" || y.coda[0] === "m"))) word("500 ʊ + n/m");
    if (isBare && fin.length >= 4) {
      hit("503 bare 4+ syl words");
      if (fin.some((y, i) => i >= 2 && y.nucleus[0] === fin[i-1].nucleus[0] && y.nucleus[0] === fin[i-2].nucleus[0])) word("503 same-vowel triple (bare 4+)");
    }
    const gs: any[] = tr.graphemeSelections ?? [];
    gs.forEach((g, i) => {
      const e = g.emitted ?? g.selected;
      if (g.phoneme === "ʃ" && g.position === "coda" && e === "ch") word("488 coda ʃ → ch");
      if (g.phoneme === "v" && e === "f") word("507 v → f");
      if (g.phoneme === "v" && e === "ph") word("507 v → ph");
      if (g.phoneme === "k" && e === "ch") word("536 k → ch");
      if (g.phoneme === "k" && e === "lk") word("547 k → lk");
      if (g.phoneme === "k" && e === "q") word("486 k → bare q (selection)");
      if (g.phoneme === "dʒ" && g.position === "onset" && e === "g") { const n = gs[i + 1]; const ne = n ? (n.emitted ?? n.selected) : ""; if (/^[aou]/.test(ne)) word("504 soft g before a/o/u"); }
    });
    if (/q(?!u)/.test(written)) word("486 q without u (surface)");
    if (/kw/.test(written)) word("486 kw (surface)");
    if (/(.)\1\1/.test(written)) word("474 triple letter");
    if (isBare) {
      const lf = fin.at(-1)!;
      if (lf.coda.length >= 2 && lf.coda.at(-1) === "s" && lf.coda.at(-2) === "k") { hit("510 bare root-final ks"); if (written.endsWith("x")) hit("510 …spelled x"); }
      if (lf.coda.at(-1) === "g" && written.endsWith("ge")) word("535 final hard g as ge");
    }
    if (w.written.hyphenated.replaceAll("&shy;", "").replaceAll("­", "") !== written) word("557 hyphenated ≠ clean");
    for (const e of tr.baseSpelling?.edits ?? []) rules[e.rule] = (rules[e.rule] ?? 0) + 1;
    const suf = tr.morphology?.suffix;
    if (suf === "tion" || suf === "sion") { hit("462 -tion/-sion words"); if (!/(a|i|u|o|e|c|n|p|r|s)(t|s)ion/.test(written)) word("462 odd letter before -tion"); }
    if (suf === "ary" || suf === "ery") { hit("477 -ary/-ery words"); if (/ɪr\.i:$/.test(w.pronunciation)) word("477 -ary as ɪr.i:"); }
    for (const st of tr.structural ?? []) if (/[hH]iatus/.test(st.event) && st.event !== "morphHiatusDecision") hit("544 structural " + st.event);
  }
  const ms = performance.now() - t0;
  out[name] = { ...Object.fromEntries(Object.entries(c).sort()), "mean syllables": (syl / N).toFixed(3), "mean letters": (letters / N).toFixed(2), "mean attempts": (attempts / N).toFixed(2), "bare share": (bare / N).toFixed(3), "fallback selections": fallback, "ms traced": Math.round(ms) };
  console.log("=== " + name);
  for (const [k, v] of Object.entries(out[name])) console.log(`${String(v).padStart(7)}  ${k}   ${(ex[k] ?? []).join(" · ")}`);
  const top = Object.entries(rules).sort((a, b) => b[1] - a[1]);
  console.log("--- spelling edits by rule (" + top.reduce((a, b) => a + b[1], 0) + " total): " + top.slice(0, 45).map(([k, v]) => `${k}=${v}`).join(", "));
}
