# Derived letter levels against the stored ones

`probes/counts.ts` sums the three letter levels from the bundled v1 trigram table and the bigram table with
`deriveLetterLevels` (44d598fb), writes them in the stored form (keys sorted, followers flat as `[pair, count, …]` in
pair order) and compares them with `letterAndPair`, `lastTwoLetters` and `lastLetter` in
`src/core/writers/data/fitted-pair-trigram-v2.json` at 3603adf0. Result in `counts.json`.

| Level | Derived keys | Stored keys | Derived counts | Stored counts | Keys that differ | Identical JSON |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| letterAndPair | 3022 | 3022 | 134866 | 134866 | 0 | yes |
| lastTwoLetters | 554 | 554 | 155686 | 155686 | 0 | yes |
| lastLetter | 27 | 27 | 155686 | 155686 | 0 | yes |

The v2 table's two-pair level, pair count and source equal the v1 table's (`twoPairLevelSame: true`), so v2 was v1
plus the three letter levels. Summing took 5.6 ms in that cold process.

Why it is exact: in the fit at 3603adf0, every count added to a letter level comes from one step
`(before, last) → next`. With `before` defined, the same step is counted in the two-pair level under
`(before, last)`, and all three letter keys depend only on `before` and `last`. With `before` undefined, `last`
is the root edge and both keys are `^`; the bigram counts the same steps under `follows[ROOT_EDGE]`. The fit
counts both tables from the same fitted roots in the same loop shape.
