# Parked: doubling after a vowel group, and ck after a long vowel (#604 W5)

Parked on 2026-12-10 by the maintainer's decision. The code is the two commits under this tag: `fbe111a9` (marks) and `e38b7f3e` (ck rule), on top of `f2149f57`. They were never opened as a PR.

**Why parked.** Both fixes work on their own measures. But the `ck` rule sends /k/ after a long vowel to `ch` or a bare `c` (`fladochs`, `unforichet`, `standoc`, `oileeroc`), which feeds #536. And 660 of 4,000 words change to fix about 60 in 16,000. Several of the sound sequences behind these spellings are rare or absent in English, such as an unstressed final long vowel + /k/. That makes the sounds the better lever: see the phonotactics issue filed the same day.

See `README.md` for the findings, the measures and the word lists.
