# #604 W5: why the fitted trigram under-writes three root-end patterns

## Goal

Find out why `fitted-pair-trigram` writes too few final doubles (`-ck`, `-ll`, `-ss`, `-ff`), too many bare final
`c`, and too few `x`. Then prototype the smallest change that closes each gap. This is a study only. Nothing here
is committed to the repository.

## Answer

- The chain never sees the end of the root when it scores a pair. In the draw weight A(w)·F(w), every level of A
  is fitted on all positions, so medial spellings dominate. The end enters only through F, the chance of
  finishing after w. (measured, `out/traces.md`, `out/e-traces.md`)
- The gap is not a missing level or weak smoothing. The two-pair history is seen in 1353 of 1355 doubling sites
  and 713 of 715 `c` sites. (measured, `out/levels.md`)
- The fix is a table change: give the root's last sound its own key. The best variant is **ES**. It marks the
  last sound with its syllable's stress and an end mark (`k+$`, `ə-$`), refits both tables, and leaves the chain
  and its Witten-Bell smoothing as shipped. It adds no tunables and no writer rule. (measured)
- ES brings doubling and one-syllable `-c` to the dictionary's level: 70.4% doubled (dictionary 70.1%). It writes
  83 of 715 sites `c` (dictionary rate 9 to 11%). It raises root-final `x` for /k s/ from 48.6% to 60.2%.
  (measured)
- The smallest shippable step is **E**, the end mark without stress. It helps `x` and the bare `-oc`/`-erc` `c`
  most. It barely moves one-syllable `-c` (263 of 715) and it costs `ll` after /ɛ/. (measured)
- /g z/ written `x` (28% against 98%) is mostly composition. The dictionary writes `x` for /g z/ almost only in
  an unstressed first-syllable `ex-`. Generated roots put /g z/ in contexts the dictionary never has. Do not port
  it with a rule. (measured composition; the advice is inferred)

## The three gaps

At origin/main `86e7030d`, 50,000 seeds from 3604000, sounds held fixed. The three columns are legacy, the
trigram, and the dictionary.

| Gap | legacy | trigram | dictionary | trigram on dictionary sounds |
| --- | ---: | ---: | ---: | ---: |
| Final doubling, one syllable, short vowel + /f s l z k/ | 80.6% | 48.6% | 70.1% | 57.4% |
| One syllable, short vowel + /k/ written `c` | 15/708 | 302/715 | 12/132 | 91/396 |
| Bare root-final `c` outside -ic/-ac | 2 | 237 | 18 | 84 |
| Root-final /k s/ written `x` | 8.8% | 48.6% | 81.0% | 77.7% |
| /g z/ written `x` | 81% | 28.4% | 98.1% | 98.1% |

The scratch chain reproduces the shipped trigram letter for letter on 2,000 of 2,000 fixed roots (measured,
`probes/verify.ts`). The trigram figures above come from it and match the W5 inventory exactly.

## Cause of each gap

### How the end enters a draw

The chain draws a whole root. A backward pass sums the ways to finish, then a forward pass draws each pair with
weight A(w)·F(w).

- A(w) = P(w | two pairs before), smoothed through six levels: unigram, last letter, last two letters, pair,
  letter and pair, two pairs.
- F(w) is the chance of finishing the root after w. For the last sound, F = P(END | b, w).

No level of A knows that w is the root's last pair. Witten-Bell then compounds the penalty: a spelling that occurs
only at the end is rare at every level, so it gets little mass at every level. (measured by trace)

Example, /…tɚk/ (`out/traces.md`). A gives `c` 0.027 and `k` 0.000031. F gives `c` 0.013 and `k` 0.54. So `c`
wins about 20 to 1 at a root's end, where the dictionary writes `-erk`. (measured)

### Gap 1: final doubling

- The pair level already gives the target 51.8%. The levels above it add nothing. (measured, `out/levels.md`,
  "Cut at pair")
- The cause is the history `i ɪ`. After it the target has 24.6% at the decisive draw. In the dictionary, /ɪk/ at
  a root's end is mostly the unstressed `-ic` (576 roots against 23 `-ick`). The pair `i ɪ` carries no stress, so
  the stressed one-syllable /ɪk/ inherits `-ic`. (measured, `out/dictfacts.md`)
- The same holds for /ɛl/ and /ɪs/. Their medial counts favour the single letter. (measured, `out/composition.md`)

### Gap 2: root-final `c`

- One-syllable `-c` is gap 1 again: stress is not in the key, so the unstressed `-ic` mass leaks into stressed
  one-syllable roots. (measured: stressed one-syllable /k/ is `ck` 92 against `c` 12. Unstressed in 2+ syllables
  it is `c` 583 against `ck` 10.)
