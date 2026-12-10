# PR #614 evidence: leave roots with a vowel sound on no vowel letter out of the fit

## Goal

The fitted writers stop writing a vowel sound with letters that hold no vowel letter (`sifet` with `t` for /eɪ/,
`rabbw` with `w` for /u/, `burbh` with `h` for /eɪ/). The misaligned dictionary roots leave the table fit, and the
three tables are refitted. Done means no such pair is left in the tables except syllabic consonants, the default
generator is byte-identical, and there is a before and after measurement.

"Before" is `8a1c0e0c`, the head of PR #614. "After" is the branch `feat/604-root-end-keys` at `0bfe02e1`, one
commit on top. Labels: *measured* means the number is in `out/`. *Inferred* follows from measured numbers and the
code. *Guess* is a reading judgment.

## What changed

1. `evaluation/corpus/writer-fit.ts`: `spellsVowelWithoutVowelLetter(pair)` is true when the pair's letters hold no
   `a e i o u y` and one of its sounds is a nucleus. A syllabic consonant (/ə/ and one consonant in the pair, either
   order) and `r` for /ɚ/ are kept. `isLeftOutOfFit` leaves out a root with such a pair, beside the letter-name
   rule, so all three tables lose the same roots. The rule is recorded as
   `letter-name-and-vowelless-pair-roots-v1`.
2. The three tables, refitted with `bun evaluation/corpus/build-fitted-writer-data.ts --source cmudict.dict
   --phase-one root.json` on the pinned inputs. At `8a1c0e0c` the same command reproduced all three tables byte for
   byte (measured). The table versions stay `fitted-writer-v1`, `fitted-pair-bigram-v2`, `fitted-pair-trigram-v2`;
   `source.leftOut` names the new rule.
3. Tests: `evaluation/review/writer-fit.test.ts` checks that `ballet` (`t` /eɪ/), `nephew` (`w` /u/) and `castle`
   (`t` /ə/) leave the fit, that `giggly`, `rhythm`, `prism` and `acquirer` stay, and that the three fits leave out
   the same roots. The test helper now marks vowel sounds as nuclei. `src/core/writers/fitted-pair-bigram.test.ts`
   pins three new spellings (below).
4. `docs/fitted-writer.md` (the rule, the count, sizes) and one pointer in `docs/cmu-writer-alignment.md`.

## Roots left out (measured, `out/left-out.tsv`)

97 of the 20,848 aligned roots, 20,751 fitted (was 28 and 20,820). The letter-name clauses leave out the same 28 as
before. The new clause leaves out 69. Their offending pairs: `t` /eɪ/ 20 (*ballet*, *bouquet*, *cabaret*, *valet*),
`t` /ə/ 18 (*castle*, *bristle*, *mistletoe*, *departmental*), `w` /u/ 4 (*nephew*, *ewer*), and one or two each of
`h` /aʊ/ (*hour*), `h` /i:/ (*vehement*), `h` /eɪ/ (*tabbouleh*), `h` /ə/ (*silhouette*), `n` /ɑ/ (*denouement*),
`n` /ɑ n/ (*genre*), `n` /ɛ/ (*pigmented*), `n` /ɪ/ (*preadolescence*), `s` /ɑ/ (*bourgeois*), `s` /u/
(*rendezvous*), `s` /eɪ/ (*demesne*), `s` /i: z/ (*ids*), `t` /u/ (*debut*), `d` /i: dʒ/ (*procedure*), `g` /ɛ/
(*phlegm*), `m` /ɪ/ (*disembody*), `f` /ɑ f/ (*coif*), `r` /ɑ r/ (*abattoir*), `r` /aɪ ɚ/ (*choir*), `r` /ʌ r/
(*conjurer*).

Read by hand: every one of the 69 is a real word whose alignment gives the vowel to a silent or wrong consonant. None
is a harmless oddity. The `-stle` words are spelled normally, but their alignment `s t=ə le=l` is the fault the
rule targets, so they belong on the list. `ids` is a letter-name reading (*I.D.s*) the first clauses miss. (guess)

## Tables (measured, `out/table-pairs-*.txt`, `out/pair-loss.md`)

Pairs that spell a vowel sound with no vowel letter, in any of the three tables: 52 before, 0 after, besides the
exceptions (`s` /z ə/, `l` /ə l/, `m` /ə m/, `r` /ɚ/), whose counts are unchanged.

| | before | after |
| --- | ---: | ---: |
| Pairs | 862 | 827 |
| Pair bigrams | 7,887 | 7,770 |
| Two-pair histories / counts | 7,563 / 30,153 | 7,460 / 29,981 |
| Letter-and-pair histories | 4,037 | 3,970 |
| Control sequences | 56 | 48 |
| Bigram table bytes (gzipped) | 53,433 (19,563) | 52,422 (19,191) |
| Trigram table bytes (gzipped) | 216,089 (68,179) | 214,225 (67,643) |
| Control table bytes | 7,091 | 6,688 |

