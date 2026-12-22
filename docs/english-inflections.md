# English inflections

[Issue #658](https://github.com/unglish/word-generator/issues/658) tests whether
a root's last syllable helps predict which suffix it will take. The prototype
chooses between **-ed or -ing** and **-s**. After /t/ and /d/ it also
estimates the split between -ed and -ing from dictionary forms with the
same final sound and stress. A root's sounds alone cannot tell us its part
of speech.

## Default English

Some unstressed endings rarely or never take -ed or -ing in the dictionary.
When a multisyllabic root has one of them, default English moves a planned
-ed or -ing to -s often enough to match the dictionary's share.

| Root ends like | -ed and -ing | -s | Chance of -ed or -ing among the three |
| --- | ---: | ---: | ---: |
| *ceiling* | 0 | 34 | 0 |
| *native* | 0 | 34 | 0 |
| *artist* | 0 | 69 | 0 |
| *pyramid*, *orchid* | 0 | 21 | 0 |
| *music* | 1 | 131 | 0.8% |
| *student* | 12 | 174 | 6.5% |
| *album* | 9 | 82 | 9.9% |
| *station* | 50 | 467 | 9.7% |
| *family*, three or more syllables | 17 | 297 | 5.4% |
| *carry*, two syllables | 77 | 173 | 30.8% |
| *camera* | 2 | 116 | 1.7% |

The rule reads only the sounds and stress of the root's last syllable. It has
no part of speech: *blossom* and *album* share a row, which is why that row
keeps some -ed and -ing. Roots in -y have two rows, because short ones are
often verbs (*carry*, *study*) and long ones rarely are. The generator checks the root before attachment, so
*sing* and *bring* can still form *singing* and *bringing*. Stressed final
syllables like *resist* are also unaffected. Other suffixes keep their usual
weights and host checks. For example, seed 17861 gives *cabulations* in
place of *cabulationing*.

The [English config](../src/config/english.ts) copies these counts from the
experimental table below, where -y is a single row. It sets the odds multiplier to zero where the
dictionary has no -ed or -ing, and otherwise cancels the smoothing so the
dictionary's share is used as it stands. The experimental table still
[allows exceptions](#when-only-one-suffix-occurs) when fitting sparse counts.

## Try a pair

Run this from the repository root. The experiment's table lives under
`evaluation/corpus`, outside the installed package. Passing the full table
replaces the default fit and enables the experiment for other endings.

```sh
node --import tsx --input-type=module <<'JS'
import { createGenerator, englishConfig, generateWord } from "./src/index.ts"
import fittedInflections from "./evaluation/corpus/english-inflections-v1.json" with { type: "json" }

const candidate = createGenerator({
  ...englishConfig,
  morphology: { ...englishConfig.morphology, fittedInflections }
})
const options = { seed: 55, trace: true }
const before = generateWord(options)
const after = candidate.generateWord(options)
console.log(before.written.clean, after.written.clean)
console.log(after.trace.morphology.inflection)
JS
```

For a paired sample, give each arm its own `createSeededRng(seed)` and read one
word from each stream per draw. Compare the two `trace.random.key` values.
The [development protocol](../evaluation/quality/protocol.json) supplies
five 10,000-draw streams for `lexicon-default`. Count each ending among all
suffixed words with that root ending, including words with a prefix. Use
the syllables just before `repairAffixBoundaryNucleus` in the winning trace,
or just before `assembleMorphology` if the repair stage did not run.
The suffix choice sees these sounds. The saved lexical root can already
include a vowel replacement triggered by the chosen suffix.
Check overall suffix frequencies, repairs, root and winner changes, finished
syllable counts, distinct spellings and ordinary dictionary matches. A blind
read of changed pairs can inform a decision about the default.

See [Fitted inflections](fitted-inflections.md) for how the generator chooses
a suffix and how to read the trace.

## Fit and calibration

With the tag `archive/pr-568` available locally, run `npm run fit:inflections`.
Pass `-- --out tmp/inflections.json` to write a separate copy. The
[inflection reference](inflection-reference.md) describes the source,
counting rules, minimum support and the five-fold scores. The fit also
samples the current generator, so changes to root selection can change the
calibration even if the dictionary counts stay the same.

### When only one suffix occurs

Some endings, such as the unstressed /ɪŋ/ of *ceiling*, occur with -s
but never with -ed or -ing in the audited forms. A shared adjustment for
word length can raise the odds of attaching another -ing to those roots.

For a supported rime with zero -ed and -ing observations and `n` examples
of -s, the fitter caps the odds multiplier at `8 / (8 + n)`. With 34
examples of -s, the cap is about 19% of the original smoothed odds. This
still allows exceptions. The fitter keeps any smaller multiplier and
omits whole-syllable multipliers that would override the cap. It applies
the cap after fitting the shared shifts. This can increase the overall
share of -s.

### Why count the other suffixes?

The model chooses between three suffixes. We judge the result among **all**
suffixed words. For example, a root ending in unstressed /əl/ can also take
-ly. Omitting forms like these from calibration can make -ed and -ing look
too common. They contribute to the denominator without becoming choices
in the experiment.

For each rime the fitter estimates how many of its suffixed forms would
participate if the three endings had their overall share. It subtracts the
observed -ed and -ing count to estimate the available -s count, with a
floor of zero. The local odds multiplier is the observed -s count divided
by that estimate, with the same prior contribution added to each. The
whole-syllable model still distinguishes roots that share a rime.

### Balancing suffix choice and word length

A separate generated stream (seed 658, 20,000 words) supplies contexts for
calibration. The fitter resolves the English allomorphs for each final
sound. The cost of switching from -s is the expected number of syllables
added by -ed or -ing, weighted by their frequencies, minus the number
added by -s. After /t/ both targets add a syllable. After /n/ only -ing
does. After /s/ the cost is negative because -s itself adds a syllable.

For longer roots where only -ing adds a syllable, the fitter estimates
the shift in log odds that would restore the prior across all stress
levels. It retains this shift for unstressed endings. Applying it to
stressed endings too would overwhelm the evidence for -s on roots with
secondary stress.

The fitter then estimates how to balance the syllables added by the original
suffix plan, separately for one-syllable and longer roots. The fixed
unstressed choices count toward that total. Each remaining group gets a
shared shift times `cost × |cost|`. This heuristic gives a smaller adjustment
to a partial change in length and reverses its direction when -s is longer.
The resulting suffix proportions can drift from the original plan.

The prototype limits how much of that change each rime receives.
A well-sampled rime whose estimated
rate lies within one estimated standard error of the prior receives very
little. Sparse rimes borrow more from the group. The weight also tapers
near zero and one. See [the formula](../evaluation/corpus/inflection-fit.ts)
in `rimeAdjustment`. When both targets add a syllable after a longer root,
the length adjustment is strongest. For these rimes the fitter scales
the shift by `32 / count` once the count exceeds 32 competing forms.
This protects well-supported endings such as secondary-stressed /eɪt/.

### Why /t/ and /d/ need a limit

After /t/ and /d/, changing -s to either target always adds a syllable.
The shared adjustment for length used to favor these switches even when
the dictionary supplied little evidence for them. The fitter now compares
the predicted target count with and without a limit on the length adjustment.
It uses the same estimated coverage for both predictions. If the limit
improves the prediction for that stress and final sound, the length
adjustment can multiply the odds by at most 1.5 after tapering. This
leaves the local correction intact. The current fit limits primary and
secondary /t/ and /d/ and unstressed /d/. Unstressed /t/ keeps its estimate.

The fitter also limits the shared shift for monosyllables to a factor of
1.5 in either direction. On longer roots where -s adds a syllable and
-ed does not, it uses the local estimate without a length adjustment.

To recover syllables lost to the limit, the fitter moves some -ed weight
to -ing on longer roots where that change adds a syllable. It uses at
most half the available -ed weight. This can increase the overall share
of -ing. The total share of -s can also drift from the original plan.

### Choosing between -ed and -ing after /t/ and /d/

The fitter resolves the allomorphs to find where both targets add one
syllable and -s adds none. In English these are /t/ and /d/, including
the ends of clusters. Switching between -ed and -ing here leaves word
length in syllables unchanged. The fitter estimates the split separately
for each final sound and each of the four root classes M, P, S and U.

Only dictionary forms taking -ed or -ing count toward this split. For
example, among monosyllables ending in /d/, 118 take -ed and 145 take
-ing. The fitter adds 64 observations at the configured relative
frequencies to each group's counts. This prior gave the lowest log loss
among the strengths tested for final sound and stress in five folds
grouped by stressed pronunciation. A group with no target observations
keeps the configured split.

If the fitted -ing share rises from `p` to `q`, the table redirects
`(q - p) / (1 - p)` of the -ed weight to -ing. If it falls, the table
redirects `(p - q) / p` of the -ing weight to -ed. This preserves the
combined target probability and the decision about -s.

### When a syllable has enough evidence

Unstressed /ʃən/ shares the rime /ən/ with many other endings. The full
syllable has 50 examples of -ed or -ing and 467 of -s. Applying the full
group shift gives too little weight to that evidence.

The prototype starts reducing the shift when the syllable provides more
than two thirds of its smoothed estimate. That takes over 64 observations
among the three competing suffixes, twice the prior count. The fitter then
scales the rime's share of the group log-odds shift by `64 / count`. For
example, 128 observations halve the shift. It keeps the rime's correction
for other suffixes. It does this after fitting the broader shifts so other
endings keep their original multipliers. This allows some drift in the
overall suffix mix.

Each entry in `oddsBySyllable` or `oddsByRime` contains the complete
multiplier. Missing entries fall back to the next broader level, ending
with `oddsByFinal`. This also lets earlier tables replay. Finite samples
and changes in the winning attempt can still shift the totals.

### When one syllable supplies most of a rime

Of the 1,004 dictionary forms competing for -ed, -ing or -s after
unstressed /ən/, 517 end in /ʃən/ before the suffix. Using that whole
pool for the other onsets gave too much weight to -ed and -ing after
endings such as /mən/. The other onsets differ, too. Among **all** their
suffixed forms, /mən/ has 5 of 35 with -ed or -ing and /kən/ has 26 of 48.

When one syllable supplies more than half the competing forms and over
64 remain, the fitter keeps the majority syllable's multiplier. It uses
the remaining forms to estimate a separate rate for the other onsets.
In this table only unstressed /ən/ qualifies. Of the remaining 487
competing forms, 185 take -ed or -ing. Counting the other suffixes gives
the comparison rate of 185 out of 600.

For each other syllable with a counts row, the fitter estimates how many
-s forms can compete using the same coverage calculation as for rimes.
It smooths these odds with four observations at the remaining group's
rate. Four gave the lowest log loss among the prior counts tried in a
five-fold comparison by stressed pronunciation with this group held fixed.
Both the pooled rate and the remaining group's rate include one vote on
each side to keep exceptions possible.

The fitter checks whether this adjustment would move the predicted
number of -ed and -ing forms farther from the observed count. It compares
two predictions at the same estimated coverage, one using the original
rime multiplier and one using the local odds. If the original prediction
is closer, it blends the two probabilities. The original gets the weight
of the sampler's 32 prior observations. The local estimate gets the weight
of the syllable's competing forms. Otherwise the local estimate stands.

For example, unstressed /fən/ has 11 -ed or -ing forms, 7 -s forms and
3 other suffixed forms. The unsplit rime predicts about 10.85 of 21
and the local adjustment predicts 10.13. The blend gives the original
prediction 32 votes and the local prediction 18.

The fitter divides the resulting odds by the sampler's estimated odds at
the pooled rime rate. A syllable without a counts row uses the ratio of
the remaining group's odds to the pooled odds. This changes only table
entries and requires no extra random draws.
