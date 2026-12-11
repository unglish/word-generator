# Probes for tense vowels and diphthongs before /ŋ/ (#463)

Seeds 0 to 199,999 with morphology. The "before" dump comes from main at ed27c125 with `dump.mts`.

- `dump.mts`: one JSON line per seed.
- `compare.py`, `collateral.py`: paired comparison and why other words move; `comparison.txt` lists every changed seed.
- `cmu-ng.py`, `cmu-ng.txt`: vowels before /ŋ/ in CMU.
- `golden-why.mts`, `golden-why.txt`: why each golden word moved.
- `ai-onsetless.mts`, `ai-onsetless.txt`, `seed-1032122.mts`, `hits.py`: the moved seeded tests and banned-rime seeds.
