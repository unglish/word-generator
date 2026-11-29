# Methods and results · open after rating

Match the edition and form recorded in each CSV to the [answer key](answers.md). It gives the stable option separately for forms 1 and 2, spellings, vowel changes, scores, winning attempts, and both root and spoken stress patterns. The [machine-readable key](answers.json) preserves the word keys and full-precision scores. In it, `options` maps A/B on form 1 and `mirror_options` maps A/B on form 2. Responses made on the original sheet without an edition identifier use the [original key](legacy/answers.md).

Before scoring a returned CSV, confirm its original listener number and filename. With that returned file at its assigned response path, run the same `prepare.py --listener` command used at handoff. Check that it reports an existing CSV with the expected completion count. The command validates the assignment and reads saved choices without changing them.

Use `change` for the full spoken-change label and `spoken_stress_changed` for the stress comparison. The `mechanism` field retains the original sampling group so archived phone-distance counts can be reproduced.

## What these examples can answer

The original twelve examples contained eleven pairs whose native phones stayed the same and one score gain. The revised forms cover stress changes with and without a change of vowel, different winning attempts, and identical pronunciations from both production profiles. In the frozen population, 1,528 of 1,530 same-attempt pairs with one changed vowel also changed spoken stress. Both remaining pairs kept their stress. All ten selected vowel pairs combine both changes. A preference on one of these rows applies to the whole pronunciation. The figures below describe generator output and the dictionary reference.

The experimental contour weights were calibrated on development words to meet dictionary placement bands. Those rates held on fresh replication words. On bare four-syllable roots, the experiment put primary stress last in 4.28% of words, compared with 0.98% in the dictionary. Secondary stress fell on a heavy syllable 38.78% of the time, compared with 52.57% in the dictionary. The bare score change against the stable rule was −0.341 points, with a 95% interval of [−0.509, −0.171]. The registered lower limit was −0.500. The stable rule remains the research checkpoint. [Fit protocol](../x5-four-syllable-joint/O-PROTOCOL.md) · [Replication results](../x5-four-syllable-joint/replication/RESULT.md) · [Weight comparison](../x5-four-syllable-joint/REPORT.md)

## How the sheet was made

The input comprises all four-syllable lexical roots in the 30 previously completed production replication shards. The frozen engine regenerated and rescored both arms from each recorded word key. The replay checks each spelling, IPA, root and returned contours, affix attachment, winning attempt, executed attempt count, and score against the corresponding archived word. It also checks counts and score totals against each shard. A different winning attempt gets its own category. Within the same attempt, the native onset, nucleus and coda arrays determine whether one vowel changed. This preserves phoneme boundaries and treats stress and aspiration separately from the vowel's identity.

Both profiles contribute a stress change into the first-secondary, third-primary pattern, another stress change, two one-vowel losses, two one-vowel gains, a one-vowel tie, a winning-attempt loss and gain, and an identical control. The affix-enabled profile also contributes a winning-attempt tie. One such stress item has an affix that makes the spoken word longer.

For each score direction among the one-vowel pairs, the sampler takes one magnitude near the median and one near the 80th percentile. In the affix-enabled profile the former comes from unattached roots and the latter from attached words. Winning-attempt losses and gains come from near the median magnitude among eligible words, which in the affix-enabled profile are attached words. A stable hash selects the remaining examples, breaks ties and determines row order. The answer key gives full population counts for joint stress-and-vowel changes and for vowel changes with the same stress. These examples were selected for listening to specific changes. A tally across the 21 rows would give the rarer changes extra weight.

Within form 1, the two stress-only moves into the target contour put the candidate on opposite sides. The same holds for the two other stress-only moves, for each matched magnitude and direction of one-vowel change, and for matched winning-attempt gains or losses. Form 2 reverses every A/B assignment at the same row number. Alternating forms across listeners presents every individual item in both orders over each pair of listeners. Give each listener one form. Decode votes using the edition, form and row in the response CSV.

For blinded ratings, both the listener and anyone pronouncing the options must be unfamiliar with the experiment and its earlier materials. Someone who knows the stress rules can recognize pronunciations on either form. Keep feedback from exposed listeners or readers separate when reporting preferences.

## Reproduce locally

From the packet directory with the repository dependencies installed, these commands independently regenerate the data and forms into a fresh directory and check them against this edition. The checkpoint check uses the original frozen population and generator. It compares all 21,724 lexicon words, 896 calls covering every supported forced root length, and 2,000 text-mode calls across both morphology settings.

~~~sh
(
set -e
scratch=$(mktemp -d)
node --import tsx replay.mts "$scratch"
python3 prepare.py "$scratch"
for name in population.jsonl.gz answers.json answers.md blind.md blind-mirrored.md; do
  cmp "$name" "$scratch/$name"
done
python3 verify.py
node --import tsx check-checkpoint.mts
shasum -a 256 -c SHA256SUMS
)
~~~

The edition identifies both sets of prompt text and their ordered answer mappings. Regenerating identical materials is safe. Different materials require a fresh output directory, preserving the old edition and its key. Each response CSV is created once per listener and edition. It is excluded from the artifact checksum list so listeners can save their choices.