- Bare `-oc`/`-erc`/`-ec` is the end blindness alone. `c` is common medially before a vowel, so A favours it, and
  only F argues against it. (measured, traces)

### Gap 3: `x`

- Hypothesis 2 (`x` undercounted as a two-sound pair) is rejected. `x` competes as one /k s/ pair on equal A·F
  terms. The aligner groups `x` as one /k s/ pair in 97 of 121 root-final roots. (measured, `out/dictfacts.md`)
- /k s/: the end blindness again. Example, /bæks/: (`b`,`a`) is followed by `ck` 75 of 228 times and by `x` 0
  times, so A prefers `ck`+`s`. The end mark lifts `x` from 2% to 47% (E) and 55% (ES). (measured,
  `out/e-traces.md`)
- /g z/: hypothesis 3 (honest back-off in contexts the dictionary lacks) holds. The dictionary writes `x` for /g z/
  after the first-syllable `e` of `ex-` in 45 of 54 roots. 39 of the 95 generated sites have no dictionary context.
  At the generated composition the dictionary's own rate is 60.7%, not 98%. (measured, `out/composition.md`)
- Hypothesis 4 (aligner grouping): no effect on `ck` or `ll`. Small for `x`: six `x`=/g/ + `h`=/z/ misalignments
  (the `exh-` type). These feed the `lentexhald` and `baaxart` regressions below. (measured)

## Prototype

All variants keep the shipped six levels and Witten-Bell smoothing. They change only the keys the tables are
fitted on (`probes/variants.ts`).

| Variant | What it changes |
| --- | --- |
| S3, S2 | A stress tag above the two-pair level (three or two values) |
| E | The root's last sound is marked `$`, so final pairs are their own tokens |
| V | Every nucleus sound is marked `+` (stressed) or `-` (unstressed) |
| EV | E and V |
| ES | The last sound carries its syllable's stress and `$` (`k+$`, `ə-$`). Other sounds as shipped |

A marked sound with no fitted pair falls back to the other stress, then to no end mark, then to the plain sound
(`unmark` in `probes/model.ts`). Only /ɜ/ ends a generated root with no final pair (31 of 50,000). It already
used the fallback. (measured, `probes/nofinal.ts`)

### Gaps on fixed sounds (50,000 roots)

| Variant | Doubled | One-syllable `c` /715 | Bare `c` | /k s/ `x` | /g z/ `x` |
| --- | ---: | ---: | ---: | ---: | ---: |
| shipped | 48.6% | 302 | 237 | 48.6% | 28.4% |
| S3 | 58.2% | 180 | 243 | 50.5% | 32.6% |
| S2 | 58.9% | 193 | 234 | 49.5% | 29.5% |
| E | 55.4% | 263 | 72 | 62.0% | 41.1% |
| V | 62.3% | 136 | 396 | 51.9% | 21.1% |
| EV | 69.1% | 87 | 186 | 58.8% | 32.6% |
| ES | 70.4% | 83 | 262 | 60.2% | 37.9% |
| dictionary | 70.1% | 12/132 | 18 | 81.0% | 98.1% |
| expected at generated composition | 73.5% | 10.9% | | 82.1% | 60.7% |

The last row weights the dictionary's rate per sound context by how often generated roots reach that context
(`out/composition.md`). (measured)

### Gaps on dictionary sounds respelled (3 draws per root)

| Variant | Doubled | One-syllable `c` /396 | Bare `c` | /k s/ `x` | /g z/ `x` |
| --- | ---: | ---: | ---: | ---: | ---: |
| shipped | 57.4% | 91 | 84 | 77.7% | 98.1% |
| S3 | 64.8% | 46 | 63 | 79.6% | 98.1% |
| S2 | 64.9% | 53 | 70 | 79.9% | 98.1% |
| E | 63.0% | 77 | 51 | 82.4% | 98.1% |
| V | 64.1% | 43 | 68 | 78.8% | 98.1% |
| EV | 68.4% | 32 | 48 | 79.9% | 98.1% |
| ES | 67.3% | 42 | 47 | 79.6% | 98.1% |

### Bare `c` split

ES and EV raise the bare-`c` count while they cut `-oc`/`-erc`/`-ec`. The rise is `-ic` after a long or diphthong
vowel in an unstressed last syllable: /i:k/, /aɪk/, /eɪk/ written `-eic`, `-aic`. The dictionary has none of
these sound sequences, so the chain backs off to unstressed final /ɪk/ = `-ic`. (measured, `out/rootfinal-c-split.md`;
the cause is inferred)

