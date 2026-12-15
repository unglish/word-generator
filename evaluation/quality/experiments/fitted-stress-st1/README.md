# Fitted root stress, step ST1 of #640

Evidence for the pull request that draws English root stress as one pattern
from a table fitted to the dictionary. "Main" is 920dbbfb. "Branch" is the PR
head this tag points at. Every rate here is measured on that pair.

## Results

| File | What it shows |
| --- | --- |
| `results/paired-words.md` | 100,000 paired seeds (3,000,000 to 3,099,999) on the default engine: how many words changed, repair rates before and after, the first 20 changed seeds, and the first 8 of each kind of change. No hand selection. |
| `results/stress-by-length.md` | Root stress per syllable count for the dictionary's 17,009 fitted roots and for 50,000 seeds (2,604,000 to 2,653,999) on three engines, main and branch: pattern distance, clash, final primary, secondaries, top patterns. `branch-oldlists` puts English's old edge-vowel lists back. |
| `results/end-stress-by-vowels.md` | Two-syllable end stress split by the two vowels, and reweighted to the dictionary's vowel mix. |
| `results/sound-measures.md`, `results/measure-*.txt` | Vowel given stress, unstressed full vowels by position, rimes and novel sound pairs against the dictionary, same seeds. |
| `results/sweep.json` | 20,000 seeds on each engine, plain, forced length and no morphology: no throw, and traced words equal untraced ones. Its "root stress differs from the drawn pattern" and "two primaries" counts are later stages (the secondary ban, stress-shifting suffixes); `scripts/differs.ts` splits them by cause on main and branch. |
| `results/speed.txt` | `node scripts/perf-compare.mjs --base <main> --head .`, 10 alternating rounds on a busy laptop. |

## Rerun

The scripts use the public API and take checkout paths as arguments. Use `bun`.

- `bun scripts/paired.ts <main> <branch> 3000000 100000 paired.json`, then
  `python3 scripts/pick.py paired.json 20`.
- `bun scripts/stress-rates.ts <checkout> <engine> 2604000 50000 out.json` for
  each engine (`default`, `legacy-weighted`, `sound-first`), and
  `bun scripts/stress-rates.ts <branch> dictionary 0 0 dictionary.json`; then
  `python3 scripts/stress-table.py dictionary.json label=out.json ...`.
  `PROBE_OLD_LISTS=<main>` restores main's edge-vowel lists on the branch.
- `bun scripts/measure.ts <checkout> <aligned.jsonl> <engine> lexical 2604000 50000 out.json`
  and `bun scripts/end-stress.ts <aligned.jsonl> 2604000 50000 out.json label=<checkout>[:engine] ...`.
  `aligned.jsonl` is the aligned corpus `npm run fit:stress-table` builds from the
  inputs in `docs/cmu-writer-alignment.md` (20,848 roots).
- `bun scripts/sweep.ts <branch> 5200000 20000 sweep.json`;
  `bun scripts/differs.ts <checkout> 5200000 20000`.
- `bun scripts/final-y.ts <checkout> 3000000 30000`: final `y` for /aɪ/.
- `scripts/selected-ending-*.ts`: how often the cases in
  `src/core/selected-ending.test.ts` occur, used to size its searches.
