import { tamiku } from "./tamiku.mjs";

const lengths = new Set<number>();
const syllables = new Set<string>();
for (let seed = 0; seed < 100_000; seed++) {
  const word = tamiku.generateWord({ seed });
  const root = word.lexical!.root;
  const count = root.length;
  if (count < 2 || count > 4) throw new Error(`Unexpected length at seed ${seed}`);
  lengths.add(count);
  const parts = root.map(({ onset, nucleus, coda, stress }, index) => {
    const part = onset[0]?.sound + nucleus[0]?.sound;
    if (onset.length !== 1 || nucleus.length !== 1 || coda.length || !/^[ptkmnl][aeiou]$/.test(part) || part === "ti") {
      throw new Error(`Illegal syllable at seed ${seed}: ${part}`);
    }
    if ((stress ?? "") !== (index === count - 2 ? "ˈ" : "")) throw new Error(`Wrong stress at seed ${seed}`);
    syllables.add(part);
    return part;
  });
  const ipa = parts.map((part, i) => (i === count - 2 ? "ˈ" : i === 0 ? "" : ".") + part).join("");
  if (word.written.clean !== parts.join("") || word.written.hyphenated !== parts.join("&shy;") || word.pronunciation !== ipa) {
    throw new Error(`Unexpected rendering at seed ${seed}: ${word.written.clean} ${word.pronunciation}, expected ${ipa}`);
  }
}
if (lengths.size !== 3 || syllables.size !== 29) throw new Error("Missing a word length or legal Tamiku syllable");
console.log("Tamiku passed 100,000 seeds with all 29 legal syllables and all 3 word lengths");
