# PR #613 evidence: hard and soft c for the pair trigram

Evidence for branch `feat/604-fitted-hard-c`, built on `7c6b7bba` (the head of PR #612). "Before" is `7c6b7bba`.
"After" is the branch head. Labels: *measured* means the number is in these files, *inferred* means it follows
from measured numbers and the code.

## What changed

1. **The join** (`src/config/english.ts`). Two new join rules, `hard-c-to-ck-before-soft` and
   `hard-c-to-k-before-soft`, run after `hard-c-to-ck` and `unstressed-ic-to-ick` on every e-, i- or y-initial
   suffix. A `c` for /k/ that ends the root as written becomes `ck` after a short single vowel letter (any
   stress) and `k` otherwise. A dropped final e blocks them.
2. **The pair trigram** (`fitted-pair-chain.ts`, `fitted-pair-trigram.ts`, `language-adapters.ts`). A pair the
   next pair's first letter misreads has no chance there. The pairs come from the language config:
   `hardLetters` gives `c`, `cc` and `tsc` for /k/ before e, i, y. `letterContexts` without `onsetBefore` gives
   `sc` and `c` for /s/ before a, o, u. The bigram and the control do not take them.

## The three counts (measured, `counts/`)

Sounds held fixed: 50,000 seeds from 3604000, 24,886 with a suffix. This uses the inventory's collector
(`scripts/collect.ts`) and its detectors (`scripts/count.ts`).

| Writer | c for /k/ before e, i, y inside the root | c for /k/ at the join | c or sc for /s/ before a, o, u |
| --- | ---: | ---: | ---: |
| `fitted-pair-trigram` before | 53 (21 `c`, 31 `cc`, 1 `tsc`) | 77 | 15 (10 `c`, 5 `sc`, all inside the root) |
| `fitted-pair-trigram` after | 0 | 0 | 0 |
| `fitted-pair-bigram` before / after | 111 / 111 | 105 / 0 | 21 / 21 |
| `fitted-context-free` before / after | 1,464 / 1,464 | 336 / 0 | 289 / 289 |
| `legacy` | 0 | 0 | 0 |

The same check through the public API (`scripts/zero-check.ts`, also a test): 3,000 traced trigram words from
3604000 gave 7 misread groups before and 0 after. 20,000 from 4604000 gave 0 after.

Free counts outside scope (trigram, after): bare root ending in `c` for /k/ 705 (704 before); soft `g` before
a, o, u 35 (35). The control still has 5 `c` for /s/ before an a-initial suffix (`findorc·al`). The trigram
has none.

## The fork at the root's end (measured, `fork/`)

`fork/join-77.tsv` lists the 77 words with the inside-root rule alone, then under A and under B. Patches are
in `fork/patches/`.

- **A** (the chain reads the suffix's first letter and gives a root-final `c` no chance before e, i, y). It
  fixes all 77. It also changes 74 other suffixed words that the existing join rules already spelled `ck`,
  and it redraws whole roots: `elempanick·ing` → `elempanik·ing`, `mack·ing` → `mach·ing`, `tick·ed` →
  `tych·ed`, `crick·ing` → `crych·ing`, `phanick·ed` → `phanik·ed` (`fork/a-vs-b.tsv`). Among the 77 it gives
  `ech·ing` for /ɪk/ and `doch·ed` for /əʊk/, where `ch` reads /tʃ/.
- **B** (the join respells every root-final `c` for /k/ the existing rules leave). It fixes all 77, keeps
  each root's other letters, and changes no other trigram word. It writes `ck` for 22 of them (`sick·ize`,
  `ack·ed`, `focack·ed`) and `k` for 55. Every `k` after a single vowel letter spells a long vowel
  (`dek·ed` /di:k/, `mik·ed` /maɪk/).

B was chosen. It reads better and is smaller: two config rules against new writer plumbing.

## Byte identity (measured, `digests.tsv`)

SHA-256 prefixes of 5,000 traced words (the whole `Word` JSON, trace included) and 20,000 bare roots from
3604000, through `createGenerator` and `generateWord` (`scripts/digest.ts`).

- Default generator (`legacy`): identical on both, trace included.
- `fitted-context-free` and `fitted-pair-bigram`: roots identical. Traced words differ in 28 and 6 of 5,000.
  Every one is the new join rule turning `c` into `k` or `ck` before an e-, i- or y-initial suffix, with the
  same pronunciation. On the 50,000 held-fixed seeds, 336 and 105 suffixed words change, all by the new rule
  (`scripts/diff.ts`).
- `legacy` words on the 50,000 held-fixed seeds: identical.

A first version of B without the dropped-e block left the default words identical. It changed a legacy repair
detail string in 3 of 5,000 traces. Legacy's hard-c pass simulates the join to see which root letters the
suffix keeps, and `moce` + `-ing` then came back as `mok`, not `moc`. The block restores byte identity.

## Words that change (measured, `changed/`)

End to end through the public API with the trigram config (`scripts/changed.ts`). Columns: seed, sounds,
parts before, parts after, word before, word after, the misread group before.

- First 5,000 suffixed words from 3604000: 22 change, 17 of them had a misread `c` before
  (`fitted-pair-trigram-suffixed.tsv`).
- First 5,000 words: 15 change, 12 had one (`fitted-pair-trigram-words.tsv`).
- First 20,000 bare roots: 42 change, 26 had one (`fitted-pair-trigram-roots.tsv`).
- Held fixed: 87 of 50,000 roots change, 68 had one (`scripts/rootdiff.ts`).

The others are reshuffles. The chain samples a whole root, so a change in odds moves some draws (`excinot` →
`excenot`, `aukill` → `oakill`). End to end, a root's new written length can also change which root attempt
wins (`echor·ly` → `eller·ly`).

## Time per root (measured, `timing.txt`)

Trigram config, 20,000 roots, best of 3 interleaved rounds. A bare word: 0.632 ms before, 0.637 ms after. The
writer alone: 0.304 ms before, 0.281 ms after. That is noise (inferred).

## Tests

- `fitted-pair-trigram.test.ts`: a toy-table witness that `c` before `e` has weight 0 and `c` before `a` keeps
  the plain chain's draws. An adapter check of the misread pairs. A zero count over 3,000 public-API words,
  with a `findExample` witness that a root-final `c` before an e, i or y suffix occurs.
- `consonant-doubling.test.ts`: ten join cases for the new rules.
- Run with `bun test` here. All 1,403 pass except `samples root stop junctions near the audited English rates`,
  which fails the same way at `7c6b7bba` under bun.

## Scripts

All take `REPO`, or `BEFORE` and `AFTER`, pointing at checkouts. Nothing here reads an absolute path.

- `collect.ts`, `views.ts`: the inventory's collector, unchanged (tag `archive/issue-604-w5-rule-inventory`).
- `count.ts`: the three detectors and the out-of-scope counts. `diff.ts`, `rootdiff.ts`: before/after on
  collector output. `fork.ts`: the A/B table.
- `zero-check.ts`, `digest.ts`, `changed.ts`, `timing.ts`: public-API checks.
