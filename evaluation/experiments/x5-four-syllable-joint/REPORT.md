# X2 four-syllable joint stress experiment

## Independent decision

The one-pass replication reproduced all registered rhythm bands and the
original production quality floors. Four-syllable bare UCI was
−0.341 [−0.509, −0.171] against C on 10,833 pairs. The registered
lower confidence bound had to exceed −0.500, so the bare profile missed
by 0.009 points. The default production stratum passed at
−0.199 [−0.312, −0.084] on 10,890 scored pairs. Polysyllabic
gains over A were +0.894 bare and +0.594 default, and the
no-letter-target control gains were +0.994 and +0.677. Isolated
control differences relative to C were −0.342 and −0.240.

Bare two-, three- and four-syllable root secondary counts were
26,101/95,201 (27.42%), 12,699/31,320 (40.55%), and
6,380/10,833 (58.89%). Exact 2010 was 2,818/10,833 (26.01%),
first secondary was 3,847/6,380 (60.30%) and adjacency was
846/6,380 (13.26%). The largest registered bare rhythm gap was
3.86 points. The control and actual returned-word tables retain
their separate denominators.

Replication rejects the sole finalist. The stable rule remains the
confirmed checkpoint. The terminal reservation stays unopened, and
the frozen replication keys were not reused to tune another candidate.
The best measured milestone is the reproduced placement alignment
with a small but insufficiently bounded four-syllable score loss.
[Replication decision](replication/RESULT.md) · [Frozen scores](replication/summary.json)

Replication timing also passed. Median throughput relative to A was
−4.25% bare and −2.86% default, with checksum parity in all five
blocks. Relative to A, mean attempts changed +0.247% and +0.226%,
and fallback changed −0.010 and −0.017 points. Retained whole-rime
survival exceeded B by 12.18 and 12.12 points. No unaccounted writer
violations or candidate-relative losses of scored-pair coverage appeared.
The bare confidence bound was the sole failed replication gate.

In replicated bare roots 2,474/6,380 secondary slots were heavy
(38.78%), versus 1,012/1,925 (52.57%) in the reference. Of 10,833
replicated bare four-syllable roots, three had the aligned fricative
ending and 14 had the separate affricate ending. The generated
ending frequencies follow the generator's existing phonotactic weights.

## Scope

The pinned checkpoint was `a51eecf46` on `t3/x2-stress-nucleus-plan`.
Its X5 parent `bdf494fa` is production A. B applies the archived template
late. C is the confirmed stable-vowel rule. J samples a pooled four-slot
joint contour before nucleus selection. E samples a joint contour at the
same boundary using planned penultimate/final coda openness. L preserves C's
early segments and samples a legal joint contour using realized ending shape
at lexical stress, before stress-dependent vowel repair, morphology, spelling,
and surface realization. The experimental engines live in ignored local exports.

Each development comparison uses 180,000 caller keys per profile. Both target
settings reuse those keys. Runner logs record all 60 natural-profile
shards per comparison. The three roles reserve 360,000 distinct caller keys
each, checked against all original experimental roles and archived phases
without generating archived or reserved words. Combined disjointness covers
2,480,000 unique 64-bit keys. The older validation and confirmation words
stayed closed. [Protocol](PROTOCOL.md) · [Seed verification](seed-disjointness.json)

## Dictionary reference and endings

The digest-pinned audited-min3 census spans 20,851 X5 folded roots and
42,670 source surfaces. The denominator is one vote per root. Training
excludes dictionary fold 0. The full reference supplies the fixed targets.
The four-syllable reference has 2,957 roots. 2,821 have one primary and at
most one secondary. It has 34 multiple-primary roots, two no-primary
roots and 102 multiple-secondary roots. These categories overlap.

There are 870 exact first-secondary/third-primary contours (29.42%) and
909 matches when the sole primary is third and additional secondaries may
be present. The latter gives 352/382 matches ending in the spelling
`tion` and 557/2,575 elsewhere. Counting all roots with those two marks,
including four extra roots with multiple primaries, gives 913/2,957.

