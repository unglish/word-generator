# X2 stable-vowel follow-up on pinned X5

## Decision

The stable-vowel top-up **passed its one terminal confirmation**. Search
closed at the qualifying terminal result. Bare two-, three-, and
four-syllable retention was **27.31%, 40.56%, and
58.11%**, within ±5 percentage points in all groups. Four-syllable
retention cleared its lower edge by 1.53 pp. Ordinary
polysyllabic final-phone bigram UCI gained **+0.874** bare
and **+0.733** affix-enabled versus A, with
15/15 and 15/15 positive blocks.
Seed-level 95% intervals were [+0.758, +0.990]
and [+0.604, +0.863].
All original quality, control, rime survival, retry, diversity, legality
and throughput gates passed.

The four-syllable terminal slots still show placement and weight differences.
First-position secondaries were 14.6% of marks versus 57.9% in the
dictionary. Adjacent marks were 33.3% versus 14.2%, and heavy
marks were 53.4% versus 52.6%. Naturalness remains unmeasured.
The qualifying finalist advances to blinded human listening with a separate
key. The experiment stays in the scratch packet.

- [Terminal decision](terminal-stable/decision.json), [one-time access receipt](terminal-access.json), and [verification proof](verification/final-gate-proof.json)
- [Score tables and per-seed signs](SCORE-TABLES.md) and [phase progress](verification/progress-summary.log)
- [Blinded listening prompts](terminal-stable/blind.md) and [separate answer key](terminal-stable/blind.key.json)

This report covers the follow-up packet only. The prior Trial 02 confirmation
stands. The archived validation and prior confirmation word records were kept
out of fitting, diagnosis, selection and score comparisons.

## Where the extra capacity came from

The archived top-up fit's supplied denominator matched audited-min3 on the
replayed bare development keys. Each generated key contributes one root. The
slot columns count each eligible slot. "Inert" requires the same full vowel in the lexical root,
assembled lexical syllable and returned syllable, unmarked in all three, with
positive dictionary placement weight and zero effective vowel-reduction
probability. C's existing marks are retained.

| Syllables | Roots | Already marked | Archived addable roots | Archived slots | Inert addable roots | Inert slots | Archived ceiling | Inert ceiling |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 26,586 | 5,641 | 4,698 | 4,698 | 5,626 | 5,626 | 38.89% | 42.38% |
| 3 | 8,699 | 1,993 | 2,537 | 2,693 | 3,014 | 3,324 | 52.07% | 57.56% |
| 4 | 2,969 | 596 | 1,078 | 1,223 | 1,339 | 1,643 | 56.38% | 65.17% |

The four-syllable discrepancy is 0.20 percentage points. Actual coda and
position blocking adds 261 eligible roots to the union and moves its ceiling
from 56.38% to 65.17%. The returned full-vowel union would be larger still
(2,063 eligible roots and 3,013 slots), and includes vowels with a positive
rule that happened to survive on the archived key. Those are distinct from the
inert sites. The fit reports per-fold, per-primary training support and uses
the full archived development fit on the three disjoint new roles. The
archived per-fold fit and full fit support are available separately.

## What changes at the placement boundary

On archived key `55b77ec1898a9f41` (bare, archived fold 2), forcing a
pre-surface mark on /ɪk/ preserved that nucleus. The shift from three to two
pronunciation draws changed a later /ə/ to /ɪ/. Spelling and winner were fixed.
On `521fdbac45f40d79` (affix-enabled, archived fold 1), marking the inert
/ɪʃ/ held the stem vowel and changed the suffix from /ɪz/ to /əz/. On
`8f9cabc161040385` (affix-enabled, archived fold 3) the forced promotion
changed spelling and returned a different proposal. The archived C replay
and altered traces retain both ordinary draw streams and complete stage,
repair, grapheme and morphology records. These selected counterfactuals
establish possible effects. Across the 133 targeted examples, 130 marks
survived, three winners switched, 14 spellings changed and six returned
vowel sequences changed.

The second candidate selects a slot after spelling, affixes, selection and
pronunciation allophones. It adds one genuine secondary mark in the lexical
root, assembled lexical syllable and delivered pronunciation. It uses the
same independent placement-stream family with the selected attempt index.
Each paired key checks segment identity, complete written form, selection
trace, affix trace, repair trace, grapheme decisions and raw #566 score parity
against original C. A secondary mark can affect perceived rhythm even when
the stress-stripped phone score stays the same. Existing aspiration is fixed
at the original C decision, which remains a limitation for naturalness.

## Remaining mechanisms

Primary relocation received a targeted 5,938-key replay on archived
four-syllable production roots. It improved first-position secondary placement
in bare roots from 16.13% to 28.39% of marks, while adjacency rose from 33.26%
to 48.03% (dictionary about 14.2%). It lost 0.962 bare and 0.768 default UCI
points against returned inert placement in this stratum, with a negative
change in every archived fold of both profiles. It switched 158 winners and
changed 1,938 surface vowel sequences. Further shifts of that template have
no demonstrated bracket that preserves pronunciation quality and improves
placement. The positive-rule survivor diagnostic found 460 possible initial
slots versus 219 inert slots. That still leaves an initial-position deficit
and cannot change the stress-stripped score at the returned seam.

