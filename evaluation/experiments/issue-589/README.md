# Which root should sound-first keep?

Advance sound-only root selection to a separate **text-mode** review. Retain the existing chooser for **lexicon** for now. The three-spelling policy did save roots in both modes, but its extra writes did not produce a consistent reading advantage. All three policies in this study use the same sound-first engine. The deployed English default is a separate release decision. [Issue 572](https://github.com/unglish/word-generator/issues/572) · [Issue 589](https://github.com/unglish/word-generator/issues/589)

## What changed in the words

Each row uses 50,000 paired development keys. An exact match requires both the spelling and a listed lexical pronunciation for one of 100 common English words. Wrong readings are occurrences of a target spelling with a different lexical pronunciation. Each cell lists **current chooser / written target off / respell then veto**. The morphology-enabled profiles include whichever affixes actually occurred.

| Mode and morphology | Exact matches | Wrong readings | Distinct finished spellings | Fallbacks after 20 roots |
| --- | --- | --- | --- | --- |
| Text, enabled | 95 / 154 / 82 | 49 / 84 / 39 | 37,713 / 37,357 / 37,579 | 128 / 4 / 101 |
| Text, bare | 147 / 268 / 131 | 87 / 144 / 75 | 27,435 / 27,133 / 27,334 | 128 / 4 / 101 |
| Lexicon, enabled | 17 / 32 / 19 | 8 / 19 / 6 | 47,761 / 47,475 / 47,793 | 596 / 253 / 507 |
| Lexicon, bare | 60 / 102 / 51 | 22 / 55 / 23 | 43,795 / 43,293 / 43,934 | 610 / 257 / 531 |

**Text.** Turning off the written target gives short familiar words more opportunities. With morphology enabled, exact target spellings represented 42 distinct types, up from 40. With bare words the count was 48, up from 47. Much of the increase was repeated production of familiar words. The median English sound-pair percentile also rose in both profiles. A release review should judge whether the higher frequency is desirable in generated text. The target list measures word coverage; it supplies no target token frequency for English prose.

**Lexicon.** Turning off the target also improved exact matches and typical sound-pair scores here. It changed roughly 30% of pronunciations and yielded 286 fewer distinct finished spellings with morphology enabled and 502 fewer among bare words. In the morphology-enabled sample, the share of words with a rare sound pair rose from 2.60% to 2.93%. The bare-word rate moved slightly in the opposite direction. The blinded sample supplied little basis for a lexicon-wide change. Keeping the current chooser gives a separate lexicon review a comparison if generating more short entries becomes the priority.

## Did respelling preserve a good root?

Yes. Of 199,482 keys with a phoneme-count match inside the budget, today's chooser kept the first such root 144,175 times. The three-spelling policy kept it 152,782 times. That is 8,607 additional roots retained, a gain of 4.31 percentage points. There were 8,672 gains and 65 losses on individual keys. On 8,657 of the gains the writer selected an alternative spelling. In the remaining 518 draws every root missed the sound target. [Per-profile retention and per-stream counts](verification/retention.json)

On lexicon-development key `faf5f2a40ca4e4a0`, the first eligible root gives *impreanch*. A second spelling gives *imprench*, preserving the root, prefix, and pronunciation. The current chooser moves to a new root and emits *imbraft*. A veto can still change the sounds. At key `3af246b906060881`, the sounds-only arm gives *izels*. The respelling arm vetoes three roots before emitting *ereats*, with the suffix realized as /s/ instead of /z/. [Selected complete traces](measure/witnesses.json.gz)

On bare text key `514707d817ae7bde`, the sounds-only arm writes *sna* /sneɪ/. The respelling arm keeps /sneɪ/ and writes *snay*. The current chooser emits *rong* /rɔŋ/. On key `e4874d48e9a31cbd`, the sounds-only arm matches the common target *and* /ænd/. The control emits *nock* /nʌk/ and respelling emits *dell* /dɛl/. [Witness coordinates and pronunciations](measure/summary.json)

The extra work averaged 2.46–2.47 writer calls per text word and 3.37–3.42 per lexicon word, compared with 1.64 and 1.88–1.90 with the current chooser. Turning the target off cost one writer call per word. [Search costs, length bins, and paired changes](measure/summary.md)

## Speed and sound quality

The target-off prototype generated more words per second in all four profiles. The table gives the median paired speed ratio to the control across six counterbalanced timing blocks. Timings used 1,500 untraced calls per arm per block on a shared Apple M1 Max running Node 24.22.1. The study's measurement workers and repository tests were idle during timing. Absolute rates varied with local machine load. [All 108,000 timed calls and per-block rates](throughput.json)

| Profile | Written target off | Respell then veto |
| --- | ---: | ---: |
| Text, enabled | 1.38× | 0.91× |
| Text, bare | 1.66× | 0.82× |
| Lexicon, enabled | 1.76× | 0.81× |
| Lexicon, bare | 1.54× | 0.72× |

Against the English corpus, turning the written target off moved 13 of the 16 root-distribution comparisons closer to the reference. Typical adjacent sound pairs also moved up the English reference distribution in all four profiles. Rare pairs in morphology-enabled samples became slightly more common. For bare lexicon draws, 35,005 of 50,000 matched the control on spelling and mapped root sounds and 49,070 retained the same consonant–vowel shape. Even the target-off chooser can reject a raw root on phoneme count. The sound analysis compares each arm separately to the actual first proposal. [Sound distributions and corpus scoring](sound/README.md) · [Profile and seed data](sound/summary.json)

Keep the shared sound tables. A separate experiment reduced the initial /aɪ/ weight to about 80% of its original value to counter the respelling arm’s preference for multisyllabic words starting with that vowel. It improved the selected /aɪ/ rate in all eight confirmation streams. It also put the unfiltered first proposal below the reference in all eight. That makes it a possible correction for the respelling policy if that policy is revisited. [Sound results and refit confirmation](sound/RESULTS.md)

## Blinded reading

One independent model reader saw only the 24 randomized pairs and the two questions. Eight pairs compared each pair of policies, balanced across profiles. Against the current chooser, respelling tied on first-sight readability (3 wins, 3 losses, 2 ties) and drew 2 wins, 3 losses, and 3 ties on English plausibility. Turning targeting off drew 4 wins, 3 losses, and 1 tie on readability against the control and 5 wins and 3 losses on plausibility. With only two pairs per contrast per profile, these are examples for inspection. The maintainer's earlier 20-pair ballot compared engines and supplies no votes on this chooser. [Anonymous sheet](reading/reader.md) · [Model votes](reading/model-votes.json) · [Tally](reading/model-totals.json)

## Checks and reproduction

All 200,000 control words and complete traces matched the pinned source. All 20 word-key digests matched issue 562. The target-off audit matched the configuration-only reference on 4,000 words, checking spelling, pronunciation, winner index, and root count. An early implementation kept the previous length constraint during final consonant doubling; the audit caught spellings such as *hapen* versus *happen*. The measured code clears both the length bands and their relaxation schedule. [Protocol and arm definitions](PROTOCOL.md) · [Paired reproduction](measure/README.md)

The independent public-API checker recalculates acceptance, retry counts and exhausted winners across 6,000 traces. Its 800 trace-off replays matched. Three deliberately broken variants were each detected. Fixed witnesses exercise a bare exact spelling override, a resolved suffix, and stress that changes when a prefix attaches. [Public replay results](verification/public-results.json) · [Broken-variant results](verification/challenge-results.json) · [Boundary probe](verification/writer-boundaries.mjs)

Run these commands from the archive checkout after `npm ci`. The paired and sound measurement instructions specify the other reference tags and the clean comparison checkout.

```sh
node --import tsx evaluation/experiments/issue-589/verify-public.mjs
node --import tsx evaluation/experiments/issue-589/verification/writer-boundaries.mjs
python3 evaluation/experiments/issue-589/challenge.py
python3 evaluation/experiments/issue-589/retention.py
python3 evaluation/experiments/issue-589/ballot.py
python3 evaluation/experiments/issue-589/reading/tally.py
node --import tsx evaluation/experiments/issue-589/throughput.mjs 1500
```
