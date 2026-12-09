// The listed odd trigram spellings, found in the four fixed packets: each detector's odd spots and their attribution.
import { aligned, fitted, pairsFromTrace, readSpellings, rootOf, SEEDS, shipped, show, spellTraced } from "./common.ts";
import { Counts } from "./model.ts";
import { attribute, d1, d2, pairOrigins } from "./attribute.ts";
const listed = new Set("cousewled criteearn sosimed calvamipant lonwhal dinues potshle awrway hearchhow newrtern tranaerv".split(" "));
const spellings: string[] = await readSpellings(); const D = { D1: d1(spellings), D2: d2(spellings) };
const fit = fitted(aligned); const c = new Counts(fit); const origins = pairOrigins(fit);
const lines = ["| Seed | Sounds | Spelling | Pairs (trace) | Detector | Odd spot | Cause | Pairs spanned | Last draw | History c/T | Min pair count |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: |"];
const found = new Set<string>();
for (const seed of [604000, 704000, 804000, 904000].flatMap((s) => SEEDS(s, 48))) {
  const root = rootOf(seed); const { clean, selections } = spellTraced(shipped.trigram, root, seed);
  if (!listed.has(clean)) continue; found.add(clean);
  const pairs = pairsFromTrace(selections); const shown = pairs.map((p) => `${p.letters}=/${p.sounds.join(" ")}/`).join(" · ");
  for (const [d, det] of Object.entries(D)) {
    const spots = attribute(pairs, det.spots(clean), det.k, c, origins, 3);
    if (!spots.length) lines.push(`| ${seed} | /${show(root)}/ | ${clean} | ${shown} | ${d} | none | – | – | – | – | – |`);
    for (const s of spots) lines.push(`| ${seed} | /${show(root)}/ | ${clean} | ${shown} | ${d} | \`${s.window}\` | ${s.cause} | ${s.tokens.join(" · ")} | ${s.firstPair ? "first pair" : ["", "neither", "one back", "two back"][s.level]} | ${s.historySeen ? `${s.historyTotal}/${s.historyTypes}` : "–"} | ${s.minCount} |`);
  }
}
console.log(lines.join("\n")); console.log(`\nnot found in the packets: ${[...listed].filter((w) => !found.has(w)).join(", ") || "none"}`);
