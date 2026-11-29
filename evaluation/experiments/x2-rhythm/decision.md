# X2 root rime ownership

Pinned base `822a9e94caf4ff86560c7e24109364c0fa71ab21`.

**Keep stress assignment and nucleus repair after segment selection in the English generator.** Giving the selector a stress template and filtering vowels for primary and secondary stress raised survival of the originally selected vowel and coda from 78.37% to 88.99% in the default lexicon. The gain persisted with letter targeting disabled. The surface phone-pair guide strips stress marks. Its lower scores for the filtered template concentrate in polysyllabic roots that retain secondary stress. The quality case for earlier primary-vowel eligibility is still open. [Guide scores by root length](verification/guides.md) · [Secondary-stress comparison](verification/review-stress.json)

The matched control samples the same full template after choosing the sounds. Its lower survival localizes the gain to making vowel selection aware of that template. Survival measures each arm against its own original draws. The control also clears secondary stress when its vowel is ineligible, which affects the sound comparison. [Paired examples for listening](verification/review-words.md)

## What was measured

The previous 15,587 of 45,904 words (34%) counted words carrying either of two repair events. The slot counters below follow each selected vowel with its complete coda. The two percentages have different denominators and answer different questions.

Closed #334 found a maximum stress-pattern deviation of 10.8 standard deviations on returned words with letter targeting enabled, falling to 1.6 when it was disabled. The chooser scores spelling, which can depend on stress. Closed #337 then paid 12% in untraced throughput and took 2.7 times as long with tracing for a modest clash reduction. Those results motivate the attempt-level counters, target-disabled control, cheap template, and distinct active-factory timings here. [Length-selection evidence in #334](https://github.com/unglish/word-generator/pull/334) · [Final cost and quality measurements in #337](https://github.com/unglish/word-generator/pull/337)

- Four existing development profiles, five replicate seeds per profile, 10,000 paired words per replicate and arm. The two target cells use English defaults and the same config with both `letterLengthTargets` and `letterLengthRelaxedAfter` unset. Phoneme targeting, retry limits, scoring, attempt stream keys, and morphology staging remain in place. Each profile contributes 50,000 returned words per arm and target cell.
- A runs the pinned incumbent. B runs the same segment draw and structural repairs, then samples a cheap full root template. C samples the same template on the same `assign_stress` attempt stream before drawing segments and excludes stress-ineligible nucleus candidates while retaining the existing selection weights on the eligible pool. No affix stress treatment was moved. A receives a trace-only raw snapshot and observer so its experiment instrumentation matches B and C.
- B and C use held-out development folds. Each model sees only first-attempt `applyStress.after` marks from the other four folds, including rhythmic secondary marks. The table keys are mode and planned coda openness by slot, with mode and root length as backoff. A one-slot root is primary without spending a stress draw. The evaluator sees no validation cohort.
- D retains the incumbent OT and rhythmic stress. It reweights only the existing legal replacement pool of a banned lexical primary nucleus using first-attempt, already-legal primary nuclei from the other four folds. A full retained-coda sequence (including empty) is the conditioning key. Conditional weight is supported eligible mass divided by that mass plus 32. Each empirical tier has an eight-observation incumbent prior. The mode-pooled tier backs off to incumbent support. One existing RNG selection draw determines a replacement. Every eligible entry retains positive weight. When variants share a sound, sound mass is split by incumbent weights. Edge and affix repairs retain their existing rules.
- A slot is one root syllable's complete `nucleus[]` and `coda[]` arrays, including open syllables. The raw capture happens at the end of each syllable draw, before `adjustBoundary` and vowel hiatus repair. Independently reversing typed coda-drop and hiatus events recovers the raw capture for every returned audited word. Proposal accounting observes each candidate before pruning. It tracks first, all and selected proposals, spells and prunes, terminal status, and the difference between attempts executed and the selected index.
- The writer comparison uses its input snapshot. Surface comparison locates roots through `rootSyllableStart`. The retained-root projection removes just edge segments added by zero-syllable affixes. The strict surface projection keeps the suffix appending. Root-rime policy flags cover nucleus–coda, onset–rime and following-onset bans. Auxiliary edge and stress flags say how a projection fares under a given policy snapshot. An affixed word's root-edge projection has a different domain from the legal assembled-word repair.

