# Writer decomposition for #604

This packet answers one question. When generated spellings look unlike English, is the cause the writer or the sounds it was given?

The answer is the writer. Given real English pronunciations, today's writer produces rare letter sequences at 11.9%. Dictionary spellings of the same words score 2.7%. Generated bare roots score 13.6%. About 84% of the gap remains when the sounds are real English.

All runs use `main` at `4705ebd5` with the default `joint-rime-onset` engine.

## Rerun

Run the three scripts with Bun from this folder. The first needs the pinned `cmudict.dict` (SHA-256 `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`, URL in `evaluation/corpus/root-reference.ts`).

```sh
bun spell-dictionary.ts /path/to/cmudict.dict samples.tsv > spell-dictionary.txt
bun backlog-recount.ts > backlog-recount.txt
bun rare-trigrams-by-engine.ts > rare-trigrams-by-engine.txt
```

`spell-dictionary.ts` imports `createWrittenFormGenerator` from `src/core/write.ts`. That is an internal entry point, so the script stays in this tag.

## The measure

A word counts as rare when one of its letter trigrams, with word-edge markers, occurs in none of the 45,904 spellings in `data/cmu/ordinary/spellings.txt`. A dictionary word is scored with its own tenth of the list held out.

The measure counts unusual letter sequences. It does not count spellings that cue the wrong sound.

## Real sounds through today's writer

Source: `spell-dictionary.txt`.

| Root syllables | Dictionary spelling | Writer on real sounds | Writer on generated sounds |
| --- | ---: | ---: | ---: |
| 1 | 2.3% | 3.0% | 2.9% |
| 2 | 3.4% | 11.5% | 13.1% |
| 3 | 2.1% | 16.8% | 21.1% |
| 4 or more | 0.8% | 27.3% | 29.7% |
| Weighted to the generator's syllable mix | 2.7% | 11.9% | 13.6% |

The writer reproduces the real spelling for 42.4% of one-syllable words, 16.9% of two-syllable words, 5.8% of three-syllable words and 1.9% of longer words.

### Populations

- **Real words.** The ordinary list joined to the first CMU pronunciation gives 45,904 words. The script drops 22,121 regular inflections whose stem is also listed. It keeps the 22,553 of the remaining 23,783 whose onsets, codas and rimes all occur in the generated sample.
- **Mapping.** `AH0` is /ə/, `AH1` and `AH2` are /ʌ/, `ER` is /ɚ/ and `OW` is /əʊ/. Stress digits 1 and 2 become primary and secondary stress.
- **Syllables.** Each consonant run between vowels gives the next syllable the longest onset seen word-initially in at least three reference words.
- **Writer seeds.** Each word is spelled with five seeds. The table shows the median. Every row's range is within 1.3 points.
- **Generated words.** 40,000 bare roots, seeds 9100000 to 9139999, `morphology: false`.

### Controls

| Other explanation | Check | Result |
| --- | --- | --- |
| The harness differs from the pipeline | The same 40,000 generated roots through both | 13.7% against 13.6% |
| Real words carry affix shapes that the generator spells separately | Drop words that start or end with a generator affix spelling (13,675 remain) | 11.6% against a dictionary rate of 3.1% |
| Dictionary schwas are unfair to the writer | Split those polysyllables by whether they contain /ə/ | 14.9% without, 14.1% with |
| Writer failures hide in the count | Count thrown errors | 10 in about 575,000 calls |

### The same letter sequences appear in both outputs

74.6% of the unseen-trigram occurrences in generated words are trigrams that the writer also produces from real sounds. Examples are `csh`, `csp`, `cse`, `eza`, `zai`, `owv` and `ije`.

Real sounds produced 1,068 distinct unseen trigrams. The 25 most frequent cover 32% of occurrences.

`samples.tsv` lists 4,000 real words with their sounds and the writer's five spellings. Examples:

| Word | Writer's spellings |
| --- | --- |
| barman | borman, barman, bormen |
| backside | bacside, backide |
| chaos | cas, caos |
| byword | bword, bieword, biewird |
| bottom | botam, batam, botom |

### Limits

- The syllabifier and the inflection filter are written for this spike. They are not the audited root reference in `docs/cmu-root-reference.md`.
- The harness calls the writer directly. It skips root selection and medial onset doubling. The first control shows that the rate does not move.
- CMU pronunciations are surface forms. The generator spells lexical forms and reduces vowels later.

## Which November issues survive the fitted engine

Source: `backlog-recount.txt`. Each engine generated 20,000 traced words, seeds 9000000 to 9019999, with default morphology. The detectors approximate each issue's own method, so compare them with the issue counts only roughly.

| Issue | Count when filed | Count now, default engine |
| --- | ---: | ---: |
| #463 tense vowel before /ŋ/ | 715 | 8 |
| #539 long vowel before /kt pt ft/ | 108 | 3 |
| #538 obstruent, /j/, full vowel | 76 | 11 |
| #497 tense vowel before coda /r/ | 813 | 96 |
| #500 initial /j/ before a vowel other than /u/ | 416 | 38 |
| #536 /k/ written `ch` | 136 | 142 |
| #507 /v/ written `f` | 82 | 56 |
| #504 soft `g` before a, o or u | 28 | 21 |
| #486 /kw/ written `kw` | 9 | 21 |

Mean finished-word length is 2.459 syllables (#464).

The writer made 7,216 edits after grapheme selection across 39 rule ids.

## Rare trigrams in finished words by engine

Source: `rare-trigrams-by-engine.txt`. The words are the same 20,000 seeds with default morphology.

| Population | Words with an unseen trigram | At 11 letters or more |
| --- | ---: | ---: |
| Dictionary, held out | 1.3% | 0.5% |
| `joint-rime-onset` | 14.7% | 27.2% |
| `sound-first` | 12.7% | 22.9% |