## Scope, support and verification

Each completed role uses 15 registered blocks per profile and 10,000 paired
draws per block in each of the two production and two no-target profiles.
The same phase keys compare the incumbent A, late template B, original
early-primary C (arm P), and the candidate (arm C). The 95% intervals use
independent seed means and Student t with 14 degrees of freedom. The phase
gates use pooled key-weighted means and the registered seed-sign criterion.
Four-syllable placement, runtime counts and seed-level uncertainty appear in
the appendix. Each phase preserves both supplied and audited-min3 rime
analyses with exact/backed-off fits and the original held-out dictionary
comparison. Phase JSON contains pruning, retry, fallback, length and
spelling/pronunciation census, uncertainty, and per-key winner strata.

- [Registered protocol](PROTOCOL.md) and [seed manifest digests](seed-digests.json)
- [Draw-level disjointness](seed-disjointness.json) confirms 1,400,000 different two-draw keys across 140 profiled blocks from the seed manifests.
- [Historical capacity](archived-capacity.json), [fit support](returned-inert-fit-support.json), [paired counterfactuals](slot-counterfactual.json) and [primary diagnostic](primary-diagnostic.json) include actual support and trace keys.
- [Typed parity](parity-returned.json) covers 20,000 pristine comparisons, 10,000 traced/untraced calls and 58,465 aligned segment draws. Full cohort examples replay with identical public words and traces.
- [Replay commands](REPLAY.md) and [evidence ledger](LEDGER.md) document the experiments.

## How many top-up marks reached the spoken word

A separate public replay covered every realized addition in the two stable
tuning production profiles. All 12,484 bare additions reached the delivered
pronunciation. In the affix-enabled profile 15,816 reached the lexical
writer and 15,564 reached the surface as new secondary marks. Affix assembly
intercepted 252. On four-syllable key `97cec410343e5a94`, the fourth root
slot reached morphology as secondary, and the `-ity` policy placed primary
there. Both versions returned the same phones and stress. This is a concrete
distinction between satisfying a lexical root count and delivering a new
mark in the whole word. Across the added-slot replays no surface vowels
changed. Forty-six spellings and morphology traces changed, and one repair
trace changed. These development diagnostics were completed during replication
and have no role in the fit, ranking or selection rule.

[Surface replay counts and exact traces](verification/surface-mark/counts-and-witnesses.json)

## Selection and reproducibility

The archived-list top-up cleared tuning at 57.07% four-syllable retention,
0.49 points above the band floor. The fresh denominator, 8,880, contains
1,982 retained C marks and 3,086 addable roots. Those account for every one of
the 5,068 returned marks. The all-length returned-vowel variant widened the
four-syllable margin and moved the three-syllable rate 0.368 pp farther from
the dictionary than the top-up. This failed the registered non-regression rule.

The four-syllable-only hybrid kept the shorter stable decisions and used the
returned-vowel seam only for four syllables. An independent branch comparison
matched all 600,000 keys in both profiles and both target conditions. It
qualified with the same minimum production quality gain as the top-up.
The simpler top-up ranked first under the frozen rule. Both reproduced all
gates on the same independent replication keys, with identical gains in the
two quality profiles. The top-up's four-syllable rate was 57.57% and the
hybrid's was 63.00%. The first replication survivor therefore became the
terminal finalist.

- [Replication lock](replication-lock.json), [pre-replication ledger](replication-ledger-snapshot.md), [terminal lock](terminal-lock.json), and [pre-terminal ledger](terminal-ledger-snapshot.md)
- [Top-up tuning](tuning-stable/decision.json), [returned-vowel tuning](tuning-returned/decision.json), [four-syllable-only tuning](tuning-hybrid/decision.json), and [branch parity](tuning-hybrid/branch-parity/check-all.log)
- [Top-up replication](replication-stable/decision.json) and [four-syllable-only replication](replication-hybrid/decision.json)

## Verification run notes

The stable engine's combined `npm run check` passed with local IPC and
loopback access. It covered both bounded models, 1,413 core and quality tests,
and 347 review tests. The returned engine passed the same lint, type, model
and core checks; its sandboxed review phase hit local socket restrictions.
The unchanged review suite passed all 347 tests in a local IPC/loopback
rerun. The hybrid's checked core and lockfile matched the returned engine,
with a separate typed runner and trace parity pass. All experiment inputs
were local files. The repeated returned-vowel timing was isolated and
kept all bench identities and checksums.

The first dependency install resolved to the outer worktree because the
initial archive export was empty. It refreshed ignored dependencies
from the local cache. A fresh export from the pinned repository root and
an offline install were used for experiment execution. The outer source
diff's before and after digests match.

- [Combined stable check](verification/check-stable.log), [returned check](verification/check-returned.log), and [local review rerun](verification/review-loopback.log)
- [Stable parity](parity-stable.json), [returned parity](parity-returned.json), and [hybrid parity](parity-hybrid.json)
- [Isolated timing recovery](tuning-returned/timing-recovery/reason.txt)
