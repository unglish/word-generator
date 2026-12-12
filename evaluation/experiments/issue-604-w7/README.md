# Should spelling length help choose the root?

[Writer rebuild #604, W7](https://github.com/unglish/word-generator/issues/604) · [Chooser study #589](https://github.com/unglish/word-generator/issues/589) · [Merged baseline 742e5c12](https://github.com/unglish/word-generator/commit/742e5c124397a10fbb1ac6c27aeadee1dc4c93e2)

**Keep the current default while the blind reading is open.** The strongest challenger is a small change to the existing retry schedule. Let three-letter monosyllabic roots through on the second proposal and two-letter roots on the third. The generator still prefers an exact match first.

[Download the blind ballot](ballot.html) and open it locally. The ballot covers current, moderate, sounds only and respell. Choose the easier first reading and the more English-sounding word separately. The key, example files and traces can reveal the choices. Read them after voting.

## The decision

- **Moderate relaxation** moves two- and three-letter words from 2.97% to 6.83% of bare monosyllables. The ordinary dictionary has 638 in 6,846, or 9.32%. The share rose on every development stream. Of 50,000 bare words, 723 changed spelling. The independent reader flagged one more word. In the morphology-enabled run, 20 more spellings contained an unseen letter trigram, with a small increase on every stream. This needs a human read and independent validation.
- **Earlier still** lets both lengths through on proposal two. It gives 125 two-letter words in 10,645 monosyllables. The current two-letter upper bound permits 124 in a sample this size. This motivated the moderate trial. Its counts fit all three existing short-word bounds. The validation seeds remain unused.
- **Sounds only** saves the most work. It changes roughly one spelling in four, produces too many short words against the dictionary reference and raises the number of spellings with unseen trigrams. This is the useful speed comparison.
- **Respelling** retains more first eligible roots than current. It still asks the writer for 116,964 spellings per 50,000 bare words, up from 89,495. It produces fewer short words, more rare letter sequences and 172 additional reader flags.
- **No writer or engine switch.** The comparison holds both fixed. There is no evidence here to retire the legacy writer. The remaining weaknesses of the sounds deserve their own study. See [What causes unusual endings?](PHONOTACTICS.md).

## What changed on the same streams

Each row covers 50,000 outputs. Changed compares finished spellings with current. A veto is a root with the right phoneme count rejected on written length. Exhausted counts words that used all 20 proposals without acceptance. An alternate win means a later spelling of the selected root finished the word.

| Profile | Policy | Changed | Root draws | Writer calls | Vetoes | Exhausted | Alternate wins |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bare | Current | 0 | 118,213 | 89,495 | 23,693 | 583 | 0 |
| Bare | Moderate | 723 | 116,997 | 88,279 | 22,477 | 583 | 0 |
| Bare | Early | 747 | 116,873 | 88,155 | 22,353 | 583 | 0 |
| Bare | Sounds only | 12,726 | 82,351 | 50,000 | 0 | 388 | 0 |
| Bare | Respell | 4,281 | 108,232 | 116,964 | 17,064 | 513 | 4,280 |
| Morphology | Current | 0 | 117,041 | 88,982 | 23,041 | 563 | 0 |
| Morphology | Moderate | 741 | 115,819 | 87,760 | 21,819 | 563 | 0 |
| Morphology | Early | 762 | 115,672 | 87,613 | 21,672 | 563 | 0 |
| Morphology | Sounds only | 12,447 | 82,208 | 50,000 | 0 | 370 | 0 |
| Morphology | Respell | 4,174 | 107,500 | 114,999 | 16,696 | 494 | 4,174 |

## Spelling and sound quality

Dictionary counts ordinary spelling matches. Same sounds requires the reference pronunciation too. Repeats count spellings after their first appearance. Rare spelling counts words with a letter trigram absent from the ordinary dictionary. Rare pair counts words with a neighboring sound pair in at most four reference rows. Pair score is the median UCI bigram percentile.

| Profile | Policy | Dictionary | Same sounds | Repeats | Rare spelling | Rare pair | Pair score |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bare | Current | 4,860 | 4,271 | 6,354 | 2,951 | 1,384 | 45.06 |
| Bare | Moderate | 4,913 | 4,314 | 6,203 | 2,952 | 1,387 | 45.21 |
| Bare | Early | 4,917 | 4,319 | 6,198 | 2,951 | 1,386 | 45.27 |
| Bare | Sounds only | 4,968 | 4,269 | 6,349 | 3,057 | 1,436 | 47.01 |
| Bare | Respell | 4,793 | 4,191 | 6,288 | 3,076 | 1,411 | 45.49 |
| Morphology | Current | 3,102 | 2,639 | 2,311 | 3,493 | 1,961 | 41.61 |
| Morphology | Moderate | 3,111 | 2,628 | 2,222 | 3,513 | 1,970 | 41.75 |
| Morphology | Early | 3,095 | 2,614 | 2,214 | 3,510 | 1,971 | 41.78 |
| Morphology | Sounds only | 3,126 | 2,652 | 2,206 | 3,682 | 2,072 | 42.82 |
| Morphology | Respell | 3,022 | 2,565 | 2,276 | 3,614 | 1,970 | 41.81 |

## The short end of the distribution

Each bare sample has 10,645 monosyllables. The dictionary has 6,846. The last column includes one-letter words, including 25 in the dictionary. The chart in the ballot includes only lengths two and three.

| Policy | Two letters | Three letters | At most three |
| --- | ---: | ---: | ---: |
| Current | 10 | 306 | 316 |
| Moderate | 37 | 690 | 727 |
| Early | 125 | 624 | 749 |
| Sounds only | 149 | 1,635 | 1,787 |
| Respell | 5 | 221 | 226 |
| Dictionary | 61 | 577 | 663 |

## Does the spelling suggest the intended sounds?

The WX2 letter reader holds out the fold of each spelling. It checks the intended lexical pronunciation. A reader can disagree even on real words. These counts guide the review. They do not determine which generator wins.

| Policy | Bare words | Exact reading | Weak consonant | Weak vowel | Either flag |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 50,000 | 21,741 | 1,577 | 2,936 | 4,375 |
| Moderate | 50,000 | 21,669 | 1,575 | 2,938 | 4,376 |
| Early | 50,000 | 21,644 | 1,575 | 2,938 | 4,376 |
| Sounds only | 50,000 | 20,910 | 1,606 | 2,887 | 4,363 |
| Respell | 50,000 | 21,432 | 1,640 | 3,056 | 4,547 |
| Dictionary roots | 20,848 | 11,491 | 284 | 476 | 722 |

## Speed without tracing

Medians over ten blocks on a shared machine with Node 24.22.1. Ratios are the median of paired block ratios. Small differences are inconclusive.

| Policy | Bare words/s | Relative | Morphology words/s | Relative |
| --- | ---: | ---: | ---: | ---: |
| Current | 2,197 | 1.00× | 2,202 | 1.00× |
| Moderate | 2,178 | 0.99× | 2,187 | 1.00× |
| Early | 2,173 | 1.00× | 2,201 | 1.00× |
| Sounds only | 3,914 | 1.79× | 3,852 | 1.74× |
| Respell | 1,920 | 0.90× | 1,930 | 0.88× |

## Trace checks

[Selected examples with traces](examples.json)

- In the bare stream seeded 2380207674, draw zero has key 368789cc907e5860. Current chose *olt* on proposal four. Moderate accepted *ark* on proposal two. Both are three letters. Moving the schedule can change which short word survives as well as how often one survives.
- In the morphology stream seeded 69212153, draw 148 has key 53defaecf3f382d9. Current chose *vices* with a four-letter root on proposal four. Moderate chose *saps* with a three-letter root on proposal two. The written suffix was s in both traces. The root's written length controls selection.
- For each of the 24 blind pairs, [traces.jsonl](traces.jsonl) preserves the selected attempt, attempts executed, engine draws, structural events, repairs, affixes and grapheme choices. [sample.json](sample.json) gives 40 consecutive keys per stream in the order current, early, off, respell, moderate. [saves.json](saves.json) isolates cases in which respelling kept the first sound match and the current policy chose other sounds.

## Before changing the default

Read the ballot, including the morphology pairs. If moderate wins the reading, compare only that candidate against current on untouched validation streams. Check short words, actual affixed words, read-back, duplicate and dictionary rates, sound pairs and speed. Bring the change and its golden output to a separate review. If the short forms do not read better, keep the current schedule.

[Reproduction and limitations](METHODS.md) · [Full stream summaries](report.json) · [Read-back counts](read-back.json) · [Timing blocks](timings.json)
