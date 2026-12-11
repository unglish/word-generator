# Probes for the -ary, -ory and -ery vowels (#477)

Run on seeds 0 to 199,999 with morphology. The "before" dump comes from main at ed27c125 with `dump.mts`.

- `dump.mts`: one JSON line per seed (`node --import tsx dump.mts <repo> trigram on <first> <count> <out>`).
- `compare-rhotic.py`: paired comparison for the shipped /ɚ.i:/ version.
- `cmu_suffix.py`, `cmu_clash.py`, `cmu_cross.py` and their `.txt` output: how CMU says these suffixes by distance from the primary stress.
- `cmu_suffix_by_distance.py`: the counts quoted in the PR (CMUdict and `data/cmu/ordinary/spellings.txt`).
- `variants.mts`, `variants.txt`: where the primary lands under the three options.
- `compare.py`, `compare.txt`, `replay-main.mts`, `legacy-check.txt`: the same comparison for the secondary-stress version in `archive/pr-626-full-vowel`.