| Variant | Bare `c` | after `i` | after anything else | of which one syllable |
| --- | ---: | ---: | ---: | ---: |
| shipped | 237 | 62 | 175 | 43 |
| E | 72 | 21 | 51 | 15 |
| V | 396 | 137 | 259 | 34 |
| EV | 186 | 128 | 58 | 13 |
| ES | 262 | 190 | 72 | 12 |
| S3 | 243 | 57 | 186 | 52 |

### Held out by word family (10 folds, 5 replicates, 20,851 roots)

| Variant | Exact match | Writer-rare trigram | Real word | Doubled | One-syllable `c` /132 | Bare `c` | /k s/ `x` | /g z/ `x` |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| shipped | 40.80 (40.61 to 41.08) | 4.16 (3.90 to 4.31) | 3.44 | 52.8% | 38 | 41 | 68.9% | 96.3% |
| E | 41.77 | 4.47 | 3.76 | 54.7% | 37 | 24 | 69.7% | 100% |
| V | 42.26 | 4.32 | 3.37 | 60.9% | 18 | 36 | 66.4% | 94.4% |
| EV | 43.22 | 4.68 | 3.65 | 63.1% | 17 | 24 | 67.2% | 98.1% |
| ES | 42.32 (42.04 to 42.41) | 4.58 (4.36 to 4.68) | 3.68 | 63.4% | 13 | 17 | 70.5% | 100% |

Gap columns are from replicate 0. The dictionary's own writer-rare rate is 6.15. Shipped reproduces PR #611's
40.80 and 4.16. (measured, `out/heldout-*.json`)

### Packets: the 192 roots of archive/pr-611

| Variant | Changed rows | Rows with a root-end pattern |
| --- | ---: | ---: |
| E | 64 | 3 |
| V | 61 | 3 |
| EV | 99 | 5 |
| ES | 82 | 5 |

The chain draws the whole root jointly, so any change to a final key moves the backward sums and reshuffles
earlier draws on the same seed. Most changed rows are such reshuffles, not systematic changes. Example: `relax`
becomes `relics` under E. Read `out/packets.md` for every changed row. (measured; the reshuffle reading is
inferred)

`out/site-packet.md` holds gap sites only, 20 per pattern. Readings:

- ES fixes `thric` to `thrick`, `gric` to `grick`, `whic` to `whick`, `syc` to `sick`, `dic` to `dick`, `snic` to
  `snick`, `pok` to `pock`, `ac` to `ack`.
- E fixes `hec` to `heck`, `rel` to `rill`, `bef` to `biff`, `backs` to `bax`, `clokes` to `cloax`, `iverics` to
  `iverix`.
- Regressions: `purvehoc`, `nomac`, `quagsm`, `easics`; under ES also `cellax`, `ebbercs`, `pamereic`,
  `reninceic`. /g z/: `lentexhald` and `baaxart` come from the `exh` misalignment.

### Decisive-draw traces

From `out/e-traces.md`, the target's share of the last draw:

| Root | Target | shipped | E | ES |
| --- | --- | ---: | ---: | ---: |
| /θrɪk/ | `ck` | 13.3% | 12.5% | 85.6% |
| /…tɚk/ | `k` | 4.6% | 100% | 66.9% |
| /bɛl/ | `ll` | 82.9% | 71.9% | 71.9% |
| /bæks/ | `x` | 2.0% | 46.6% | 54.5% |
| /strɪks/ | `x` | 28.0% | 39.6% | 63.6% |

### Size and speed

On the production path: tables refitted by the repository's `fitPairBigramTable`/`fitPairTrigramTable` from
marked sounds, spelled by the unchanged `createFittedPairTrigramWriter`. It matches the scratch chain on 2,000 of
2,000 roots for every variant. (measured, `out/production.md`)

| Variant | Pairs | Two-pair histories | Counts | Bigram table | Trigram table |
| --- | ---: | ---: | ---: | --- | --- |
| shipped | 606 | 6117 | 26920 | 40 KB (15 KB gzipped) | 178 KB (56 KB gzipped) |
| E | 770 | 7273 | 29522 | 49 KB (18 KB) | 204 KB (64 KB) |
| V | 711 | 7286 | 29824 | 48 KB (17 KB) | 202 KB (64 KB) |
| EV | 903 | 8515 | 32407 | 57 KB (21 KB) | 230 KB (72 KB) |
| ES | 862 | 7563 | 30153 | 52 KB (19 KB) | 211 KB (67 KB) |