## The baseline owner

In production lexicon-default A, 23,195 of 107,218 selected slots changed at least once (21.63%). At least one slot changed in 19,703 of 50,000 words (39.41%) and every slot changed in 3,954 words (7.91%). Root primary repair was the first change for 12,728 of those slots (54.87%). It replaced 12,768 nuclei in total, of which 40 had already lost a coda. The other first changes were lexical unstressed alternation (5,971), surface reduction (4,210), initial boundary drops (199), assembled final stress repair (52), structural cluster repair (23) and retained assembly (12). Ordinary positional/rime replacement contributed zero in this cell. The lexical primary repair, lexical alternation and surface realization are independently visible in the trace. A full IPA or spelling comparison would mix their effects.

| Selected A stage, production lexicon-default | Eligible slots | Nucleus-only edits | Coda-only edits | Both edited |
| --- | ---: | ---: | ---: | ---: |
| Internal boundary/hiatus pass | 107,218 | 0 | 199 | 0 |
| Structural cluster repair | 107,218 | 0 | 23 | 0 |
| Assign stress | 107,218 | 0 | 0 | 0 |
| Root primary repair | 107,218 | 12,768 | 0 | 0 |
| Positional/rime repair and secondary clearing | 107,218 | 0 | 0 | 0 |
| Lexical unstressed alternation | 96,508 | 5,973 | 0 | 0 |
| Affixed assembly, retained root | 50,681 | 6 | 8 | 0 |
| Affixed final primary repair, retained root | 50,681 | 52 | 0 | 0 |
| Final repair copied back to writer root | 50,681 | 52 | 0 | 0 |
| Surface pronunciation from lexical input | 107,218 | 4,600 | 0 | 0 |

Affix-stage rows are two views of the same 52 copied-back repairs. The raw-to-writer net changed 18,973 slots (17.70%), including 18,751 nucleus-only, 180 coda-only and 42 both. The retained-root raw-to-surface net changed 23,195 (21.63%). Including the suffix coda in the strict surface comparison raises the net to 34,692 (32.36%), with 12,836 suffix-added coda phones. The only raw-equal writer slots previously marked changed along another projection in this cohort were 12 assembly-only changes. The retained-surface path had no raw-equal restorations. This distinction prevents a writer that never used an assembly edit from being counted as a repair that undid it.

The baseline writer net changed 26.82% at one syllable, 17.75% at two, 17.10% at three and 12.74% at four or more. It changed 25.80% of primary-marked slots, 0.05% of secondary-marked slots and 13.36% of unmarked slots. It changed 18.91% of initially closed and 15.44% of initially open slots. The detailed summary keeps denominators by root length, slot position, initial openness, pre-repair mark and realized morphology. The stage counters distinguish nucleus/coda/both, changed words with any/all slots, rule violations, and stress changes with identical nucleus and coda arrays.

### Pinned trace

At lexicon-default seed `69212153`, zero-based draw 7, key `e29da6d3e2716ec4`, A returned `ergast`, /ˈɛr.gəst/, with selected attempt 1 after two attempts. The first raw rime /ər/ kept its /r/ coda and drew /ɛ/ during the primary stress repair. The second raw rime /əʊst/ kept its /st/ coda and changed its nucleus to /ə/ during lexical unstressed alternation. Both edits reached the writer. [Full trace evidence](cohorts/ergast.json)

## Controlled ordering results

Percentages use root slots as the denominator. First-nucleus counts include edits to both segments. Writer and retained surface use whole-rime net identity. Each triplet is A / B / C.