Aligned phone classification requires one final onset, one vowel and one
coda. The fricative group is [SH or ZH, AH or IH, N], 397 four-syllable
reference roots. The affricate group is [CH or JH, AH or IH, N], five roots.
`Apprehension` has the fricative sequence without the literal `tion`
ending. `Circumvention` ends in `tion` with an aligned CH token.
`Disputation` has a fricative ending and two aligned primary marks in
the dictionary. None of these spelling strings is read by the contour
generator. [Fit and counterexamples](contour-fit.json)

The association between coda pair and contour holds in the reference
holdout. On 540 ordinary held-out roots, the pooled and ending-shape
negative log likelihoods were 2.474 and 2.347 bits per root. The ending
mix shifts in generation. Dictionary OO/OC/CO/CC counts are
794/1,833/130/200. C's bare production planned counts are
1,777/4,521/1,408/3,213. Just two of 10,919 plans changed cells between
planning and the writer. In this case the distribution of structural
shapes, especially the 29.4% CC generator share versus 6.8% in the
reference, matters much more than plan-to-writer disagreement. C produced
nine fricative and 19 affricate ending roots in that same bare cohort.
The default profile yielded 10,657 genuinely affixed returned four-syllable
words under C, including nine with emitted `tion` and two with emitted
`sion`. These are separate from bare roots and from the original
root-counted profiles. The affix frequencies were fixed. [Dictionary holdout](dictionary-holdout.json) · [Trace and census tables](development/SCORE-TABLES.md)

## First comparison

J moved the exact 2010 contour from 416/10,919 under C to 3,427/10,919.
E moved it to 4,088/10,919. First-slot secondary accounted for 14.98%,
59.42%, and 63.16% of marks in C, J and E. Dictionary incidence was
57.87%. J reduced adjacency among roots with a secondary to 9.12% from
32.38%, about 0.43 points below the registered lower band. E reduced it to
6.69% and also missed the exact 2010 and third-primary bands in the
opposite direction. All three arms were within the 2/3/4 secondary
incidence bands.

J and E missed the four-only pronunciation score gate against C in both
production profiles. J was −1.558 in bare and −1.535 in default. E was
−1.652 and −1.673. The affix-enabled polysyllabic gains over A were
+0.440 and +0.429, below +0.5. Bare gains were +0.783 and +0.776.
Both letter-target controls passed the original quality floor. Same-winner
loss persisted on 10,194–10,235 bare pairs per arm and 10,166–10,177
default pairs. Winner switches were a minority and did not explain the
pronunciation loss.

The paired root-cause replay sampled 5,579 root keys with a key-bit rule.
The first phone difference at raw selection accounted for 69–79% of the
observed score loss. Lexical alternation and later pronunciation also
contributed. The target 2010 contour was already legal at C's lexical
stress boundary on 56.46% of bare roots and 57.17% of default roots. These
observations supported a separate attempt to leave segment selection fixed.
[Early score details](development/summary.json) · [Trace attribution](development/stress-boundary.json) · [Witness keys](development/diagnostics.json)

## Legal placement and vowel-sensitive selection

L tested the raw-selection mechanism directly. Calibration had 1,855
bare training opportunities, 915 held-out bare opportunities, and
2,809 default opportunities. The independent raw-proposal comparisons
held exactly. L recovered 0.732 bare and 0.691 default four-syllable
points relative to J. The remaining changes put L at −0.826
[−1.093, −0.553] against C in bare and −0.843 [−1.063, −0.626] in
default. Its bare first-secondary share was 63.29%, 5.42 points high.
Its affix-enabled production gain over A was +0.494. The controls
were +0.989 and +0.625 versus A. One control/default word lost its
matching reference peer group after the changed vowels moved it to
another reference fold. Key `78a518aa9c6e88fa` preserves the morphology
and keeps the same winner.

M discounts stress-status changes on vowels with an applicable lexical
alternation or reduction rule. It shares the same lexical ending cue.
The target's no-change 2010 capacity rose from the coarse diagnostic
to 593/2,770 bare and 602/2,809 default after accounting for coda,
boundary and tense restrictions. Both rates remained under the
unconditional lower-band rate. Finite weights retain that support.

