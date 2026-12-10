# PR #614 evidence: root-end keys (variant ES), built

## Goal

Build variant **ES** from the study in `archive/issue-604-w5-root-end`. The root's last sound is keyed with its
syllable's stress and an end mark (`k+$`, `ə-$`). Both pair tables are refitted on those keys. The chain and its
Witten-Bell smoothing are as shipped. Done means the built writer matches the study's scratch ES chain root for root,
the default generator is byte-identical, and there is a packet of before and after words to read.

"Before" is `73f17007`, the head of PR #613 (stacked on #612). "After" is the branch `feat/604-root-end-keys` at `5ab1a041`.
Labels: *measured* means the number is in `out/`. *Inferred* follows from measured numbers and the code. *Guess* is
a reading judgment.

## What changed

1. `evaluation/corpus/writer-fit.ts`: `pairKeys` keys each aligned root's last sound as `rootEndSound(sound,
   stressed)`. Primary and secondary stress give `+`, none gives `-`. Both pair fits use it. The letter-name rule
   (`isLeftOutOfFit`) still runs on the plain sounds first.
2. `src/core/writers/fitted-pair-bigram-data.ts`: `rootEndSound` and `rootEndLookups` name the keys and the fallback
   order. Table versions are now `fitted-pair-bigram-v2` and `fitted-pair-trigram-v2`.
3. `src/core/writers/fitted-pair-chain.ts`: the writer keys its input's last sound the same way, from the stress of
   that sound's syllable. Its one-sound pairs come from the first key the table has: own end key, other stress's end
   key, plain sound, then the inventory fallback. A two-sound pair that ends the root is looked up under the end key
   alone. Both pair writers build on this chain, so the bigram changed too.
4. Tables refitted with `npm run fit:writer-tables` (run with bun) on the pinned inputs. `fitted-writer-v1.json`
   (the control) is byte-identical.
5. Tests and `docs/fitted-writer.md`.

Choices the study left open, taken from its scratch code: secondary stress counts as stressed (`stressMark` in
`probes/variants.ts`). A two-sound pair at the end marks its second sound (`x k s+$`) and is looked up only under
the marked key (`sampler` in `probes/model.ts` looks doubles up by the raw marked sound). The study's `unmark` also
tries `k+` and `k-` between the end keys and `k`. ES tables never hold such keys, so the built lookup skips them.
The misread rule needs no new entry: an end-keyed pair is followed only by the root edge, which has no letters.

## Results

### Match with the study's scratch ES chain (measured, `out/match-10k.md`)

On the first 10,000 fixed roots from 3604000 (the study's `fixed-3604000.jsonl`, SHA-256 `1fde9ea2…`, rebuilt here
with the study's `collect.ts`):

- Built writer with the misread rule off: 10,000 of 10,000 equal, letter for letter.
- Built writer as shipped: 9,970 of 10,000. All 30 that differ are roots where the #613 misread rule rules out some
  spelling. The scratch chain predates that rule. The rule moves the backward sums, so it can move a draw even where
  neither spelling holds a misread pair.

The refit has 862 pairs, 7,563 two-pair histories and 30,153 counts, the study's ES figures.

### Byte identity (measured, `out/digests/`)

SHA-256 prefixes through `createGenerator` and `generateWord`, seeds from 3604000 (`probes/digest.ts`).

| Config | 5,000 traced words, before / after | 20,000 roots, before / after |
| --- | --- | --- |
| default (`legacy`) | `af4ec2cf12352976` / same | `355dd7d958032e1b` / same |
| `fitted-context-free` | `d2b5337e7b9d972c` / same | `5ed7c4a22d5985d0` / same |
| `fitted-pair-bigram` | `cf36e4c7b1c7c670` / `f98076764944ea00` | `b6d577a9ba6eef70` / `6daaa01da1f307db` |
| `fitted-pair-trigram` | `e93baad3a1beb9ca` / `97f9947b5fbf92fa` | `41f265609afacb56` / `d985441752094ee2` |

### Root-end gaps, 50,000 fixed-sound roots from 3604000 (measured, `out/gaps.md`)

| Writer | Doubled | One-syllable `c` | Bare `c` | /k s/ `x` | /g z/ `x` |
| --- | ---: | ---: | ---: | ---: | ---: |
| trigram before | 48.6% | 302 of 715 | 237 | 48.6% | 28.4% |
| trigram after | 70.4% | 83 of 715 | 262 | 60.2% | 37.9% |
| bigram before | 44.1% | 320 of 715 | 469 | 77.3% | 70.5% |
| bigram after | 69.2% | 89 of 715 | 454 | 72.2% | 73.7% |
| dictionary (study) | 70.1% | 12 of 132 | 18 | 81.0% | 98.1% |

The trigram rows equal the study's scratch shipped and scratch ES rows.

### The three misread-`c` counts, same 50,000 seeds (measured, `out/counts/`)

The #613 collector and detectors (`probes/collect.ts`, `probes/count.ts`), unchanged.

| Writer | `c` for /k/ before e, i, y in the root | `c` for /k/ at the join | `c`/`sc` for /s/ before a, o, u |
| --- | ---: | ---: | ---: |
| trigram before / after | 0 / 0 | 0 / 0 | 0 / 0 |
| bigram before / after | 111 / 146 | 0 / 0 | 21 / 28 |

The bigram does not take the misread pairs (#613), so its counts move with its draws. Out of scope, trigram: bare
root-final `c` for /k/ 705 → 511; soft `g` before a, o, u 35 → 44.

### Held out by word family (measured, `out/heldout-*.json`)

10 folds by family (first five letters), 5 replicates, 20,851 roots. Each side's own fit, on the roots outside the
fold, with its own misread pairs (`probes/heldout-build.ts`). Median, then lowest to highest.

| Writer | Exact match | Writer-rare letter trigram | Real word | Doubled | One-syllable `c` /132 | Bare `c` | /k s/ `x` | /g z/ `x` |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| trigram before | 40.80 (40.61 to 41.09) | 4.17 (3.91 to 4.31) | 3.44 | 52.8% | 38 | 41 | 68.9% | 96.3% |
| trigram after | 42.35 (42.05 to 42.42) | 4.58 (4.35 to 4.69) | 3.67 | 63.4% | 13 | 17 | 70.5% | 100% |

The study's scratch ES gave 42.32 and 4.58. The dictionary's own writer-rare rate is 6.15.

### Packets of 48 fixed roots (measured, `out/packets-trigram.md`)

PR #611's four packets (seeds 604000, 704000, 804000, 904000, step 25), every changed row with sounds, before and
after units. 82 of 192 rows change, as in the study.

### End to end through the public API (measured, `out/changed/`)

`probes/changed.ts` from #613. Columns: seed, sounds, parts before, parts after, word before, word after, the
misread group before.

- `fitted-pair-trigram-suffixed.tsv`: 2,054 of the first 5,000 suffixed words from 3604000 change.
- `fitted-pair-trigram-words.tsv`: 2,098 of the first 5,000 words change.
- `fitted-pair-trigram-roots.tsv`: 8,325 of the first 20,000 bare roots change.
- The bigram files: 2,249, 2,389 and 9,794.

Most changes are reshuffles: the chain draws a whole root, so new end counts move the backward sums and earlier
draws on the same seed. End to end a new written length can also change which root attempt wins. (inferred)

### Real words per 20,000 words from 2604000 (measured, `out/real-words-*.md`)

`novelty.ts` from `archive/issue-604-end-to-end-words`.

| Writer | Real words before | after | Distinct words before | after |
| --- | ---: | ---: | ---: | ---: |
| default | 6.12% | 6.12% | 97.78% | 97.78% |
| `fitted-pair-bigram` | 6.54% | 7.06% | 98.03% | 98.06% |
| `fitted-pair-trigram` | 8.14% | 8.16% | 97.70% | 97.71% |

### Size and time (measured, `out/sizes.txt`, `out/timing.txt`)

| | before (v1) | after (v2) |
| --- | --- | --- |
| Pairs | 606 | 862 |
| Two-pair histories / counts | 6,117 / 26,920 | 7,563 / 30,153 |
| Letter-and-pair histories | 3,022 | 4,037 |
| Bigram table in source, bytes (gzipped) | 40,920 (15,244) | 53,433 (19,563) |
| Trigram table in source, bytes (gzipped) | 182,095 (57,515) | 216,089 (68,179) |
| Trigram writer per root, best of 3 | 0.196 ms | 0.132 ms |
| Bare trigram word per root, best of 3 | 0.410 ms | 0.298 ms |
| Trigram writer build, best of 20 | 5.0 ms | 6.1 ms |

The last sound has fewer options under its end key, so the backward pass does less. (inferred) Load average 3.5 to
4.6 during the timing.

## Reading the packets (guess)

Better: `snic` → `snick`, `extif` → `extiff`, `des` → `dease`, `tron` → `trone`, `drean` → `dreen`, `deplu` →
`deploo`, `dithe` → `ditha`, `lischie` → `lischa`, `cador` → `cader`.

Worse: `relax` → `relics`, `reninseek` → `reninceic`, `athinake` → `athonnaic` (the study's `-eic`/`-aic` cost),
`strang` → `strangue`, `sily` → `silly` for /ˈsaɪ.laɪ/, `fow` → `phaw`, `telfer` → `tlefer`, `bitity` → `bititi`,
`drilled` → `drilied`.

Most other rows are sideways reshuffles of medial letters.

## Tests

`bun test src` on the final tree: 1,406 pass and 2 fail. Both fail the same way at `73f17007` under bun:
`samples root stop junctions near the audited English rates` (default generator, unchanged), and an `eachBind
expects a function` error that bun raises on `describe.each` in `final-e.test.ts`, whose 48 tests all pass.

One test needed a new bound. The final-e witness "consonant + ye for /aɪ/ merges with -ed" with the trigram found
none within its 4,000 seeds: the first witness moved from seed 2,756 to 4,574. The rate is 4 in 20,000 `-ed` words
before and after (measured, a scratch count), so the bound is now 6,000.

## Files

- `out/`: every result above.
- `probes/`: the scripts. Each reads its inputs from environment variables (`STUDY`, `REPO`, `BEFORE`, `AFTER`,
  `SIDE`, `ALIGNED`, `CMU`, `ROOT_JSON`). `match.ts`, `gaps-build.ts`, `heldout-build.ts`, `sizes.ts` and
  `build-time.ts` are new. `collect.ts`, `views.ts`, `count.ts`, `digest.ts`, `changed.ts` and `timing.ts` are from
  the #613 evidence. `packets.ts` is PR #611's. `novelty.ts` is from `archive/issue-604-end-to-end-words`.

## Inputs

Found on this machine by checksum, as the study lists them: `aligned.jsonl` (`0ce2c65f…6090`), `cmudict.dict`
(`81917843…3d22`), `root.json` (`89fd0e23…1e22`). The fit at `73f17007` on these inputs reproduced all three v1
tables byte for byte before the change.
