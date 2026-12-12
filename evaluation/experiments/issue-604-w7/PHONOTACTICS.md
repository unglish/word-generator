# What causes unusual endings?

The first patch to take to a review is a narrowly scoped change to the fitted engine's fallback. The larger project is making its choices sensitive to stress and the next sound. Those are separate interventions.

## What the fallback can fix

[Issue #621](https://github.com/unglish/word-generator/issues/621) found that a chosen vowel can lack a legal fitted coda of the length the root plan asks for. The audited list can then supply a coda with no evidence for that vowel. This study starts from 742e5c12 after the /ŋ/ fix. The counts here supersede comparisons made on earlier revisions.

Three runs over the same 200,000 seeds, each with the current chooser and writer. A missing rime is a last-syllable vowel and coda at the selected attempt's engineDraws stage absent from the fitted table for its position. The output count checks both spelling and pronunciation.

| Policy | Missing | Changed outputs | Proposals | Exhausted | Same index on fix | Same coda length on fix |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Current | 229 | 0 | 469,065 | 2,325 | — | — |
| Keep vowel | 0 | 234 | 469,799 | 2,323 | 0 | 216 |
| Keep length | 0 | 256 | 469,018 | 2,325 | 167 | 229 |

| Policy | Different winning index | Changes on previously attested draws | Drawn /m p t/ | Unique spellings |
| --- | ---: | ---: | ---: | ---: |
| Current | 0 | 0 | 109 | 178,808 |
| Keep vowel | 234 | 5 | 65 | 178,802 |
| Keep length | 92 | 30 | 76 | 178,806 |

**Take the variant that keeps the planned length to a separate review.** Both trials clear all 229 missing entries in this sample and remove all 35 cases where a vowel from the #463 list precedes /m p t/. Keeping the planned length retains the winning proposal index for 167 of the 229 fixes, preserves coda length on all 229, and uses 47 fewer proposals overall. Keeping the vowel causes 734 additional proposals and replaces the winning attempt on every missing case.

The tradeoff is displacement. The length-preserving trial changes 22 more outputs overall and 30 outputs whose selected final rime already had a fitted row. A change to an earlier rejected proposal can affect which attempt wins. Inspect those cases before promotion. Only the selected proposal is counted in the missing-rime measure. An unchanged index does not guarantee an unchanged onset, vowel or spelling.

These two archive patches are independent. Keep vowel tries fitted codas of another length before the audited fallback. Keep length tries a different onset-compatible vowel with a legal fitted ending of the planned length. It uses the engine's existing weights and repetition penalty. Neither patch adds an English-specific list of prohibited endings.

## What still needs work

Use the [#623 report](rank-control.md) with the same input digest as the writer. It splits both sides using the same parser. The three highest ranked sequences were an initial stressed /ɪ k/ (75 roots), unstressed /i: l d/ (62), and final unstressed /i: k/ (58), each absent from this dictionary slice. The ranking uses a pseudocount. A missing dictionary observation is a prompt to investigate.

The original [#618](https://github.com/unglish/word-generator/issues/618) examples persist in a separate sample of 20,000 generated roots.

| Root pattern | Dictionary, 20,848 | Current | Keep vowel | Keep length |
| --- | ---: | ---: | ---: | ---: |
| Medial /n k s/ or /ŋ k s/ | 3 | 44 | 44 | 44 |
| Polysyllable ending in unstressed long vowel plus /k/ | 0 | 102 | 102 | 102 |
| Final /ɚ k s/ | 2 | 16 | 16 | 16 |

[Example traces](examples.json) show why. In seed 2604250, *ronstric* /ˈrɑn.stri:k/, the engine drew final /i: k/. The stress repair changed the first nucleus. It left the unstressed ending alone. In seed 2604199, *inksind* /ˌɪŋkˈsaɪnd/, the engine put /ŋ k/ against an /s/ onset. Neither case needs the missing-rime fallback. In seed 2605164 the fallback does matter. Current draws final /i: k s t/ in *obstixts*. Keep vowel takes 14 proposals to produce *enclincts*. Keep length takes six, the same number as current, and produces *obstincts*. The trace shows /ɪ ŋ k t/ on that last draw. Keeping an attested rime alone does not guarantee an easy reading.

## Project sequence

1. Give the fallback change a separate before-and-after reading. Check custom corpora, legal-coda coverage, onset restrictions and public trace parity. Preserve the behavior of roots that already have a legal fitted choice. Check retry cost and displacement into /ŋ/ and /mpt/.
2. Use existing onset and rime counts to score the next onset across a syllable boundary, with a backoff for sparse contexts. For the stressed-vowel problem, compare conditioning on planned stress with scoring the realized syllable after stress. Measure which stage creates the excess. Hold the writer and chooser fixed.
3. Re-run the sequence ranking and read-back checks on each candidate. Report the largest newly common sequences, dictionary copying, repeats and throughput alongside the target patterns. Keep a separate blind read before changing the generator.

[200,000-seed counts](audit-rime.json) · [Changed cases](audit-cases.jsonl) · [20,000-seed traces for keep vowel](context-traces.jsonl) · [Keep length](same-length/context-traces.jsonl) · [Method](METHODS.md)