M is the first measured branch to meet all bare rhythm bands. Across
95,305 two-syllable roots, 30,930 three-syllable roots and 10,919
four-syllable roots, secondary rates were 27.16%, 40.95%, and 60.98%.
Exact 2010 was 3,094/10,919 (28.34%), first secondary was 4,012/6,658
(60.26%), and adjacency was 790/6,658 (11.87%). The largest
registered gap was 3.35 points, for third-slot primary. Production
polysyllabic gains over A were +0.856 and +0.501, with all 15 seed
blocks positive in both. M still missed isolated non-inferiority.
It scored −0.611 [−0.856, −0.368] bare and −0.739
[−0.959, −0.527] default against C. The respective no-target
isolated differences were −0.681 and −0.779.

The residual in default appears at surface realization. In a replay
sample of 2,809 default keys, the 537 M pairs with first observed
phone changes at pronunciation account for −1,990 total UCI points.
Root alternation accounted for +40 points and winner switches
for +98. Shared raw phones alone cannot preserve quality. This result
motivated direct analysis of preview admissibility.
[Late trial](development-late/SCORE-TABLES.md) · [Vowel-sensitive trial](development-vowels/SCORE-TABLES.md) · [Vowel trace attribution](development-vowels/vowel-compatibility.json)

## Bounded phonological preview

In the fixed-key contour enumeration, 130 of 348 bare and 120 of 336
default four-syllable roots could realize exact 2010 while preserving
all native phone tokens. That single-contour capacity did not establish
that enough keys could realize 2010, second-slot primary, and third-slot
secondary simultaneously. An exact-only calibrated mixture had
insufficient headroom in the bare training and held-out masks.
The bounded mixture kept exact compatibility on seven eighths of
proposal addresses, allowing one vowel-token difference on the other
eighth. It uses the real repaired/affixed pronunciation preview at the
lexical stress boundary and never previews spelling or retries.
[Bounded preview protocol](N-PROTOCOL.md) · [Native-phone contour sweep](development-vowels/envelope-native.json) · [Bounded fit](preview-final-fit.json)

N passed the isolated pronunciation gates, scoring −0.114
[−0.240, +0.018] in bare and −0.114 [−0.225, −0.001] in default.
The original polysyllabic gains were +0.895 and +0.550 over A.
Among same-winner production keys, native equality held on 10,280 of
10,648 bare and 10,206 of 10,588 default. Every other same-winner pair
differed by one vowel and kept its consonant arrays and syllable structure.
Exact 2010 was 2,660/10,919 (24.36%), 0.061 points below the registered
lower bound. It was the only measured bare rhythm miss. The bare
no-target control showed a closely matching 24.38% exact 2010.
The isolated no-target losses vs C were −0.135 bare and −0.146 default.
[Bounded trial counts](development-preview/SCORE-TABLES.md)

The N trace exposes complete actual stages but did not record the number of
previews. The collector deliberately filters repair entries whose before and
after are equal. O records preview attempts and whether a contour was
placed in a separate typed field. The field does not count toward repairs.
The shift from one eighth to one quarter of one-vowel-tolerant proposals
was registered before O outcomes to address the measured contour
shortfall. Bare training and held-out forecast maximum errors were
4.10 and 4.23 points prior to the natural run.
[Wider preview protocol](O-PROTOCOL.md)

The reference weight census distinguishes heavy, light and unspecified
quantity. Reference heavy secondary share is 52.57% of 1,925 marks.
C was 52.14% of 6,287, J 33.72% of 6,646, E 32.97% of 7,160, L
35.89% of 6,617, M 36.90% of 6,658, and N 39.39% of 6,308.
The weight report supplies slot, condition and ending strata. The
registered placement/rate gates do not equate success with matching
the full reference weight distribution.
[Weight and ending mix](weight-and-ending-mix.json)

## Wider preview development

O brought all bare rhythm metrics into band. It scored −0.226
[−0.378, −0.070] bare and −0.269 [−0.386, −0.153] default
against C on 10,919 and 10,863 scored four-syllable root pairs. The
polysyllabic gains over A were +0.886 and +0.537. With letter
targets off, gains versus A were +1.036 and +0.676, and four-syllable root
differences versus C were −0.284 and −0.289. The lower confidence
bounds for both production profiles clear the −0.50 gate.

