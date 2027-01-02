import { tyvela } from "./tyvela.mjs";

/** What a word with no, one or two suffixes may end in. Neutral roots take the front forms. */
const SUFFIXES = { back: ["", "na", "ko", "na ko"], front: ["", "næ", "kø", "næ kø"], neutral: ["", "næ", "kø", "næ kø"] };

const seen = new Set<string>();
for (let seed = 0; seed < 100_000; seed++) {
  const { pronunciation, lexical = { syllables: [], root: [] } } = tyvela.generateWord({ seed });
  const sounds = lexical.syllables.map(({ onset, nucleus }) => [...onset, ...nucleus].map(({ sound }) => sound).join(""));
  const root = sounds.slice(0, lexical.root.length).join("");
  const suffixes = sounds.slice(lexical.root.length).join(" ");
  const kind = /[aou]/.test(root) ? "back" : /[æøy]/.test(root) ? "front" : "neutral";
  const mixed = kind === "back" && /[æøy]/.test(root);
  if (mixed || !SUFFIXES[kind].includes(suffixes)) throw new Error(`Vowels do not match at seed ${seed}: ${pronunciation}`);
  seen.add(`${kind} ${suffixes}`);
}
if (seen.size !== 12) throw new Error("Missing a kind of root or suffix");
console.log("Tyvelä passed 100,000 seeds with back, front and neutral roots and every suffix");
