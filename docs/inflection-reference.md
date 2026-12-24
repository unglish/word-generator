# Inflection reference

Run `npm run report:inflections` from the repository root. If the archive
tag is missing locally, fetch it with `git fetch origin tag archive/pr-568`.
The report checks the SHA-256 of the archived mapped roots and uses the
[audited-min3 split](cmu-syllabified-reference.md). Each linked inflected
surface has one vote. Bare and prefix-only forms drop out. The remaining
-ed and -ing spellings identify their suffix. For -s, check the stem and
possible prefix against the -s, -es or -ies form to exclude derivations
such as *kindness*. The three counts must agree with the
[lexicon reference](../src/config/data/american/lexicon-reference.ts). The original
analysis misses some joins such as *panicking*, so zeros still allow exceptions.

The first table groups roots by their final sound and stress before
attachment. M means a monosyllable. For longer roots, P, S and U mean
primary, secondary and unstressed final syllables. Clusters count by
their last sound. Prefixes do not remove a suffixed form from the sample.

Use `(ed + ing) / suffixed` for the share among all suffixes,
`(ed + ing) / (ed + ing + s)` for the choice among the three competing
suffixes and `ed / (ed + ing)` for the split within the pair. Leave a
rate undefined if its denominator is zero. These are dictionary entries,
so the counts do not measure how often a word occurs in running text.

## How much does the last syllable tell us?

The second table scores the binary choice between -ed or -ing and -s in
bits of log loss per competing form. Lower is better. Each fold holds
out entire stressed pronunciations. The other four folds supply the
prior and the counts. The columns add information from root length
(five or more pooled), final stress, rime including the last sound,
then the entire last syllable. A rime consists of the vowel and its coda.

Each supported context blends its counts with 32 observations at the
preceding probability. Contexts with fewer than three competing forms
fall back to the preceding level. These scores measure the dictionary
fit before any adjustment for the mix of roots in generated words.

The final three columns isolate supported rimes where the training folds
have only -s among the three competing suffixes. `sOnlyN` counts all
held-out forms for these rimes, including any -ed and -ing exceptions.
`sOnlyBase` scores the full syllable model on this subset. `sOnlyLimited`
adds only the [odds limit](english-inflections.md#when-only-one-suffix-occurs).
The fitter uses eight prior observations, selected by comparing powers
of two from 1 to 128 in these folds. The scores describe the fit used to
choose that value. They do not estimate reader preference.
