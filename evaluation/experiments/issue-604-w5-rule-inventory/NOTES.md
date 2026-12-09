# W5 rule inventory: how to rerun

A scratch study for step W5 of #604. Nothing here is committed. Made at `origin/main` `86e7030d`.

## What is here

- `inventory.md`: the rule list, measures, recommendations, acceptance cases and the proposed order.
- `out/measures.md`: every per-rule measure on three sources, with five examples per nonzero count. `out/measures.json` holds the numbers.
- `out/replicate-4604000/measures.md`: the same measures on a second seed range (20,000 seeds from 4604000), no dictionary column.
- `out/dict-respelled/measures.md`: the trigram respelling the dictionary's own roots, three draws each (62,544 roots). Its `legacy` column is the dictionary spelling.
- `out/gap-spellings.md`: what each writer writes for the gap-spelling entries' sounds, 1,000 draws each.
- `out/suffix-view.txt`: how often `legacy` changes a root because it sees the suffix.
- `out/acceptance.md`: the open spelling issues #604 names, each rerun on its own sample with both generators. `out/acceptance.json` holds the counts.
- `scripts/`: the scripts. `data/`: their raw output (JSONL, one line per word; large, regenerate rather than keep).

## Inputs

- `REPO`: a checkout of `unglish/word-generator` at the commit under study. `bun` runs its TypeScript directly; no `node_modules` needed.
- `ALIGNED`: the writer alignment's `aligned.jsonl` (`npm run align:writer-roots`; see `docs/cmu-writer-alignment.md`). Optional: without it the dictionary column is empty.

## Commands

```sh
export REPO=<checkout> ALIGNED=<path to aligned.jsonl>
cd scripts
bun collect.ts --base 3604000 --count 50000 --out ../data/fixed-3604000-50k.jsonl     # ~35 s
bun census.ts ../data/fixed-3604000-50k.jsonl                                         # which named edits fire
bun analyze.ts --fixed ../data/fixed-3604000-50k.jsonl --dict "$ALIGNED" --out ../out  # ~5 s
bun collect.ts --base 4604000 --count 20000 --out ../data/fixed-4604000-20k.jsonl
bun analyze.ts --fixed ../data/fixed-4604000-20k.jsonl --out ../out/replicate-4604000
bun dict-respell.ts --dict "$ALIGNED" --out ../data/dict-respelled.jsonl
bun analyze.ts --fixed ../data/dict-respelled.jsonl --out ../out/dict-respelled
bun gap.ts --out ../out
bun suffix-view.ts ../data/fixed-3604000-50k.jsonl > ../out/suffix-view.txt
bun acceptance.ts --out ../out                                                         # ~5 min, 600,000 words
```

Every script takes `--writer <id>` (default `fitted-pair-trigram`), so the study reruns for `fitted-pair-bigram`.

## How the sounds are held fixed (`collect.ts`)

The method of `archive/pr-611` `whole-words/whole-word.ts`, extended to bare words:

1. A recording writer passes each call to `legacy` and keeps its input. The generator is the default English config with that writer. For the first 500 seeds the script checks the word equals the default generator's (500 of 500 did).
2. The selected attempt's writer input holds the root's sounds, the suffix in view and the pipeline's own join closure.
3. The trigram spells the same root on a fresh copy of that attempt's `spell` stream, with the same suffix in view, then goes through what a fitted config runs after the writer: the join rules, the budget check and the consonant-letter cap. No gap spellings and no medial onset doubler.
4. Self-check: replaying legacy's root through the same steps gives the pipeline's word (50,000 of 50,000).

A real generator with the trigram picks other roots for part of the seeds (attempts are scored on written length). These samples hold the root fixed on purpose. The acceptance cases do not: they run end to end.

## Letter groups

- Trigram and dictionary: exact. A two-sound group (`x` for /k s/, `le` for /ə l/) owns both sounds.
- Legacy: from `baseSpelling` cells. After a rewrite (magic-e, word rules) a group can own several sounds (`ake=eɪ+k`), and a letter no sound claims shows as `∅`. So the "rule pattern" rows undercount what is left in legacy for rules with letter roles; use the fire counts for legacy instead.

## Internal functions used

`collect.ts` calls `registerWriter`, `createWriterFromLanguage`, `writeRoot` (`core/writers/registry.ts`), `createWordStreams` (`core/stage-streams.ts`), `applyBoundaryTransformsDetailed` (`core/morphology/attach.ts`, only to name the join rules), `measureSpellingBudgets` (`core/spelling-budget.ts`), `repairConsonantLetters` (`core/write.ts`) and `TraceCollector` (`core/trace.ts`). `finish()` copies part of `finishAffixedWord` (`core/generate.ts`); if that function changes, update `finish()` (the self-check will fail first). `gap.ts` and `dict-respell.ts` call `writeRoot` on hand-built syllables. `acceptance.ts` uses only `createGenerator`, `generateWords` and the trace.

## Limits

- The detectors are letter tests written for this study. They are reading aids, not judgements. Read the examples.
- The dictionary column is in sample for the trigram: its tables were fitted on these roots.
- The dictionary is uninflected roots, so join measures have no dictionary column.
- One fixed-sound range of 50,000 seeds, replicated on 20,000 more. Counts under about 20 are noisy.
