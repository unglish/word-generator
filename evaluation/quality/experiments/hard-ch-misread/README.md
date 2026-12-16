# #536: Hard `ch` for `/k/` misread before `e/i/y` and at root end (rebased onto `main` `ce7983e6`)

Evidence packet for `fix/536-hard-ch-misread` (`b0e68ef9`) against `origin/main` (`ce7983e6`).

## Files

- [`scripts/audit.mts`](scripts/audit.mts) — compares batch `20261123` (20k morph) and 200k bare roots (`0..199,999`) for `ch` contexts, `cch`/`che` counts, `q`/`lk` spillover, and paired before/after words.
- [`results/audit.md`](results/audit.md) — formatted audit tables and 25 paired bare examples.
- [`results/audit.json`](results/audit.json) — machine-readable counters for `/k/` spellings and following letters.
- [`results/perf-compare.txt`](results/perf-compare.txt) — 10-round paired speed check (`1.015`, `+1.5%`).

## Key Outcomes

- **Batch `20261123` (20k morph):** `ch` before `e/i/y` `127 → 0` (`0` surface attach), `ch` at root end `16 → 0`, allowed `ch` `142 → 145` (`+2.11%`), bare `q` `204 → 205` (`+0.49%`), silent `lk` `25 → 26` (`+4.00%`).
- **200,000 bare roots (`0..199,999`):** `ch` before `e/i/y` `1,318 → 0`, `ch` at root end `147 → 0`, allowed `ch` `1,317 → 1,356` (`+2.96%`), total `ch` `2,782 (4.48%) → 1,356 (2.19%)`, bare `q` `2,001 → 2,004` (`+0.15%`), silent `lk` `284 → 295` (`+3.87%`).
- **Golden outputs:** `chemed /kʰi:md/ → kemed /kʰi:md/` (`golden-output.joint-rime-onset.json`), `anochipard /ˌæ.nəˈkʰɪ.pʰɚd/ → annequipard /ˌæ.nəˈkʰɪ.pʰɚd/` and `yachemping /jəkˈi:mp.ɪŋ/ → yacchimping /jəkˈi:mp.ɪŋ/` (`golden-output.json`).
- **Speed (`perf-compare.mjs` 10 rounds × 10,000 words):** median head/base time `1.015` (`+1.5%`, range `0.900–1.038`).
