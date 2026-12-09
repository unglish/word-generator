# writer-alignment v2 comparison (#604 W3), base d6bf2741

Gold: gold/gold.tsv (166 roots), rule gold/RULE.md. Class detectors: tools/classes.py.
Runs: runs/*.tsv (spelling \t letters=sounds|...). Prototype aligner: proto/aligner.ts, runner proto/run.ts.

| Model | c1 gold | c2 gold | c3 gold | ti | swap | small | pair | ordinary | ALL | c1 corpus | c2 corpus | c3 corpus | changed vs base | sample R/W/N |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| base (v1) | 0/20 | 0/17 | 2/20 | 0/6 | 0/9 | 0/6 | 19/19 | 63/69 | 84/166 | 248 | 224 | 64 | – | – |
| P1 span share per sound pair | 0/20 | 1/17 | 15/20 | 0/6 | 1/9 | 1/6 | 19/19 | 66/69 | 103/166 | 249 | 243 | 2 | 281 | 15/16/9 |
| P2 letter-boundary term (CHOSEN) | 15/20 | 17/17 | 2/20 | 2/6 | 6/9 | 2/6 | 17/19 | 64/69 | 125/166 | 117 | 0 | 64 | 945 | 22/12/6 |
| P3 P1+P2 | 15/20 | 17/17 | 15/20 | 0/6 | 7/9 | 3/6 | 17/19 | 67/69 | 141/166 | 119 | 0 | 2 | 1111 | 24/7/9 |
| P4 inventory start weights (0.1; 0.001 same) | 0/20 | 0/17 | 2/20 | 0/6 | 0/9 | 0/6 | 19/19 | 63/69 | 84/166 | 246 | 223 | 64 | 3 | – |

P2 vs P3 differ in 236 roots: sample 40 → P3 better 16, P2 better 18, neutral 6.
Full-corpus split of those 236: 79 P3 puts /j u/ on u; 62 P3 moves /j/ onto a consonant letter (configure, argue); 95 other.
Consonant-letter + /j/ spans: base 15, P2 15, P3 79.
Judgments per sample are in the final report to the operator.
