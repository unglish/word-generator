# Whole-word writer study (#604)

A scratch study. Nothing here is committed.

## What is here

- `whole-word.ts`: the script.
- `packet-<base>-<writer>.md` and `.tsv`: one row per affixed word, the same sounds spelled by `legacy` and by the other writer. Bases 1604000, 1704000, 1804000 and 1904000. Each has the first 48 affixed words from its base, in seed order.
- `probe-1604000-<writer>.md`: the tables for 5,000 affixed words from consecutive seeds starting at 1604000. It covers throws, which steps fired after the writer, and the failure classes at the joins, with five examples each.
- `probe-1604000-<writer>.jsonl`: one line per word of that probe.

Made at `origin/main` `fd7d3262` with `fitted-pair-trigram`.

## Rerun for another writer or checkout

```sh
export REPO=<path to a checkout of unglish/word-generator>   # bun needs no node_modules
for b in 1604000 1704000 1804000 1904000; do
  bun whole-word.ts --writer <writer-id> --mode packet --base $b --count 48 --out <out-dir>
done
bun whole-word.ts --writer <writer-id> --mode probe --base 1604000 --count 5000 --out <out-dir>
```

`<writer-id>` is any registered writer id, for example `fitted-pair-trigram`, `fitted-pair-bigram` or `fitted-context-free`. The 5,000-word probe takes about 20 to 45 seconds under bun.

## How the sounds are held fixed

1. The script registers a writer, `scratch-record-legacy`, that passes every call to the real `legacy` writer and keeps each call's input. It runs the default English config with that writer, with morphology and trace on. For every seed it also checks that the word equals the default generator's word.
2. The selected attempt's writer call is the one whose trace collector got `selection`. Its input holds the root's sounds, the suffix in view (`following`) and the pipeline's own join closure (`attachment.attach`, which is `attachRootWritten` bound to the prepared affixes).
3. The other writer spells the same root on a fresh copy of that attempt's `spell` stream, rebuilt with `createWordStreams(createSeededRng(seed)).attempt(k)("spell")`. It gets the same `following` and `attachment`.
4. Its root then goes through what `finishAffixedWord` does after the writer: the join closure, the spelling-budget check and the consonant-letter cap. The medial onset doubler and gap spellings are off, as `docs/fitted-writer.md` sets them for a fitted writer.
5. Self-check: the same replay run on legacy's root (after its medial onset doubler) must give the pipeline's word. It did for all 5,000 words.

The script calls these internal functions from `src/`: `registerWriter`, `createWriterFromLanguage` and `writeRoot` (`core/writers/registry.ts`); `createWordStreams` (`core/stage-streams.ts`); `applyBoundaryTransformsDetailed` (`core/morphology/attach.ts`), used only to name which join rules fired; `measureSpellingBudgets` (`core/spelling-budget.ts`); `repairConsonantLetters` (`core/write.ts`); `TraceCollector` (`core/trace.ts`); and `fittedPairBigramConfigFromLanguage` (`core/writers/language-adapters.ts`), used only to list the fallback sounds. Part of `finishAffixedWord` (`core/generate.ts`) is copied into the script, and the self-check guards that copy. If `finishAffixedWord` changes, update `finish()` in the script.

## Reading the packet

- Parts are joined with `·`: prefix · root · suffix, after the join rules.
- "Root as each writer wrote it" is the root before any step that runs after the writer.
- Diff: blank means the same word. `root` means only the root letters differ, with the same affix letters and the same join rules fired. **join** means an affix spelling or the set of join rules that fired differs too.
- `drop-silent-e` is the name of two rules: the plain "drop a final e" (`/e$/`) used by most vowel suffixes, and the closed-syllable silent-e rule used by `-ist`, `-ism`, `-ian`, `-ial` and `-es`.

## Limits

- One run at one seed range (1604000 onward) for the 5,000-word probe.
- The failure classes are letter tests written for this study. They are reading aids, not judgements. Read the examples. Some classes, such as doubling after a stressed /ɚ/ (`occurred`), include correct English.
- A real pipeline that uses the other writer would select a different root for part of the seeds. This study holds the root fixed on purpose.
