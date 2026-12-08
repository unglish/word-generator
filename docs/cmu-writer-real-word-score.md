# Writer real-word score

W2 in [#604](https://github.com/unglish/word-generator/issues/604) scores the
writer (sound to spelling) on real dictionary roots. It spells each root's CMU
pronunciation with the writer and compares the result with the root's real
spelling. The score needs no generated sounds, so it isolates the writer.

## Run

```sh
npm run score:writer-real-words -- \
  --source "$CMU_SOURCE" --phase-one "$ROOT_JSON" --out /tmp/writer-score.md
```

`CMU_SOURCE` is the pinned `cmudict.dict` and `ROOT_JSON` is the Phase 1 root
ledger. Build the ledger as [the root reference](cmu-root-reference.md#reproduce)
describes. Both are checked against their pins, and the mapped roots are checked
against the audited root-pair census before any scoring. `--replicates N`
(odd, default 5) sets how many writer seeds each root gets. `--writer ID` scores
another registered writer on the same English data; the default is the writer
`englishConfig` names. The output file must not exist.

Two runs on the same commit give byte-identical reports. Keep reports out of
the repository; put the numbers in the PR description and archive tag
([where evidence lives](experiments.md#where-evidence-lives)).

## What it scores

- **Roots.** The 20,851 audited roots behind the
  [syllabified reference](cmu-syllabified-reference.md), one vote each, with
  their first CMU pronunciation.
- **Syllables.** `audited-min3`, from `evaluation/corpus/syllabified-reference.ts`.
- **Sounds.** The `cmu-legacy-english-v2` adapter with the E2 fitting identity
  from `fitIdentity`: AH0 is /ə/, AH1 and AH2 are /ʌ/, every ER is /ɚ/, OW is
  /əʊ/. CMU stress 1 and 2 become primary and secondary stress. A one-syllable
  root takes primary stress, as every generated monosyllable does.
- **Reduced vowels.** An AH0 reaches the writer as an unstressed /ə/. The report
  splits roots with and without an /ə/ nucleus. What a writer should see for a
  reduced vowel is exploration WX3.
- **Writer.** `createRootSpeller` in `evaluation/corpus/real-word-writer.ts` is
  the tool's only call into the writer. It builds the writer the config names
  through the [writer seam](writer-seam.md) and spells a bare lexical root,
  without root selection, medial onset doubling, gap spellings, affixes or the
  root rime check. A writer call that throws is listed in the report with its
  message.

The report header defines each measure exactly. In short, by root syllable count
(1, 2, 3, 4 or more) and overall:

- **Exact.** The writer reproduces the real spelling.
- **Writer rare** and **dictionary rare.** A letter trigram, with `^` and `$`
  edge markers, occurs in none of the ordinary spellings
  (`data/cmu/ordinary/spellings.txt`) outside the target root's fold. Folds are
  ten hash buckets of the spelling, so a root never vouches for itself.
- **Real word.** The writer's spelling is another ordinary spelling.
- **Duplicate.** The writer gave the same spelling to another root in the same
  replicate.
- **Read-back** is not measured. Exploration WX2 defines it.

Each root's writer seed is a hash of its spelling and the replicate number, so
adding or removing a root changes no other root's spelling. Writer measures
report the median replicate and the range.
