import { tamiku } from "./tamiku.mjs";

const SYLLABLE = "(?!ti)[ptkmnl][aeiou]";
/** Two to four syllables with stress on the last but one. */
const WORD = new RegExp(`^(?:${SYLLABLE}(?:\\.${SYLLABLE})?)?ˈ${SYLLABLE}\\.${SYLLABLE}$`);

const lengths = new Set<number>();
const syllables = new Set<string>();
for (let seed = 0; seed < 100_000; seed++) {
  const { written, pronunciation, lexical } = tamiku.generateWord({ seed });
  const parts = pronunciation.replace(/^ˈ/, "").split(/[ˈ.]/);
  const correct = WORD.test(pronunciation)
    && written.clean === parts.join("")
    && written.hyphenated === parts.join("&shy;")
    && lexical?.root.length === parts.length;
  if (!correct) throw new Error(`Illegal word at seed ${seed}: ${written.clean} ${pronunciation}`);
  lengths.add(parts.length);
  for (const part of parts) syllables.add(part);
}
if (lengths.size !== 3 || syllables.size !== 29) throw new Error("Missing a word length or legal Tamiku syllable");
console.log("Tamiku passed 100,000 seeds with all 29 legal syllables and all 3 word lengths");
