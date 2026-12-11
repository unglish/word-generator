// The trigram column at the old W6 packet's commit beside the same column now (#604 W6).
//   bun compare.ts <old dir> <new dir> <out.md>
// Reads the packet-<base>-fitted-pair-trigram.json files end-to-end.ts writes and lists every seed whose trigram
// sounds or word differ. Also checks that today's column is the same at both commits.
import { readFileSync, writeFileSync } from "node:fs";
const [oldDir, newDir, out] = process.argv.slice(2);
const bases = [2604000, 2704000, 2804000, 2904000];
const load = (dir: string, base: number) => JSON.parse(readFileSync(`${dir}/packet-${base}-fitted-pair-trigram.json`, "utf8"));
const lines: string[] = [];
let total = 0, changedWord = 0, changedSounds = 0, todayDiffers = 0, oldSha = "", newSha = "";
const rows: string[] = [];
for (const base of bases) {
  const a = load(oldDir, base), b = load(newDir, base); oldSha = a.sha; newSha = b.sha;
  for (let i = 0; i < a.rows.length; i++) {
    const x = a.rows[i], y = b.rows[i]; total++;
    if (x.seed !== y.seed) throw new Error("seed order differs");
    if (x.today.word !== y.today.word || x.today.sounds !== y.today.sounds) todayDiffers++;
    const soundsDiffer = x.other.sounds !== y.other.sounds, wordDiffers = x.other.word !== y.other.word;
    if (!soundsDiffer && !wordDiffers) continue;
    if (soundsDiffer) changedSounds++; if (wordDiffers) changedWord++;
    rows.push(`| ${x.seed} | /${x.other.sounds}/ | ${x.other.word} | ${soundsDiffer ? `/${y.other.sounds}/` : "same"} | **${y.other.word}** | ${soundsDiffer ? "root changed" : "spelling only"} |`);
  }
}
lines.push(`# The trigram's words at \`${oldSha}\` and at \`${newSha}\``, "",
  "Same 192 seeds, same config (`writer: \"fitted-pair-trigram\"`, `gapSpellings: []`, no `doubling.medialOnset`).",
  "Every seed where the trigram's sounds or word changed, in seed order. \"root changed\" means the generator kept a",
  "different root, because roots are chosen partly by written length; \"spelling only\" means the same sounds got new letters.", "",
  "| Seed | Sounds before | Word before | Sounds now | Word now | Kind |", "| --- | --- | --- | --- | --- | --- |", ...rows, "",
  `Changed: ${rows.length} of ${total} rows (sounds changed in ${changedSounds}, word changed in ${changedWord}).`,
  `Today's column differs between the two commits in ${todayDiffers} of ${total} rows.`, "");
writeFileSync(out, lines.join("\n"));
console.log(lines.slice(-3).join("\n"));