| Target cell and profile | First-proposal nucleus changed | Writer rime changed | Retained surface rime changed |
| --- | ---: | ---: | ---: |
| Production, lexicon-default | 17.62 / 18.36 / 6.34 | 17.70 / 18.22 / 6.23 | 21.63 / 22.99 / 11.01 |
| Production, lexicon-bare | 21.45 / 22.50 / 10.37 | 21.26 / 22.11 / 9.90 | 25.06 / 26.72 / 14.54 |
| Production, monosyllables-bare | 26.16 / 26.16 / 0.00 | 27.62 / 27.62 / 0.00 | 27.62 / 27.62 / 0.00 |
| Production, text-default | 17.67 / 17.80 / 0.01 | 17.80 / 17.96 / 0.51 | 21.09 / 21.92 / 4.45 |
| No letter targets, lexicon-default | 17.62 / 18.36 / 6.34 | 17.92 / 18.58 / 6.58 | 21.90 / 23.44 / 11.41 |
| No letter targets, lexicon-bare | 21.45 / 22.50 / 10.37 | 21.83 / 22.77 / 10.61 | 25.68 / 27.42 / 15.25 |
| No letter targets, monosyllables-bare | 26.16 / 26.16 / 0.00 | 26.19 / 26.19 / 0.00 | 26.19 / 26.19 / 0.00 |
| No letter targets, text-default | 17.67 / 17.80 / 0.01 | 17.55 / 17.70 / 0.49 | 20.85 / 21.72 / 4.53 |

Within each profile the direction holds in all five test folds. For production lexicon-default, C is 11.77–12.54 percentage points lower than B for first-proposal nucleus changes and 11.55–12.27 points lower for writer rime changes. First-proposal results are numerically identical between target cells because scoring starts after the captured proposal. Lexicon C retains legitimate unstressed lexical alternation and both modes retain later surface and affix effects. The two letter-target cells and the first/all/selected proposal counters separate the causal change from selection effects. [Per-fold effects, denominators and bins](summary.json)

B/C match their planned template distributions at attempt zero. In production lexicon-default, A/B/C put primary stress on an operationally heavy realized root slot 68.13% / 66.32% / 67.76% of the time. Complete templates produce 23.91 / 23.90 / 23.90 secondary marks per 100 proposals before repair and adjacent stress in 19.66% / 19.61% / 19.61%. B then clears 10,289 secondary marks over all executed production lexicon-default proposals. C clears zero before morphology. The template samples stress before observing realized weight in both arms.

A and C choose different attempts in 17.86% of production lexicon-default pairs and 0.25% without letter targets. Their written words differ in 71.57% and 68.40%, respectively. Surface phone sequences differ in 77.41% and 75.65%. These percentages measure output divergence at the same word key. C renormalizes the eligible pool, so even a draw that would have selected a legal vowel in A can select a different vowel in C. In the forced monosyllable control without letter targets, 66.46% of A/C roots differ and only 26.19% of A's selected rimes changed. Individual word deltas therefore include remapped legal draws. [Paired output counts](verification/surface-guides-no-length.json)

Across production profiles C executes slightly more attempts on average. In lexicon-default the average is 2.935 for A and 2.947 for C, with 1,399 and 1,389 fallbacks. Without letter targets, those averages are 2.024 and 2.022, with 899 and 891 fallbacks. The retention gain is already present before the selector scores attempts.

No delivered writer slot violated configured root-rime bans in A, B or C. In production lexicon-default, A/B/C show 6/6/3 standalone-root edge flags from final assembled stress repair. For example, `metremlial` (`a8f3e1b5df156de1`) takes /ɪ/ in an open final root syllable with final assembled stress. The following suffix nucleus makes that repaired slot nonfinal in the assembled word. The retained empty coda stays compatible. The standalone final checked-vowel test flags the copied-back representation because it uses the root edge. The per-rule witnesses pin replayable keys.

## Replacement-only control

D leaves the incumbent draw and stress assignment intact. In production lexicon-default it changes first-proposal nucleus churn from 17.62% to 17.63%. It changes whole-rime churn from 17.70% to 17.49% at the writer and from 21.63% to 21.42% at the retained surface. The difference in aggregate selected survival disappears with letter targets unset. The root repair can change which vowel is used after a banned draw. Later alternation and selection account for its slight production survival difference. Lexicon-default D changes 11.31% of production surface phone sequences, 10.59% of spellings and 2.48% of selected attempt indices relative to A. Without letter targets the changes are 9.95%, 9.16% and zero.