Time per root, 10,000 roots, 5 interleaved rounds, machine load 4 to 7 (`out/speed.md`): shipped 0.211 ms, E 0.161,
ES 0.151, EV 0.136. Build: 12.7, 12.3, 10.7, 10.8 ms. The marked variants are faster because the last sound has
fewer options. The single runs in `out/production.md` were not interleaved and are noisy. (measured)

## Recommendation

- **Where the fix belongs:** the tables. The fix is information in the pair keys, not a new smoothing level and
  not a writer rule. A stress tag above the two-pair level (S3, S2) is the chain-change version. It does less,
  because the stress has to be seen with the exact two-pair history. (measured)
- **Recommended: ES.** It closes gaps 1 and 2 to dictionary level on fixed sounds and on held-out roots. It lifts
  /k s/ `x` to about 60%. Held-out exact match rises from 40.80 to 42.32. (measured)
- **Smallest shippable: E.** One mark, same code path. It fixes `-oc`/`-erc` and helps `x`. It leaves
  one-syllable `-c` at 263 of 715 and lowers `ll` after /ɛ/. (measured)
- **Cost of ES to read before shipping:** `-eic`/`-aic` for unstressed /i:k/, /aɪk/, /eɪk/ (190 roots after `i`
  against 62 shipped). These sound sequences are absent from the dictionary. (measured count; whether they read
  badly is the maintainer's call)
- **/g z/:** leave it. The gap is composition. (inferred)

### What a real implementation needs

1. Mark the aligned root's last sound in the table fit. Run `isLeftOutOfFit` (the letter-name rule) on the plain
   sounds first. Marking first lets roots like `e` /i:/ back into the fit, and the production check then matched
   scratch on only 1,999 of 2,000. (measured)
2. Mark the writer input's last sound the same way before the draw.
3. When the table has no pair for a marked sound, fall back in a fixed order: the other stress, then no end mark,
   then the plain sound. (`unmark` in `probes/model.ts`)
4. Refit both tables. The trigram backs off to the bigram's pair levels.

## Files

- `probes/`: the scratch chain (`model.ts`), the variants (`variants.ts`), and every script. Each script's first
  comment gives its command.
- `out/`: traces, level counts, composition, dictionary facts, measures, held-out results, packets, size and speed.
- `data/fixed-2k.jsonl`: the first 2,000 fixed roots. `data/digests.tsv`: SHA-256 of every input.

## Regenerate

Inputs by environment variable:

- `REPO`: a checkout of `unglish/word-generator` at `86e7030d`. `git archive 86e7030d` works.
- `ALIGNED`: the writer alignment's `aligned.jsonl`, writer-alignment-v2, SHA-256 `0ce2c65f…6090`.
- `CMU`: `cmudict.dict`, SHA-256 `81917843…3d22`.
- `ROOT_JSON`: the root ledger `root.json` (ledger digest `2eacf788…`).

`npm` and `node_modules` are not needed. Run with `bun`.

```sh
cd probes
REPO=… bun collect.ts --base 3604000 --count 50000 --out fixed.jsonl     # 9.8 MB, left out
REPO=… ALIGNED=… bun verify.ts fixed.jsonl
REPO=… ALIGNED=… bun trace.ts fixed.jsonl TRACE_DIR                     # 77 MB of traces, left out
bun summarize.ts TRACE_DIR > ../out/levels.md
bun examples.ts TRACE_DIR > ../out/traces.md
REPO=… ALIGNED=… bun probe-e.ts > ../out/e-traces.md
REPO=… ALIGNED=… bun dictfacts.ts > ../out/dictfacts.md
REPO=… ALIGNED=… bun dictfacts2.ts > ../out/dictfacts-x.md
REPO=… ALIGNED=… bun measure.ts fixed.jsonl ES > ../out/measure-ES.json   # one variant per run
REPO=… ALIGNED=… bun composition.ts fixed.jsonl shipped E ES EV > ../out/composition.md
REPO=… ALIGNED=… bun splitc.ts fixed.jsonl shipped,E,V,EV,ES,S3 > ../out/rootfinal-c-split.md
REPO=… ALIGNED=… CMU=… ROOT_JSON=… bun heldout.ts ES ../out/heldout-ES.json
REPO=… ALIGNED=… bun packets.ts E,ES,EV,V > ../out/packets.md
REPO=… ALIGNED=… bun site-packet.ts fixed.jsonl E,ES,EV 20 > ../out/site-packet.md
REPO=… ALIGNED=… bun production.ts fixed.jsonl > ../out/production.md
REPO=… ALIGNED=… bun speed.ts fixed.jsonl 10000 5 > ../out/speed.md
```

`fixed.jsonl` must match `fixed-3604000.jsonl` in `data/digests.tsv`. Its first 2,000 lines are
`data/fixed-2k.jsonl`.