The left-out roots took some real pairs with them. Gone: `che` /ʃ/ (5, *cachet*, *sachet*, *crochet*), `lle` /l/
(2), `are` /ɚ/ (1), `sce` /s/ (1), and alignment debris such as `oi` /w/ (6), `t` /n/ at the end (2), `zvou` /v/
(1). Thinned: `ge` /ʒ/ 5 → 1, `que` /k/ 7 → 2. (measured)

## Vowel sounds on no vowel letter, 50,000 fixed trigram roots from 3604000 (measured, `out/vowelless-trigram.md`)

Roots held fixed from the default generator, spelled by `fitted-pair-trigram` (`collect.ts` from #613).

| Pair | Start | Middle | End | Whole root | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| `t` /eɪ/ | 0 → 0 | 3 → 0 | 55 → 0 | 4 → 0 | 62 → 0 |
| `h` /eɪ/ | 0 → 0 | 0 → 0 | 33 → 0 | 0 → 0 | 33 → 0 |
| `t` /ə/ | 0 → 0 | 26 → 0 | 0 → 0 | 0 → 0 | 26 → 0 |
| `w` /u/ | 0 → 0 | 0 → 0 | 19 → 0 | 0 → 0 | 19 → 0 |
| `s` /i: z/ | 0 → 0 | 0 → 0 | 8 → 0 | 0 → 0 | 8 → 0 |
| `n` /ɛ/ | 0 → 0 | 7 → 0 | 0 → 0 | 0 → 0 | 7 → 0 |
| `s` /ɑ/ | 0 → 0 | 0 → 0 | 7 → 0 | 0 → 0 | 7 → 0 |
| `n` /ɑ/ | 0 → 0 | 4 → 0 | 0 → 0 | 0 → 0 | 4 → 0 |
| seven others | 1 → 0 | 6 → 0 | 2 → 0 | 0 → 0 | 9 → 0 |
| **All** | 1 → 0 | 46 → 0 | 124 → 0 | 4 → 0 | 175 → 0 |

The kept exceptions are unchanged: `l` /ə l/ 3, `r` /ɚ/ 10, `s` /z ə/ 8. 790 of the 50,000 roots are spelled
differently (`out/fixed-roots-changed-trigram.tsv`).

## Root-end gaps, same 50,000 roots (measured, `out/gaps.md`)

| Writer | Doubled | One-syllable `c` | Bare `c` | /k s/ `x` | /g z/ `x` |
| --- | ---: | ---: | ---: | ---: | ---: |
| trigram before | 70.4% (954/1355) | 83 of 715 | 262 | 60.2% | 37.9% |
| trigram after | 70.3% (953/1355) | 83 of 715 | 262 | 60.2% | 37.9% |
| bigram before | 69.2% | 89 of 715 | 454 | 72.2% | 73.7% |
| bigram after | 69.2% | 89 of 715 | 454 | 72.2% | 73.7% |

## Held out by word family (measured, `out/heldout-*.json`)

10 folds by family (first five letters), 5 replicates, 20,851 roots, each side's own fit on the roots outside the
fold (`heldout-build.ts` from #614). Median, then lowest to highest.

| Trigram | Exact match | Writer-rare letter trigram | Real word | Doubled | One-syllable `c` /132 | Bare `c` |
| --- | --- | --- | --- | ---: | ---: | ---: |
| before | 42.35 (42.05 to 42.42) | 4.58 (4.35 to 4.69) | 3.67 | 63.4% (227/358) | 13 | 17 |
| after | 42.33 (42.01 to 42.45) | 4.63 (4.39 to 4.69) | 3.66 | 63.2% (227/359) | 13 | 17 |

Both moves are inside the replicate spread. (measured spread; the reading is inferred)

## Packets of 48 fixed roots (measured, `out/packets-trigram.md`)

PR #611's four packets (seeds 604000, 704000, 804000, 904000, step 25): 0 of 192 rows change. At the 1.6% change
rate of the 50,000 roots, about 3 were expected. (inferred)

## End to end (measured, `out/changed/`)

`changed.ts` from #613. Columns: seed, sounds, parts before, parts after, word before, word after, misread group
before.

| Writer | First 5,000 words | First 5,000 suffixed words | First 20,000 bare roots |
| --- | ---: | ---: | ---: |
| `fitted-pair-trigram` | 76 | 61 | 303 |
| `fitted-pair-bigram` | 82 | 78 | 357 |
| `fitted-context-free` | 442 | 436 | 1,826 |

Among the fixed roots: `barmet` → `barme`, `digt` → `digae`, `rabbw` → `rabbu`. End to end, where the sounds stay
the same, the trigram changes read: `letswren` → `laceren`, `plets` → `plays`, `subpoemehed` → `subpoemayed`, `jadewize` → `juduize`, `spental` → `spenel`,
`chistle` → `chissile`, `surgeted` → `sursayed`, `surgeman` → `sursiman`, `atorbes` → `atorbays`. /ʒ/ after /ɚ/
moved from `ge` to `s` (`sazurgeys` → `sysuregees`), because the `ge` /ʒ/ of *genre* and *bourgeois* left. Some
words take a different root attempt, as the written length changes which attempt wins. (guess for the reading,
inferred for the cause)

The context-free control changes more, because it has no context to absorb a lost count: each sound's
letter-group shares move directly. (inferred)

## Real words per 20,000 words from 2604000 (measured, `out/real-words-*.md`)

| Writer | Real words before | after | Distinct words before | after |
| --- | ---: | ---: | ---: | ---: |
| default | 6.12% | 6.12% | 97.78% | 97.78% |
| `fitted-pair-bigram` | 7.06% | 7.08% | 98.06% | 98.05% |
| `fitted-pair-trigram` | 8.16% | 8.16% | 97.71% | 97.70% |
| `fitted-context-free` | 3.48% | 3.52% | 99.25% | 99.22% |

## Digests (measured, `out/digests/`)

SHA-256 prefixes through `createGenerator` and `generateWord`, seeds from 3604000 (`digest.ts`).

| Config | 5,000 traced words, before / after | 20,000 roots, before / after |
| --- | --- | --- |
| default (`legacy`) | `af4ec2cf12352976` / same | `355dd7d958032e1b` / same |
| `fitted-context-free` | `d2b5337e7b9d972c` / `4ff0e21abcddc1f0` | `5ed7c4a22d5985d0` / `001bc97cb6cac8db` |
| `fitted-pair-bigram` | `cf36e4c7b1c7c670` / `54e651c5629d5b29` | `b6d577a9ba6eef70` / `e224a31a5081ffda` |
| `fitted-pair-trigram` | `e93baad3a1beb9ca` / `0caa58f258f872ac` | `41f265609afacb56` / `36e34bc3f5ccc685` |

The "before" digests here, at `8a1c0e0c`, equal `out/digests/after.txt` in the #614 packet. The #614 README's table
lists them under "before"; its labels look swapped. (measured digests; the swap is inferred)

## Tests

Run with bun on the final tree (no `node_modules`, so no lint or typecheck here). (measured)

- `bun test src`: 1,406 pass and 2 fail. Both fail at `8a1c0e0c` under bun too, as the #614 packet records: the
  default generator's `samples root stop junctions near the audited English rates`, and bun's `eachBind expects a
  function` on `describe.each` in `final-e.test.ts`.
- `bun test evaluation/review`: 355 pass and 33 fail. The same 33 fail at `8a1c0e0c` (354 pass), by test name. They
  are CLI tests that run node with tsx.
- `evaluation/review/writer-fit.test.ts` and `src/core/writers`: 46 pass, 0 fail.
- A second refit from the committed code reproduces all three tables byte for byte.

## What is left

- `te` for /ə/ from *fasten*, *listen*, *christen* is the same silent `t`, but `te` holds a vowel letter, so this
  rule keeps it. It shows as `pangtedge` in a bigram pin. (measured pair; the fault is a guess)
- `che` /ʃ/ left the tables with the French `-et` roots, and `que` /k/ and `ge` /ʒ/ thinned. A writer that wants
  them back needs those roots realigned, not kept misaligned. (inferred)

## Files

- `out/`: every result above. The 52 MB `collect.ts` samples are left out; `probes/run-measure.sh` rebuilds them in
  about 35 seconds each.
- `probes/`: `run-measure.sh` runs everything. New here: `left-out.ts`, `table-pairs.ts`, `vowelless-roots.ts`,
  `root-diff.ts`, `pair-loss.ts`. From the #614 packet: `collect.ts`, `views.ts`, `digest.ts`, `gaps-build.ts`,
  `heldout-build.ts`, `packets.ts`, `changed.ts`, and `novelty.ts` with a row added for the control.

## Inputs

Found on this machine by checksum: `aligned.jsonl` (`0ce2c65f…6090`), `cmudict.dict` (`81917843…3d22`), `root.json`
(`89fd0e23…1e22`), and the study's `fixed-3604000.jsonl` (`1fde9ea2…`). The study probes are those of
`archive/issue-604-w5-root-end`, run against a checkout at `86e7030d`.

## A correction to the `archive/pr-614` evidence

The digest table in that tag's README has its before and after columns swapped for `fitted-pair-bigram` and
`fitted-pair-trigram`. Its digest files (`out/digests/before.txt` and `after.txt`) are right. For both pair
writers, the digest at `73f17007` is the one the README lists as "after".

## The W6 packet

`w6-packet/w6-packet.md` puts today's words beside the trigram's, 192 seeds end to end at `0bfe02e1`. The
other files there are the same words per seed block, the counts on 5,000 words and the real-word rates on 20,000.
