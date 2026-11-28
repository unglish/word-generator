# Replay the X2 stress experiment

The experimental generator chooses primary stress before drawing the nucleus. After unstressed vowel alternation, it can add secondary stress to a full vowel when the root has no secondary mark. The replay runner opts into this behavior on the pinned X5 generator. Normal generator calls use the production settings.

From the repository root, replay one affix-enabled development word and its proposals with Node 24 and installed dependencies.

```sh
X2_RHYTHM_VARIANT=stable-topup X2_RHYTHM_FIT=evaluation/x2/fits/stable-topup.json \
  node --import tsx evaluation/x2/replay.ts evaluation/x2/fits 5 lexicon-default production C 60d4d4b58a19af96
```

For a paired comparison on the same word key, choose arm `A` for the original generator, `B` for late stress assignment, or `P` for early primary eligibility alone. Arm `C` runs the full candidate. Fit 5 uses all five original development folds. Fits 0–4 omit the corresponding fold for development replay. The runner prints the public word, its trace, and the executed proposals.
