# Reproduce the chooser comparison

The parent of the archive commit is the unmodified control. The tag stores patches as data. Applying the chooser patch adds an experimental config choice used only in this study. The English default stays unchanged. Use four disposable checkouts, one for the measurement, one for the unmodified control and two for the coda experiments.

From an empty directory with a local clone at $REPO, and with the aligned corpus from docs/cmu-writer-alignment.md at $ALIGNED, run these commands. ALIGNED must be absolute. The scripts check its SHA-256 against the shipped writer tables. The data file stays outside Git.

~~~sh
tag=archive/issue-604-w7
dir=evaluation/experiments/issue-604-w7
git clone --no-checkout "$REPO" study
cd study
git switch --detach "$tag"
git clone --no-checkout . ../control
git -C ../control switch --detach "$tag^"
git clone --no-checkout . ../fallback
git -C ../fallback switch --detach "$tag^"
git clone --no-checkout . ../supported
git -C ../supported switch --detach "$tag^"
git apply "$dir/chooser.patch"
git -C ../fallback apply "$PWD/$dir/fallback.patch"
git -C ../supported apply "$PWD/$dir/supported.patch"
npm ci
(cd ../control && npm ci)
(cd ../fallback && npm ci)
(cd ../supported && npm ci)
node --import tsx "$dir/measure.mjs" lexicon-bare ../control
node --import tsx "$dir/measure.mjs" lexicon-default ../control
node --import tsx "$dir/report.mjs"
node --import tsx "$dir/replay.mjs" > traces.jsonl
node --import tsx "$dir/examples.mjs"
node --import tsx "$dir/read-back.mjs" "$ALIGNED"
node --import tsx "$dir/context.mjs" "$ALIGNED" ../fallback
node --import tsx "$dir/rank.mjs" "$ALIGNED" ../fallback
(cd ../supported && node --import tsx "../study/$dir/context.mjs" "$ALIGNED" .)
(cd ../supported && node --import tsx "../study/$dir/rank.mjs" "$ALIGNED" .)
node --import tsx "$dir/audit-rime.mjs" ../fallback ../supported
node --import tsx "$dir/timing.mjs"
~~~

Results go to the study checkout's root except for the second coda trial, which writes its own context and ranking files to the supported checkout. Its archived copies are in same-length/. The archived copies sit next to this note. Compare report.json including the SHA-256 of each decompressed stream. Timings depend on the machine. To score a completed or partial ballot locally, run the following command with the whole exported line in VOTES. Opening key.json, traces.jsonl or sample.json first can reveal which policy wrote which word.

~~~sh
node "$dir/votes.mjs" "$dir/key.json" "$VOTES"
~~~

## What changed

Each policy uses the same joint-rime-onset engine, fitted-pair-trigram writer, config data, target sound counts, edge plans and morphology streams. English now has a single lexicon generator. The retired text mode is outside this comparison. We used all five development streams per profile, 10,000 keys per stream, no validation seeds. The morphology-on profile contains 25,883 words with actual affixes. The bare profile disables morphology.

* Current uses the shipped bands and retry schedule. The first attempt has index zero.
* Early allows two- and three-letter monosyllabic roots from index one. Moderate is an exploratory follow-up. It waits until index two for two-letter roots and index one for three letters. We chose it after inspecting early, so it needs fresh validation before promotion.
* Off clears both the bands and their relaxation schedule. It takes the first phoneme-count match and spells it once. On exhaustion it spells the earliest closest phoneme count.
* Respell tries the original spelling, then up to two alternatives before rejecting a sound match. It fixes lexical sounds, final stress, resolved affixes and the assembled word across alternatives. The root's written length is measured before written affix attachment, with the suffix in view. Bare exact spelling overrides apply to the same realized surface. Alternate spellings draw from separate deterministic streams.

