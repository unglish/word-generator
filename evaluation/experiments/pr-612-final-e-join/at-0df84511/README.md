# #604 W5 evidence at 0df84511: the join drops only a silent e

Branch `fix/604-drop-e-reads-letter-groups`, commit `0df84511`, base `86e7030d`.

## Files

- `changed-default-legacy.tsv`: every word that changes among the first 5,000
  suffixed words from seed 3604000, default generator, public API
  (`createGenerator(englishConfig).generateWord({ seed, trace: true })`).
  Columns: seed, sounds, parts before, parts after, word before, word after.
  28 of 5,000 change. No pronunciation changes.
- `changed-fitted-pair-trigram.tsv`: the same for the `fitted-pair-trigram`
  config from `docs/fitted-writer.md` (Config). 28 of 5,000 change.
- `fault-counts.txt`: the four faults, before → after, on the study's
  fixed-sound sample (50,000 seeds from 3604000, 24,886 suffixed words with a
  suffix, `collect.ts` from tag `archive/issue-604-w5-rule-inventory`, run once
  at the base and once at the branch). Counts are by outcome (the e is gone
  from the joined root), not by rule name, so a renamed rule cannot hide one.
- `three-vowel-joins-gained.tsv.md`: every word in that sample that gains
  three vowel letters at the join. This is the main cost.
- `final-e-reading-vs-groups.txt`: the letters-and-sounds reading against each
  writer's letter groups on the branch's sample, to show the reading matches.
- `hand-built-joins.txt`: the English joins on hand-built roots.
- `scripts/`: the probes. Run with `bun <script> <args>`; the collector is the
  study's `collect.ts` with `REPO` set to a checkout.

## Fault rows in `fault-counts.txt`

| Row | Meaning |
| --- | --- |
| `vowelLost` | The study's "e dropped from vowel": the e of a one-vowel group is gone. Includes intended merges. |
| `vowelMerged` | Of those, a digraph e merged with an e-suffix (`agreed`). Intended. |
| `vowelLoneMergedBeforeE` | A lone e for the vowel merged with an e-suffix (`oshed`). Intended choice. |
| `vowelLostBeforeNonE` | The e lost before a suffix not starting with e. The real fault. |
| `reLost` | `re` for /ɚ/ after a consonant left as consonant + r (#549). |
| `softLost` | Softening `ge`/`ce` lost its e before a, o, u (#545). |
| `yLeft` | Consonant + y before a suffix not starting with i (`gryed`). |
| `ordinaryDrop` | A silent e after a consonant sound dropped (`making`). |

The one legacy `reLost` after the change is `un·bosherr·ing`: `boshre` became
`bosher` and stressed /ɚ/ doubled the r. The detector reads `rr` as consonant
+ r. The one trigram `vowelLostBeforeNonE` is `ewe` + `ing` → `ewing`, where
the reading calls the e silent (the vowel's letters run through `w`).

The two legacy ordinary drops that changed are softening cases the group
detector misses: `chetag·able` → `chetage·able` (legacy's group `age` covers
/eɪ dʒ/) and `marcas·able` → `marcace·able` (legacy no longer respells `ce` to
`se` before `-able`, because the e now stays).
