# Probes for the soft g contexts (#504)

Run on seeds 0 to 199,999. The "before" dumps come from main at ed27c125 with `dump.mts`.

- `dump.mts`: one JSON line per seed (`node --import tsx dump.mts <repo> trigram on|off <first> <count> <out>`).
- `count.py`, `compare.mts`, `replacements.py`: counts of g by next letter, paired changes, and what replaced each hard g.
- `check504.py`: a second, independent count of hard g and changed words.
- `compare-bare.json`, `compare-morph.json`, `replacements-bare.txt`: their output.