All arms share a budget of 20 root proposals, including sound rejections and spelling vetoes. The current, early and moderate policies keep the lowest total penalty on exhaustion, breaking ties by the first attempt. The two archive policies from #589 rank by sound distance, then spelling penalty, then proposal order, then spelling order. This fallback difference is part of the treatment. Writer calls count root spellings, including those needed to rank fallback candidates. Vetoes count phoneme-matching proposals rejected by the letter rules.

## Checks and limits

- Each key checks paired stream identity, targets, sampled syllable count and morphology template. The trace accounts for proposed and pruned lengths, all attempts executed and the zero-based winning index. The alternative-writer traces also check identical sounds and affix state.
- The first 100 keys of each stream check the complete control word and trace against unmodified source. Off also agrees on output, attempts and selected index with the config-only control without length bands. All five policies replay without trace on these keys.
- The spelling reference has 45,904 ordinary words. A rare spelling contains a three-letter sequence absent from that set. A rare sound pair occurs in at most four reference words, using the quality harness's surface projection. UCI bigram percentiles are medians. A dictionary hit matches spelling. A sound match also agrees with the first projected reference pronunciation. Duplicate counts include all repeats after the first, pooled across streams per profile.
- WX2 uses the independent letter reader from archive/issue-604-wx2-read-back with v2 alignment as input. It leaves the spelling's fold out of the reader counts. The alignment itself was fitted once across all folds. The weakest consonant ratio below 0.02 or vowel ratio below 0.001 flags a word. This imperfect guide misses some hard ch spellings and flags some loans. It compares bare spellings to lexical phones. Affix joins are outside the reader's training target.
- The ballot chooses two distinct keys by hash for each of six policy pairs in each profile. It requires different spellings and, in the default profile, actual affixes. Each policy appears once on each side per pairing and profile. The four policies in the ballot are current, moderate, off and respell. The 24 pairs are a taste check conditional on change. They cannot estimate overall prevalence. The replay checks both outputs, stream keys and attempt accounting.
- Timing uses ten seed-paired blocks per profile, each with 1,500 untraced draws per policy after warm-up. A balanced five-order rotation runs forward and in reverse. Reported ratios are medians of within-block rates. Small differences on a shared host are inconclusive.

## The follow-up on sounds

These two variants change the shipped engine independently of W7. The active chooser stays at its current setting. Inspect the final syllable of the selected attempt at the engineDraws trace stage, before the generator assigns stress or repairs vowels. Compare the sequence of its nucleus and coda with the keys in the fitted mono or final table according to the root length. A missing row is evidence about the table. It does not establish that an English speaker could never say the word.

* The same-vowel variant tries any legal fitted rime for that vowel before the audited fallback. The original exception for a permitted empty coda stays in place.
* The same-length variant checks whether a legal fitted ending of the planned length exists for this vowel and onset. On a miss it first tries an alternative vowel weighted by the existing onset-conditioned distribution and repetition penalty. It leaves ordinary draws alone and keeps the existing fallback if no vowel works. This prototype is specific to the English fitted engine. It has no new cache or custom-corpus contract.
* The 20,000-seed comparison uses the original #618 range, 2,604,000 through 2,623,999. The two ranking files per variant use the merged #623 parser and ranking with minimum support ten. The rank-control report is identical in both. The separate context counts use lexical root phones before written affix attachment. They count roots containing a medial /k s/ with a preceding /n/ or /ŋ/, roots ending in /ɚ k s/, and polysyllabic roots ending in an unstressed /i: eɪ aɪ aʊ əʊ ɔɪ u/ followed by /k/. Compare against the same 20,848 aligned roots. The syllable mixes differ.
* The 200,000-seed comparison uses the #621 range, 3,000,000 through 3,199,999. It pairs all three variants, checks word keys and retry bounds, and replays the missing cases and every thousandth draw without trace. audit-cases.jsonl holds the changed or missing cases in control, same-vowel, same-length order. Matching selected indices alone do not imply identical sounds.
* The two sound experiments use development examples. No production fix, migration or new public option is part of this archive.
