# Root-final vowel distributions

Use this directory as tmp/618-sound in a checkout of the candidate with locked dependencies installed. Keep the original JSON results in a separate copy before rerunning.

From the repository root, run

```sh
mkdir -p tmp/618-sound/base
git archive f7e1c8e7c97c17ff84de274888b0f6b3d7f8ffdc src package.json tsconfig.json | tar -xf - -C tmp/618-sound/base
for start in 998000000 998025000 998050000 998075000; do node --import tsx tmp/618-sound/run.mjs "$start" 25000; done
for start in 999000000 999025000; do node --import tsx tmp/618-sound/bare.mjs "$start" 25000; done
npm run build
node --import tsx tmp/618-sound/replay.mjs
cd tmp/618-sound
python3 report.py 998
python3 distance.py 998
python3 report.py 999
python3 distance.py 999
```

The reference counts come from the aligned roots with SHA-256 0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090. Run python3 reference.py /path/to/aligned.jsonl to regenerate them. Each multisyllable root counts once. Both primary and secondary stress count as stressed. The main comparison is total variation in percent for the final lexical vowel plus complete coda within each stress group. Single vowels in open syllables count too. Generator samples are draws with replacement. The dictionary is a type reference and overlaps fitting data. This measures calibration, not accuracy on unseen English words.
