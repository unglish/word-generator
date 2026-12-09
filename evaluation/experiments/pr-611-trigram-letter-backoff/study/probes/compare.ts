// Before/after for the scouted ideas on generated roots.
//   packets: four fixed packets of 48 (seeds START + 25·i): every row where A or B differs from the trigram.
//   classes: the earlier failure-class detectors on the 5,000 fixed roots (seeds 604000 + 25·i).
// "trigram" is the shipped writer from main; A and B are scratch writers fitted on the same roots.
import { aligned, copy, createSeededRng, rootOf, scratchWriters, SEEDS, shipped, show, writeRoot } from "./common.ts";
import { continuationProb, letterBackoffProb } from "./variants.ts";
const R = process.env.REPO!;
const [mode] = process.argv.slice(2);
const W: Record<string, any> = { trigram: shipped.trigram, legacy: shipped.legacy, ...scratchWriters(aligned, { A: letterBackoffProb, B: continuationProb }).writers };
const spell = (w: string, root: any[], seed: number) => writeRoot(W[w], { syllables: copy(root), rand: createSeededRng(seed) });
if (mode === "packets") {
  for (const start of [604000, 704000, 804000, 904000]) {
    const lines = [`#### Packet ${start}`, "", "| # | Seed | Sounds | trigram | A letter backoff | B continuation |", "| ---: | ---: | --- | --- | --- | --- |"];
    const same = { A: 0, B: 0 };
    SEEDS(start, 48).forEach((seed, i) => {
      const root = rootOf(seed); const t = spell("trigram", root, seed).written.clean, a = spell("A", root, seed).written.clean, b = spell("B", root, seed).written.clean;
      if (a === t) same.A++; if (b === t) same.B++;
      if (a !== t || b !== t) lines.push(`| ${i + 1} | ${seed} | /${show(root)}/ | ${t} | ${a === t ? "(same)" : `**${a}**`} | ${b === t ? "(same)" : `**${b}**`} |`);
    });
    console.log([...lines, "", `Unchanged of 48: A ${same.A}, B ${same.B}.`, ""].join("\n"));
  }
} else if (mode === "classes") {
  const names = ["legacy", "trigram", "A", "B"];
  const controlTable = (await import(`${R}/src/core/writers/fitted-writer-data.ts`)).loadFittedWriterTable();
  const res: Record<string, Record<string, number>> = Object.fromEntries(names.map((n) => [n, {}]));
  const bump = (w: string, k: string) => { res[w][k] = (res[w][k] ?? 0) + 1; };
  const rare = new Set(Object.entries(controlTable.sequences).filter(([, s]: any) => Object.values(s.joint as Record<string, number>).reduce((a, b) => a + b, 0) < 10).map(([k]) => k));
  for (const seed of SEEDS(604000, 5000)) {
    const root = rootOf(seed);
    const phones = root.flatMap((s: any) => (["onset", "nucleus", "coda"] as const).flatMap((segment) => s[segment].map((p: any) => ({ sound: p.sound, segment }))));
    for (const name of names) {
      const out = spell(name, root, seed); const units = out.spelling.current().units.map((u: any) => ({ letters: u.selected as string, phone: u.choiceId as number }));
      const clean = out.written.clean;
      if (/^([b-df-hj-np-tv-z])\1/.test(clean)) bump(name, "doubled consonant at word start");
      if (/q(?!u)/.test(clean)) bump(name, "q without u");
      let pos = 0;
      units.forEach((u: any, idx: number) => {
        const p = phones[u.phone]; const nextLetter = clean[pos + u.letters.length];
        if (p.sound === "s" && u.letters === "c" && !/[eiy]/.test(nextLetter ?? "")) bump(name, "c for /s/ not before e, i or y");
        if (p.sound === "ʃ" && /^(ti|ci|si)$/.test(u.letters)) bump(name, "/ʃ/ as ti, ci or si");
        if (p.sound === "ʃ" && /^(ti|ci|si|ssi|ch|sc|s)$/.test(u.letters)) bump(name, "(wide) /ʃ/ as ti, ci, si, ssi, ch, sc or s");
        if (p.sound === "k" && u.letters === "ck" && idx === 0) bump(name, "root-initial ck");
        if (p.sound === "k" && /^(cal|ck|ke|que|lk)$/.test(u.letters) && idx === 0) bump(name, "(wide) root-initial ck, ke, cal, que or lk");
        if (u.letters.length > 1 && /e$/.test(u.letters) && p.segment !== "nucleus" && idx < units.length - 1) bump(name, "consonant + silent-e group inside the root");
        if (u.letters === "" && idx > 0) { const key = `${phones[units[idx - 1].phone].sound} ${p.sound}`; bump(name, rare.has(key) ? "two-sound pair from a rare sequence (<10 roots)" : "(info) two-sound pair, common sequence"); }
        if (p.sound === "l" && /^(all|al|ol|ull)$/.test(u.letters)) bump(name, "(info) /l/ as all, al, ol or ull");
        if (p.segment === "nucleus" && /^[^aeiouy]/.test(u.letters)) bump(name, "(info) vowel spelled from a consonant letter (ce, t, te, h …)");
        if (p.sound === "k" && u.letters === "c" && idx === units.length - 1 && root.length === 1) bump(name, "(new) one-syllable root ending in c for /k/");
        if (p.sound === "k" && u.letters === "ch") bump(name, "(new) ch for /k/");
        if (p.sound === "tʃ" && /^(t|ti|tu|c|cc|cz)$/.test(u.letters) && !/^ur?e?/.test(clean.slice(pos + u.letters.length))) bump(name, "(new) /tʃ/ as t, ti, tu, c or cc, not in -ture");
        if (p.sound === "ʃ" && /^(ti|ci|si)$/.test(u.letters) && !/[aeiou]/.test(nextLetter ?? "")) bump(name, "(new) /ʃ/ as ti, ci or si not before a vowel letter");
        pos += u.letters.length;
      });
    }
  }
  const classes = [...new Set(names.flatMap((n) => Object.keys(res[n])))].sort();
  console.log([`| Class | ${names.join(" | ")} |`, `| --- | ${names.map(() => "---:").join(" | ")} |`, ...classes.map((c) => `| ${c} | ${names.map((n) => res[n][c] ?? 0).join(" | ")} |`)].join("\n"));
}
