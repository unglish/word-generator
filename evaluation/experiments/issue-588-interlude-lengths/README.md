# Consonants between successive vowels

The sound-first planner formerly used one distribution of consonant-group lengths for every gap. The selector already conditioned the identities of the sounds on the position of the right vowel. The tuned planner derives internal and final length distributions from the same legal observed windows using the same Witten–Bell interpolation. Both groups are sampled jointly under the existing consonant budget. The generator continues to allow rare attested transitions.

## Evidence

The archived training stem counts (weighted by retained surfaces) have two or more consonants in 8,520/23,863 internal gaps (35.70%) and 3,212/15,404 final gaps (20.85%) for roots of at least three syllables. These are descriptive reference shares. They include all mapped windows and do not condition on the generator's word-length budget, cluster restrictions or selection criteria.

In 50,000 naturally drawn bare lexicon words, the five development streams produced 18,206 internal and 12,769 final gaps among long roots. The raw engine draws for the fitted default placed two or more consonants at 25.77% of internal and 29.26% of final gaps. Before tuning, sound-first had 23.40% internal and 26.09% final. After tuning, it had 27.45% internal and 19.77% final. The same sound-first percentages held in the selected lexical roots. Each of the five streams moved in the same direction at the final gap. The remaining internal gap relative to the reference is visible.

For one traced bare lexicon example, development seed 2380207674, zero-based draw 22, word key 23ba5009bbe75333, the selected interludePlan changed from [1,4] (ricanstrat) to [4,1] (rextroreen). The earlier final engineDraws window was /ə n s t r eɪ/. The tuned derivedBoundaries recorded /ɛ k s t r ɔ/ internally and /ɔ r i:/ finally. The example demonstrates how the budget is allocated; a preference between the two words was not measured.

Across all four development profiles, 6,150 of 33,104 longer outputs changed in spelling or IPA. All 166,896 one- or two-syllable outputs matched the pre-tuning branch for spelling and IPA. Longer lexicon roots with morphology enabled moved from a median sound-pair percentile of 27.30 to 27.67 (fitted default 24.94). The 5+ syllable stratum in that profile moved from 14.93 to 14.23, and its fallback share from 10.62% to 10.82%. Bare long roots improved from 28.24 to 29.36; text-mode long roots moved from 26.09 to 26.13. See quality-summary.txt for cohorts, fallback rates and trigrams. In the same-length out-of-fold spelling assessment used in the v2 packet, longer lexicon words with morphology enabled moved from 70.70% to 70.13% below the first percentile (12,735 eligible in both arms). Development only. The matched participant responses played no role in choosing probabilities.

## Reproduction

Use dependency-installed checkouts with the protocol and pinned reference data. The scripts resolve source imports from the working directory. Execute probe.mjs with Node and its tsx import hook, specifying an output JSON file and engine id. Run on c8da70d7 and 3d9ead8b with sound-first, and with joint-rime-onset on either checkout. The archived count files omit only the per-window frequency maps.

From the tuned checkout, run node --import tsx against quality.mjs and gzip its JSON-lines stdout. Run compare.py with three positional arguments: the fitted and revised gzip projections from the archive/pr-592-v2 reproduction, and the new gzip output. The comparison checks profile, seed, draw index, word key and root syllable count on every row.

For the spelling check, project column 5 (zero-based) of quality.mjs as JSON lines with a word field. Run the v2 kenlm.py score command on this and the prior revised projection with the same five fitted models. Aggregate the percentile (first result element) for eligible spellings among words with at least three root syllables.
