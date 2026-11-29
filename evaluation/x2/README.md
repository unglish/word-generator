# Replay the X2 stress experiment

The experimental generator chooses primary stress before drawing the nucleus. After unstressed vowel alternation, it can add secondary stress to a full vowel when the root has no secondary mark. The replay runner opts into this behavior on the pinned X5 generator. Normal generator calls use the production settings.

The fitted presets run in lexicon mode. A call with `mode: "text"` uses the ordinary generator throughout, including stress placement. Within lexicon mode, a root shape missing from both fit tables uses ordinary stress for that attempt. Its trace records a `stressTemplateFallback` structural event with the generation mode and the timing of the requested template.

At each eligible root nucleus, `trace.structural` records the zero-based syllable index, original vowel, selected vowel, and outcome. `kept` means the original vowel was eligible. `redrawn` means a banned vowel was replaced. `empty` means the draw had no eligible replacement and retained the original vowel for the normal repair stages. Only a replacement contributes to the repair count. The public trace describes the winning attempt. The replay runner also prints these events for each executed proposal.

From the repository root, replay one affix-enabled development word and its proposals with Node 24 and installed dependencies.

```sh
X2_RHYTHM_VARIANT=stable-topup X2_RHYTHM_FIT=evaluation/x2/fits/stable-topup.json \
  node --import tsx evaluation/x2/replay.ts evaluation/x2/fits 5 lexicon-default production C 60d4d4b58a19af96
```

For a paired comparison on the same word key, choose arm `A` for the original generator, `B` for late stress assignment, or `P` for early primary eligibility alone. Arm `C` runs the full candidate. Fit 5 uses all five original development folds. Fits 0–4 omit the corresponding fold for development replay. The runner prints the public word, its trace, and the executed proposals.
