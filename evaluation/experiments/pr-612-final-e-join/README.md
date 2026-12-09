# PR #612 evidence: the join drops only a silent e

Branch `fix/604-drop-e-reads-letter-groups`, head `7c6b7bba`, base `86e7030d`.

## Files at the head, `7c6b7bba`

- `changed-default.tsv`: every word that changes among the first 5,000
  suffixed words from seed 3604000, default generator, public API. Columns:
  seed, sounds, parts before, parts after, word before, word after. 22 change.
- `changed-fitted-pair-trigram.tsv`: the same for the `fitted-pair-trigram`
  config from `docs/fitted-writer.md`. 26 change.
- `fault-counts.txt`: each fault, before → after, on 24,886 suffixed words
  with sounds held fixed (50,000 seeds from 3604000). The collector is
  `collect.ts` from the tag `archive/issue-604-w5-rule-inventory`, run once at
  the base and once at the head. Row meanings are in `at-0df84511/README.md`.
- `hand-built-joins.txt`: English joins on hand-built roots (`scripts/cases.ts`).
- `scripts/`: the probes. Run with `bun <script> <args>`.

## Files at the first commit, `0df84511`

`at-0df84511/` holds the same measurements one commit earlier, plus two files
that were not rerun:

- `three-vowel-joins-gained.tsv.md`: every word that gains three vowel letters
  at the join. At the head the `ue` rows no longer apply.
- `final-e-reading-vs-groups.txt`: the letters-and-sounds reading against each
  writer's letter groups.

The head differs from `0df84511` in one rule: the e after `u` is silent again
(`argue` + `-ing` → `arguing`), as on `main`. At `0df84511` it stayed
(`argueing`), so the lists there show 28 changed words for each config.
