# Tuning

How to find a sound or spelling that the generator makes too often or too rarely, and
how to fix it at the right place.

## The short version

1. **Measure.** Compare a large sample with ordinary English and pick the biggest outlier.
2. **Check that it is wrong.** Look for real words with the pattern first.
3. **Trace it.** Find out which stage and which setting made it.
4. **Fix the cause**, as early in the pipeline as you can.
5. **Measure again**, and look for side effects.
6. **Keep it.** Run the checks, and move a limit only for a reason you can explain.

Sounds come before spellings, because a spelling can only be right for the sounds it gets.
Both have limits that `npm test` checks.

## 1. Measure

```bash
npm run analyze:phonemes
npm run analyze:trigrams
```

Each makes 2,000,000 bare words, 400,000 from each of five seeds, and compares them with
[ordinary English words](data/cmu/ordinary/README.md). The report goes to
`memory/phoneme-2m-analysis.md` or `memory/trigram-2m-analysis.md`, with a `.json` beside
it. For a quicker look, add `--count-per-seed 20000 --output <name>`.

The reference counts words, not running text. Running text is full of "the" and "of", so
it makes ordinary sounds look rare.

Sounds that the generator has and the reference lacks are listed apart, and count in the
distances. [Corpus diagnostics](docs/corpus-diagnostics.md) explains the numbers.

Other reports:

| Command | What it shows |
| --- | --- |
| `npm run report:sound-sequences -- --out <new file>` | [Sound sequences](docs/sound-sequences.md) that roots have far more often than dictionary roots |
| `npm run analyze:phoneme-length` | Whether roots have as many sounds as `rootLengths` plans. Each length has to be within one point. |
| `npm run audit:trace` | How many roots a word takes, vowels that touch, affixes, and consonants lost where syllables meet |
| `npm run analyze:common-words` | How often each of 100 common words turns up |
| `npm run score:writer-real-words -- --out <new file>` | How often the writer [spells real roots](docs/cmu-writer-real-word-score.md) as English does |

## 2. Check that it is wrong

Search the dictionary for the pattern. "dse" in the middle of a word may be a fault, and
"sked" in *asked* is not. Ask whether the pattern belongs to the sounds, the spelling, or
a join with an affix.

## 3. Trace it

Make about 50,000 words, collect the ones with the pattern, and trace a tenth of them, or
all if there are fewer than 500. Sort them by cause and count each kind. The
[trace guide](docs/word-trace-diagnostics.md) says which field answers which question.

## 4. Fix the cause

Prefer the first of these that works:

1. **Correct a list**, such as a cluster in `attestedCodas` that no word has.
2. **Forbid a combination** in `codaConstraints` or `boundaryRules`, so that it is never
   drawn.
3. **Forbid a spelling** with a rule in `spelling.misreadings` or `initialSpellings`.
4. **Fit a table again**, if the dictionary's counts were read wrongly.
5. **Change a weight.**
6. **Repair it afterwards.** This is the last resort.

Most English sounds and spellings are drawn from [fitted tables](docs/fitted-stress.md),
so there is no weight to turn for them. One fix for each pull request makes its effect
easy to see.

## 5. Measure again

Count the pattern before and after in 100,000 to 500,000 words. An impossible pattern
should be nearly gone, by 95% or more. A real one should be within twice its share in
English. Trace what is left.

For everything else that moved, run `npm run quality:pr`
([quality baselines](docs/quality-baselines.md)).

## 6. Keep it

`src/core/phoneme-quality.test.ts` makes 200,000 bare roots and 200,000 finished words
with seed 42. It compares the roots with [dictionary roots](docs/cmu-root-reference.md)
of the same lengths, and the finished words with ordinary words. The limits are in
`src/config/phoneme-thresholds.json` and `src/config/ngram-thresholds.json`:

- the share of sounds that are out of place (total variation)
- the most over-represented and the most under-represented common sound
- the largest gap in points
- sounds outside English, and English sounds that never appear: none of either
- the lengths of final codas, and the number of syllables

For one run, `STRICT_NGRAM_QUALITY=0` loosens the spelling limits so that only an extreme
case fails. `NGRAM_TRIGRAM_UNDERREP_BLOCKING=1` adds a check that every common trigram turns
up. It is off by default, because the rarest ones vary too much between seeds.

### Phoneme guardrail ratchet

Limits come from how much each measurement varies between seeds, not from one run:

```sh
npm run calibrate:phonemes -- --stage roots
npm run calibrate:phonemes -- --stage finished --output calibration.json
npm run calibrate:phonemes -- --stage finished --generator-root /path/to/other/checkout
```

This measures 30 seeds and proposes a limit for each measurement: the worst value seen,
plus three standard deviations. The margin is a choice, not a proof. It says nothing exact
about how often a good change will fail. A seed with a sound that English lacks ends the
run without proposals.

- **After a change that is meant to move the sounds**, calibrate on the branch and on
  `main` with the same seeds. For each limit you loosen, name the sounds, give the shift,
  and say what the change is good for. That the new limits pass is not a reason. Leave
  other limits alone.
- **When a pull request fails the gate**, run it with `--count 10`. If most seeds moved,
  the shift is real. Review it, and don't loosen the limit just to pass.
- Keep `seed`, `sampleSize` and `minCommonBaselinePct` as they are. The limits hold only
  for them.

Say in the pull request why a limit moved. The reasons for the present limits are in the
history of this file and of the two threshold files.

## Reference data

| File | What it holds |
| --- | --- |
| `data/cmu/ordinary/` | Sounds, letters, bigrams, trigrams and lengths of ordinary English words |
| `data/cmu/phoneme-normalization.json` | Which sounds count as one in a comparison |
| `evaluation/corpus/stage-references.json` | Sounds and final codas of dictionary roots, matched for length |
| `evaluation/corpus/stage-transitions.json` | How many syllables affixes add to roots of each length |
| `data/cmu/cmu-lexicon-*.json`, `cmu-length-baseline.json` | Older counts of the whole CMU dictionary. The quality harness still uses some. |

After changing the ordinary counts, run `npm run demo:sync-cmu-baselines` so that the
demo's Stats tab compares with the same numbers.