| Target cell and profile | D writer rime changed | D retained surface rime changed | A / D mean attempts | A / D fallbacks |
| --- | ---: | ---: | ---: | ---: |
| Production, lexicon-default | 17.49% | 21.42% | 2.935 / 2.945 | 1,399 / 1,400 |
| Production, lexicon-bare | 21.01% | 24.81% | 2.962 / 2.975 | 1,428 / 1,440 |
| Production, monosyllables-bare | 26.38% | 26.38% | 2.270 / 2.296 | 503 / 502 |
| Production, text-default | 17.36% | 20.63% | 2.602 / 2.616 | 264 / 259 |
| No letter targets, lexicon-default | 17.94% | 21.92% | 2.024 / 2.024 | 899 / 899 |
| No letter targets, lexicon-bare | 21.84% | 25.69% | 2.027 / 2.027 | 909 / 909 |
| No letter targets, monosyllables-bare | 26.19% | 26.19% | 1.646 / 1.646 | 490 / 490 |
| No letter targets, text-default | 17.55% | 20.85% | 1.886 / 1.886 | 105 / 105 |

All 239,991 D replacements across executed proposals had empirical support. Of these, 239,969 had exact coda support and 22 used mode-pooled support. On the same legal pools, the final conditional distribution's mean total variation distance from the pooled-only distribution was 4.96%. Integrating over the same uniform random variate in the same candidate order, dropping coda conditioning would change the replacement sound on an estimated 17.88% of these calls. The calculation only isolates the effect at the repair choice. The surface scores assess D end to end against A and C. [Paired word and repair support counters](summary.json)

D had zero hard root-rime violations in delivered writer roots. It showed the same assembled-versus-standalone edge distinction observed in A/B/C. [Production replay adjudication](verification/writer-legality-production-D.json) [No-letter-target replay adjudication](verification/writer-legality-no-letter-targets-D.json)

The complete audit covers 1.6 million returned words and 3,677,025 executed proposals across the four arms and both target cells. A/D and C/D identity was verified by profile, mode, seed, draw and stream key across every pair. Production defaults retain their current stress and repair order. The data localize the largest class of candidate replacement to lexical root primary stress, establish preconditioning as a mechanical alternative, and test a narrower intervention at the existing repair. Choosing a different default requires a surface-quality and cost case in addition to survival. [Aggregate evidence](summary.json)

## Ownership decision

Keep the incumbent stage order for English. The realized segments and weight still inform root stress, and the lexical primary repair handles a banned draw. Affix-driven final stress resolves in the assembled word. C establishes a mechanical benefit for early eligibility. A production change also needs a demonstrated improvement on the realized words.

For production lexicon-default, the pronunciation pair guide medians for A/B/C/D were 27.93 / 28.57 / 27.71 / 28.05. B scored above A and C below B on all five development seeds. In Fable's paired, seed-stratified bootstrap, the mean differences between medians were +0.66 [0.43, 0.90] for B−A, −0.88 [−1.16, −0.63] for C−B and −0.21 [−0.52, +0.07] for C−A. Brackets show approximate 95% intervals for these draws. B retained 17.4 secondary marks per 100 returned lexical roots, compared with 23.6 for A and 24.0 for C. [Scores and seed breakdown](verification/surface-guides.json)

Restricting B and C to the same selected attempt and roots of two or more syllables, the default lexicon's C−B difference was −1.99 [−2.53, −1.53] with secondary stress on C's retained root and +0.09 [−0.15, +0.34] without it. In the secondary group, schwa fell from 6.58% of B's surface phones to 4.42% of C's. The bare lexicon and the two target-disabled comparisons show the same pattern. The split uses the retained C root observed after affix repair, which can copy a repaired syllable's stress back to the root. The bare lexicon removes that source of ambiguity. The split also conditions on the selected retry. These are associations on delivered words. Measuring primary eligibility alone requires its own arm. [Reproducible subgroup scores, counts and resampling method](verification/review-stress.json)

