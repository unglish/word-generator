# Lexicon generation replay

The baseline is `2d84ea012989a7d65fe766a93f2a2f0e3f16dfb7`. The candidate is `f1e20f6df58e13e2736dba660d77bae961925ae2`. Both used Node v24.22.1.

## Installed package

Build and pack each checkout. Install each tarball in a separate Node consumer and put `replay.mjs` beside its `package.json`. In the baseline consumer, run `node replay.mjs before`. In the candidate consumer, run `node replay.mjs after`. The checked-in JSON files contain the resulting 26 SHA-256 digests over the serialized word arrays.

The 6,912 generated words include 6,144 full traces. The runs exercise the default API, seeded batches, and all three engines with both individual seeds and a continuous RNG stream. Each digest matched.

## Root selection

Run the candidate evaluator twice from the candidate checkout. Use the paths to the two clean checkouts and choose new output file names for each run.

```sh
npm run audit:rejections -- --generator-root /path/to/baseline --out /tmp/baseline.json
npm run audit:rejections -- --out /tmp/candidate.json --compare /tmp/baseline.json
```

The compressed reports contain each audit's 15 streams of 1,000 words. Every stream record matched, including selected-attempt hashes, RNG state and traced witnesses.
