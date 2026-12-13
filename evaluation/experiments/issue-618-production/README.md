# Issue 618 · Unstressed root endings spelled ic

Baseline `47e9afd0f0050a3099749634f34a3801d1905f3e`. Each draw used a separate seeded public generator call with tracing. The default range was 620100000–620299999 and the morphology-off range was 620500000–620699999. The stream keys were distinct. This sample counts generated draws, including repeated spellings.

| Profile | Draws | Polysyllabic roots with unstressed /iːk/ written ic | Changed to /ɪk/ | Unchanged | Changes after a retry |
| --- | ---: | ---: | ---: | ---: | ---: |
| Default | 200,000 | 516 | 202 | 314 | 97 |
| Morphology off | 200,000 | 365 | 168 | 197 | 86 |

All 400,000 draws retained their written forms, hyphenation, stream keys and complete selection records. The 370 changes include 107 affixed words. Each change replaced exactly one vowel, with no adjacent /ɪ/ in the finished word at the changed syllable. The changes cover 368 distinct spellings, all absent from the 45,904 ordinary spellings in the repository. This comparison tests the scope of the change. It provides no direct dictionary or reader confirmation of those new pronunciations.

`compare.mjs` checks the lexical, assembled and surface sounds and stress, the grapheme selections and spelling evidence, structural and morphology traces, the new repair, the random draw count and replay with tracing on and off. For unchanged outputs it compares full traces for every qualifying root and every hundredth seed. JSON blocks contain counts and all changed draws. The witnesses file records both complete traces for selected examples and controls.

## Reproduction

Start at the archive tag in a clean checkout, using Node 24 with npm and Python 3. Run from the repository root. The scratch directory must be new. Each sample uses five workers, each with a block of 40,000 seeds.

```sh
set -eu
npm ci
mkdir -p tmp
mkdir tmp/618-replay
cp evaluation/experiments/issue-618-production/* tmp/618-replay/
mkdir tmp/618-replay/baseline
git archive 47e9afd0f0050a3099749634f34a3801d1905f3e src package.json tsconfig.json | tar -x -C tmp/618-replay/baseline
(
  cd tmp/618-replay
  python3 run.py
  python3 totals.py
  node --import tsx neighbors.mjs
  node --import tsx witnesses.mjs
)
node scripts/package-engine-smoke.mjs --probe tmp/618-replay/package-ending.mjs endings
```

The implementation commit is `d822647fac9c8377a66237b9f04d17694ee25f33`. The eight paired timing rounds ran alongside the test suite. Run `node scripts/perf-compare.mjs --base tmp/618-replay/baseline --head . --rounds 8 --words 5000 --passes 3` from the repository root to repeat the timing check.
