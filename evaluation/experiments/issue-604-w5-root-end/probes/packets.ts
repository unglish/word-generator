// Packets: the 192 fixed roots of archive/pr-611 (four packets of 48, seeds START + 25·i), each spelled by the
// shipped trigram and the variants on the same seed. Every row where a variant differs, and whether the row has one
// of the three root-end patterns (a site of the gaps).
//   REPO=… ALIGNED=… bun packets.ts E,V,EV > packets.md
import { createGenerator, englishConfig, createSeededRng, show, soundsOfSyllables } from "./common.ts";
import { fslzkSite, gzSites, ksSite } from "./gaps.ts";
import { spelled } from "./model.ts";
import { makeSpeller } from "./variants.ts";
const variants = process.argv[2].split(",");
const base = createGenerator(englishConfig);
const shipped = makeSpeller("shipped");
const spellers = Object.fromEntries(variants.map((v) => [v, makeSpeller(v)]));
const patternOf = (sounds: ReturnType<typeof soundsOfSyllables>) => {
  const out: string[] = [];
  const f = fslzkSite(sounds); if (f) out.push(`final /${f}/`);
  else if (sounds.at(-1)?.s === "k") out.push("final /k/ (any)");
  if (ksSite(sounds)) out.push("final /k s/");
  if (gzSites(sounds).length) out.push("/g z/");
  return out.join(", ");
};
const lines = ["# Packets: the 192 roots of archive/pr-611, shipped trigram against each variant", "",
  "Same root and seed for every writer. `pattern` names a site of the three gaps (one-syllable short vowel + final",
  "/f s l z k/, any root-final /k/, root-final /k s/, /g z/ before a vowel); blank rows changed by chance or by",
  "another context. Bold marks a change from the shipped trigram.", ""];
const changed = Object.fromEntries(variants.map((v) => [v, { rows: 0, pattern: 0 }]));
for (const start of [604000, 704000, 804000, 904000]) {
  lines.push(`## Packet ${start}`, "", `| # | Seed | Sounds | Pattern | shipped | ${variants.join(" | ")} |`, `| ---: | ---: | --- | --- | --- | ${variants.map(() => "---").join(" | ")} |`);
  for (let i = 0; i < 48; i++) {
    const seed = start + 25 * i;
    const root = base.generateWord({ seed, morphology: false }).lexical!.root;
    const sounds = soundsOfSyllables(root.map((s: any) => ({ stress: s.stress ?? null, onset: s.onset.map((p: any) => p.sound), nucleus: s.nucleus.map((p: any) => p.sound), coda: s.coda.map((p: any) => p.sound) })));
    const t = spelled(shipped(sounds, createSeededRng(seed)));
    const outs = variants.map((v) => spelled(spellers[v](sounds, createSeededRng(seed))));
    const pat = patternOf(sounds);
    outs.forEach((o, k) => { if (o !== t) { changed[variants[k]].rows++; if (pat) changed[variants[k]].pattern++; } });
    if (outs.some((o) => o !== t)) lines.push(`| ${i + 1} | ${seed} | ${show(sounds)} | ${pat} | ${t} | ${outs.map((o) => o === t ? "(same)" : `**${o}**`).join(" | ")} |`);
  }
  lines.push("");
}
lines.splice(5, 0, "| Variant | Changed rows of 192 | Of them with a pattern |", "| --- | ---: | ---: |",
  ...variants.map((v) => `| ${v} | ${changed[v].rows} | ${changed[v].pattern} |`), "");
console.log(lines.join("\n"));
