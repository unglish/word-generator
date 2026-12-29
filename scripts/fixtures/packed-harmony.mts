import { tyvela } from "./tyvela.mjs";

const back = ["a", "o", "u"];
const front = ["æ", "ø", "y"];
const seen = new Set<string>();
for (let seed = 0; seed < 100_000; seed++) {
  const { root, syllables } = tyvela.generateWord({ seed }).lexical!;
  const vowels = syllables.map(({ nucleus }) => nucleus[0].sound);
  const inRoot = vowels.slice(0, root.length);
  const hasBack = inRoot.some(vowel => back.includes(vowel));
  const hasFront = inRoot.some(vowel => front.includes(vowel));
  if (hasBack && hasFront) throw new Error(`Mixed root at seed ${seed}: ${inRoot.join(" ")}`);
  const suffixes = syllables.slice(root.length).map(({ onset, nucleus }) => onset[0].sound + nucleus[0].sound).join(" ");
  const allowed = hasBack ? ["", "na", "ko", "na ko"] : ["", "næ", "kø", "næ kø"];
  if (!allowed.includes(suffixes)) throw new Error(`Wrong suffix at seed ${seed}: ${vowels.join(" ")}`);
  seen.add(`${hasBack ? "back" : hasFront ? "front" : "neutral"} ${suffixes}`);
}
if (seen.size !== 12) throw new Error("Missing a kind of root or suffix");
console.log("Tyvelä passed 100,000 seeds with back, front and neutral roots and every suffix");
