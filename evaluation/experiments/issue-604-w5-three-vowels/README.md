# #604 W5: three vowel letters at a suffix join

## Goal

The W5 rule inventory listed "three vowel letters across the join" as a fault to fix for both writers, and
said it needed a spelling decision. This study asks which of those joins English writes the same way, and
which are faults.

## Answer

- Most are English. At `8a1c0e0c` (PRs #612, #613 and #614 together), 416 of 509 such joins from today's
  speller and 332 of 536 from the trigram end the same way as some dictionary word: `ay` + `-ed` (*played*),
  `ay` + `-ing` (*paying*), `ee` + `-ing` (*seeing*), `oo` + `-ed` (*booed*), `oy` + `-er` (*foyer*).
  (measured)
- The largest group with no English match is a root that ends in `ia` for /ə/ after /ʃ/ or /ʒ/ (`nocia` +
  `-ed`, `quidacia` + `-ing`): 126 of the trigram's 204 and 21 of today's 93. English keeps a final `a`
  before `-ed` (*subpoenaed*, *hennaed*), so the join itself follows English. What English lacks is a verb
  or adjective made from a root like *militia*. (measured counts; the reading is inferred)
- The rest are small groups that come from the root's own spelling: `ea` for final /i:/ (`tea` + `-ed`), `ae`
  for /eɪ/ (`drae` + `-ing`), `ou` for /aʊ/ (`rathou` + `-ing`), `ie` for /i:/ (`mie` + `-ing`). Each is
  under 20 words in 24,886. (measured)

## Recommendation

No join rule. A rule at the join would have to rewrite one of these, and the joins already follow English
rules. The `ia` group is a morphology question (should a root ending in unstressed /ə/ take `-ed` or
`-ing`?), which #604 places outside W5. (guess)

## Files

- `shapes.ts`: counts three-vowel joins by shape and finds dictionary words that end in the same join.
  `bun shapes.ts <collected.jsonl> <cmudict.dict> [label]`.
- `shapes-8a1c0e0c.md`: the table for both writers.
- The input is the W5 inventory collector (`collect.ts` in `archive/issue-604-w5-rule-inventory`), run at
  `8a1c0e0c` on 50,000 seeds from 3604000 with sounds held fixed. Regenerate it in about 30 seconds; it is
  not kept here (52 MB).

"Same join in the dictionary" means a CMU spelling that ends in a consonant letter, then the root's final
vowel letters, then one of the same suffixes as written. y counts as a vowel letter.