The bare two-, three- and four-syllable root secondary rates were
25,881/95,305 (27.16%), 12,667/30,930 (40.95%) and
6,352/10,919 (58.17%). Exact 2010 was 2,717/10,919 (24.88%),
first secondary was 3,785/6,352 (59.59%), and adjacent stress
was 860/6,352 (13.54%). The largest gap was 4.54 points for
exact 2010. The affix-enabled root-counted comparisons are
descriptive against the bare dictionary. Fourth-slot secondary
there remained 6.31 points high.

O kept identical native phones on 9,857/10,628 shared winners in
bare production and 9,837/10,576 in affix-enabled production.
Every other shared winner changed precisely one vowel; none changed
a consonant or syllable boundary. Bare and default executed 82,674
and 83,533 detached previews over 28,050 and 28,101 four-syllable root
proposals, about three checks per proposal. O fell back to C on
26/10,919 and 34/10,864 selected four-syllable root proposals. All 676,434
paired out-of-scope key/target observations exactly matched C.
Selected 2/3/4 root counts stayed fixed.

Across all root lengths the mean executed attempt differences
against A were +0.251% bare and +0.236% default. Fallback
differences were −0.029 and −0.034 percentage points. Retained
whole-rime survival exceeded B by 12.24 and 12.18 points.
The writer audit found no unaccounted constraint violation.
[Wider development tables](development-wider/SCORE-TABLES.md) · [Four-root comparisons](development-wider/summary.json)

The five paired timing blocks measured nine arms with both profiles and
both target settings, 10,000 untraced words per arm and block after
warmup. Every spelling-and-IPA checksum matched its traced counterpart.
O's paired throughput deltas versus A were −9.75% bare and −8.22%
default in production, and −6.02% and −7.22% with letter targets off.
The production deltas against C were −5.23% and −10.61%. The registered
speed gate compares against A. Other host activity affected some early
wall times. The run began after the checkpoint review suite completed,
used no concurrent experiment jobs, and retained CPU and wall times for
all windows. The five-block paired median is the registered statistic.

O was the only development qualifier. The shortlist froze O, its exact
source export, fit, scorer, seed digest and development evidence before
any replication words were generated.
[Timing blocks](verification/timing/progress.jsonl) · [Development ranking](verification/development-ranking.json) · [Replication lock](replication-lock.json)

## Replays

`inellortion` has a two-syllable root, an attached `in` prefix,
and an emitted `tion` suffix. `orvokecision` has a three-syllable
root and an emitted `sion` suffix. Both return four syllables. The
second case retains the entire stable word and trace under O, including
the primary placement brought about by the real affix. Bare
`22af2ed58bf274b4` supplies a separate aligned affricate ending
without a suffix.
[Prefix and suffix trace](witnesses/attached-four-tion.json) · [Three-root suffix trace](witnesses/attached-four-sion-wider.json) · [Bare affricate trace](witnesses/bare-affricate-ending.json)

The read-aloud sheets contain reproducible IPA and real generated
spellings. No human preference ratings were collected.
[Development stimuli](development-vowels/stimuli.md) · [Replication stimuli](replication/stimuli.md) · [Replay commands](REPLAY.md)

On replication key `0ea73bff3ab25d2e`, *watititreel* keeps every
phone and its spelling as stress moves to the first-secondary,
third-primary contour. The preview checked three phonological paths.
On key `f778b2e41451a734`, *gracagideck* becomes *gracaggidek*, with
final /ɪ/ changing to /ɛ/ and the complete consonant and syllable
structure preserved. The paired traces show the lexical stress
decision, writer, pronunciation, and every executed proposal.
[Exact-phone witness](witnesses/replication-exact-preview.json) · [One-vowel witness](witnesses/replication-changed-preview.json)

## Verification

The isolated wider-preview export passed the full `npm run check`
with local loopback and Unix sockets available. This covered lint,
all type checks, both bounded models, 97 main test files and 18
review test files. The initial sandboxed run had already passed the
main tests and encountered socket restrictions in the review suite.
All five source patches reapplied to fresh checkpoint exports and
matched their locked source and input digests. The wider patch also
passed the typed replay suite, full out-of-scope trace parity, and
untraced spelling/IPA checksum checks. The project worktree is clean
at the original checkpoint.
[Full check](verification/npm-check-loopback.log) · [Source replays](verification/all-source-replays.json) · [Packet hashes](packet.sha256)
