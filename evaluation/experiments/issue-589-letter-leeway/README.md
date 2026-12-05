# One-letter leeway for sound-first roots

A sound-first root can pass from the first proposal when it matches the phoneme target and its spelling is one letter outside the preferred range but inside the outer band. The English two-letter monosyllable exception still opens on proposal six. Six- and seven-syllable roots use the inherited five-syllable band.

## Paired comparison

The comparison uses 200,000 development draws from [issue 589](https://github.com/unglish/word-generator/issues/589), covering five streams of 10,000 word keys in each of four profiles. Every arm uses sound-first at the same key. The harness generates the one-letter arm through the public API with an explicitly expanded schedule. It reads the original chooser and the chooser with written-length targets disabled from the pinned archive projections.

The 20 key digests and archived comparator tallies matched. Of the 199,482 draws with a phoneme-matching root within the 20-proposal budget, the original chooser kept the first such root 144,175 times (72.3%). One-letter leeway kept it 185,703 times (93.1%). All 41,528 additional roots had spellings one letter outside the preferred range. The total number of proposals fell from 375,326 to 272,389 (27.4%) and fell on every stream. [Comparison results](summary.json) · [First-root spelling counts](first-root-counts.json)

| Profile | Exact matches | Distinct exact matches | Listed spelling with a different pronunciation |
| --- | ---: | ---: | ---: |
| Text, morphology enabled | 95 → 107 | 40 → 29 | 49 → 37 |
| Text, bare | 147 → 176 | 47 → 35 | 87 → 70 |
| Lexicon, morphology enabled | 17 → 22 | 11 → 13 | 8 → 14 |
| Lexicon, bare | 60 → 77 | 25 → 27 | 22 → 40 |

An exact match requires the spelling and a listed lexical pronunciation in the 100-word issue 562 reference. The morphology-enabled profiles include words with no realized affixes. Text produced more exact matches concentrated in fewer distinct words. Lexicon produced more exact matches and more listed spellings with a different pronunciation. The measurements cover generator choices and include no new human preference votes. [Archive measurement protocol](https://github.com/unglish/word-generator/tree/archive/issue-589/evaluation/experiments/issue-589/measure)

In bare text with one syllable and seed 53, the rule keeps *rat* /ræt/ on proposal one. The original chooser produces *mote* /məʊt/ on proposal three. With the unforced bare text key `e4874d48e9a31cbd`, the rule keeps *and* /ænd/ on proposal one and the original chooser produces *nock* /nʌk/ on proposal three. [Example replays](replay-results.jsonl)

## Production replay

The public API replay checks the first 250 keys per stream, totaling 1,250 per profile. All 5,000 sound-first words and complete traces match the explicit study schedule byte for byte. The fitted English default and legacy-weighted each match their pinned baseline on the same 5,000 keys. The replay also verifies 720 trace-off calls and 22 fixed cases, including the sixth-proposal exception and the six- and seven-syllable bands. [Replay script](replay.mjs) · [Result digests](replay-results.jsonl)

## Reproduce

Run from the checkout of this evidence, with Node 24.22.1, npm and Python 3. The pinned archive revision contains the source, projections and references used by the scripts.

```sh
release="$PWD"
packet="$release/evaluation/experiments/issue-589-letter-leeway"
scratch=$(mktemp -d)
study="$scratch/study"
git fetch origin tag archive/issue-589
git worktree add --detach "$study" 7b2ea4b220dee2176a4fff9d75f52a49bb8afff1
npm ci
(cd "$study" && npm ci)

bash "$packet/run.sh" "$study" "$scratch/measure"
python3 "$packet/count-first-roots.py" "$study" > "$scratch/first-root-counts.json"
node --import tsx "$packet/replay.mjs" "$release" "$study" > "$scratch/replay-results.jsonl"

cmp "$packet/summary.json" "$scratch/measure/summary.json"
cmp "$packet/first-root-counts.json" "$scratch/first-root-counts.json"
cmp "$packet/replay-results.jsonl" "$scratch/replay-results.jsonl"
```

Set `MEASURE_WORKERS` to adjust the four-worker default. The measurement writes its per-stream intermediates and full trace witnesses under the output directory. The archive checkout supplies the compressed projections.