The A/C/D trigram medians were 5.76 / 5.85 / 5.87, and matched-peer spelling medians were 1.90 / 1.93 / 1.92. Rare-pair word counts were 3,806 / 3,725 / 3,691. In the forced monosyllable control, C raised the spelling median from 17.16 to 17.81 and the pair guide from 61.19 to 62.18. It also added 451 repeat spellings and 314 repeat pronunciations. [Pronunciation guide](verification/surface-guides.json) · [No-letter-target pronunciation guide](verification/surface-guides-no-length.json) · [Spelling guide](verification/kenlm-production.json) · [No-letter-target spelling guide](verification/kenlm-no-letter-targets.json)

D is a narrower repair-only candidate. Its default lexicon pair-guide difference from A was +0.13 [+0.01, +0.25] over all roots and +0.10 [0.00, +0.22] for roots of two or more syllables in Fable's resampling. D added 44 repeat spellings to A's 1,713 in 50,000 default draws and 327 to A's 35,084 in the forced monosyllable profile. Its fit pools training observations by mode across profiles, so forced monosyllables also contribute to the repair weights used for ordinary words. Refit on the ordinary profiles and report results by root length before promoting D. [D training procedure](repair-fit.ts) · [Diversity counts](verification/surface-guides.json)

### Handoff to X1, S1 and E3

Keep lexical stress and nucleus repair downstream of segment selection in the shared pipeline. X1 can use a segment-engine contract that accepts the root shape plan and returns syllables. For an E3 candidate that can use it, pass an optional per-slot stress template as input. The current evidence gives the shared pipeline ownership of calculating realized weight, lexical and affix stress, retained-root legality, and final vowel reduction. It gives the candidate engine responsibility for respecting a supplied template while it selects segments.

S0 already isolates `assign_stress`. Boundary drops and hiatus repair still consume the `select_segments` stream on this base. The S1 handoff in the tracker calls for separate streams for those helpers. Freeze and recapture the legacy witness and development baselines on S1's revised streams before comparing engines. Rerun the stage audit on the common S1 base. These X2 keys and fits reproduce the pre-S1 revision. [Tracker discussion](https://github.com/unglish/word-generator/issues/555)

After S1 and the E1a/E1b/E2 tools land, E3 can test what the engine needs to know about stress. E2 supplies the joint root-rime model after X5. Use that same model, stage streams, fitted template, seeds, downstream repairs and length selector in each matched comparison.

1. Keep incumbent stress as a reference. Compare the full template applied after selection with two early arms on that template. The first enforces primary eligibility only and uses ordinary secondary cleanup. The second also enforces secondary eligibility. Record the assigned template before repair for every attempt.
2. Draw once from the full weighted pool. Keep an eligible draw. If it is banned, redraw from the legal conditional weights with randomness reserved for that slot so later draws stay aligned. For a joint-rime model, retain the engine's conditional weights over eligible pairs. Verify the marginal weights, equality on eligible draws with the same input and execution of later retry streams.
3. Report first-proposal and delivered survival, legality, retries, length, output diversity and untraced throughput. Report final-word scores by root length and planned secondary stress in each arm, include a stress-aware or schwa-controlled reading of the guide, and take paired examples to X6 for blinded listening. Keep all same-key words in the main comparison and show same-retry subsets separately.
4. Carry D as a separate incumbent-order comparison if primary repair still accounts for most lost pairs. Refit without the forced monosyllable profile and report ordinary one- and multi-syllable results separately. Promote an engine change only with directional quality gains on ordinary polysyllabic roots, listening preferences on the reserved validation examples, legal retained roots and acceptable untraced cost.

The guide digest includes all four profiles, both target conditions and the spelling, diversity and rare-pair controls. [Guide results](verification/guides.md) · [Paired words and replayed traces](verification/review-words.md) · [Verification and timing](verification/results.md) · [Reproduction instructions](REPRODUCE.md)
