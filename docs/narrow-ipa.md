# Narrow IPA for Chimera

The generator writes broad IPA, with `r` for an English "r" and `i:` for a long "ee".
Chimera, the speech synthesizer of the demo's Speak button, reads IPA by the chart, where
`r` is a trill. `src/phonology/narrow-ipa.ts` rewrites words for it. Nothing else should
use these symbols: the generator, the pages and the scoring tools keep the broad ones.

```ts
import { generateWord, toNarrowIpa, toNarrowPronunciation, toNarrowSound } from "@unglish/word-generator";

const word = generateWord({ seed: 42 });
toNarrowPronunciation(word);       // the best choice when you have the word
toNarrowIpa(word.pronunciation);   // for a pronunciation that is only text
toNarrowSound("r");                // "ɹ"
```

Each takes a profile as its second argument. Use `"chimera-british-v1"` for words from
[`britishEnglishConfig`](british-english.md). The default is `"chimera-english-v1"`.

| Broad | American | British | Why |
| --- | --- | --- | --- |
| `r` | `ɹ` | `ɹ` | The chart's `r` is a trill |
| `i:`, `iː` | `i` | `i` | Chimera sets the length itself |
| `ɡ` | `g` | `g` | Two ways to type one symbol |
| `əʊ` | `oʊ` | `əʊ` | Chimera knows `oʊ`, and says `əʊ` as "uh" and then "oo", which is right for British words |
| `ɜ` | `ɝ` | `ə` | Chimera has no `ɜ`. "Uh" is the nearest vowel that adds no "r" |

Everything else stays as it is, unknown symbols too. Text that is already narrow does not
change.

No dictionary root has the American `ɜ`, so writing it as `ɝ` is only a way to say it.
