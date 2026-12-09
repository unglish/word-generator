# Writer real-word score

- **Version.** `writer-real-word-score-v1` at revision `c6dc460240a437c38b2fd6c178edc4d9a5ed3d1f`.
- **Writer.** `fitted-pair-bigram`, built from `englishConfig` through the writer seam by `createRootSpeller` in `evaluation/corpus/real-word-writer.ts`. Each root is spelled as a bare lexical root, without root selection, medial onset doubling, gap spellings, affixes or the root rime check.
- **Inputs.** CMUdict SHA-256 `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`, Phase 1 root ledger digest `2eacf788dd396e5207908c613d6689390e462d0488fa6e847606e08c124ce467`, root coda audit `e8076811e7dd4a7a1a47daec6fd60284ee7bdd984e5765fb93cadd4c4ff08dbd`, and the 45904 spellings in `data/cmu/ordinary/spellings.txt`.
- **Population.** 20851 audited roots, one vote each, with their first CMU pronunciation. 20851 are scored. Unscored: none.
- **Syllables.** `audited-min3` (`root-boundaries-v1`), the syllabifier in `evaluation/corpus/syllabified-reference.ts`.
- **Sounds.** The `cmu-legacy-english-v2` adapter with the E2 fitting identity: AH0 → /ə/, AH1 → /ʌ/, AH2 → /ʌ/, ER0 → /ɚ/, ER1 → /ɚ/, ER2 → /ɚ/, OW → /əʊ/. CMU stress 1 and 2 become `ˈ` and `ˌ`; stress 0 leaves the syllable unmarked. A one-syllable root takes `ˈ`, as every generated monosyllable does.
- **Reduced vowels.** An AH0 reaches the writer as an unstressed /ə/. Other unstressed vowels keep their full identity with no stress mark, and are not counted as reduced. A root is "with a reduced vowel" when any nucleus is /ə/. WX3 in #604 decides what the writer should see instead.
- **Shared pronunciations.** 863 scored roots share their mapped sounds and stress with another root.
- **Replicates.** 5.

## Definitions

Each writer measure is the median over the replicates, with the lowest and highest replicate in brackets.
Its denominator is the roots the writer spelled in that replicate. A writer call that throws counts as an error and leaves the root out of that replicate.

- **Exact.** The writer's spelling equals the root's dictionary spelling.
- **Writer rare.** One of the writer spelling's letter trigrams, with `^` and `$` edge markers, occurs in no reference spelling outside the target root's fold.
- **Dictionary rare.** The same test applied to the root's own dictionary spelling. It does not depend on the writer, so it has one value.
- **Real word.** The writer's spelling is a reference spelling other than the target root's spelling. No fold is held out.
- **Duplicate.** The writer's spelling equals the spelling it gave at least one other root in the same replicate. Collisions are counted across all scored roots, then reported in each root's row.
- **Read-back.** Not measured. Exploration WX2 in #604 has not defined it.

The reference is the ordinary spelling list. A spelling's fold is the first four bytes of SHA-256 of `writer-real-word-fold-v1:<spelling>`, read as an unsigned big-endian integer, modulo 10.
The writer's seed for a root in replicate r is the first four bytes of SHA-256 of `writer-real-word-seed-v1:<r>:<spelling>`, read the same way and passed to `createSeededRng`. Replicates count from 0.

## All roots

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3544 | 50.8% (49.9–51.8) | 3.7% (3.6–4.2) | 2.7% | 10.4% (9.6–10.9) | 14.9% (13.4–15.7) |
| 2 | 7583 | 31.5% (31.4–32.1) | 8.4% (7.8–8.5) | 3.7% | 1.6% (1.3–1.7) | 1.8% (1.3–1.9) |
| 3 | 5342 | 20.1% (19.4–20.4) | 7.7% (7.2–8.2) | 2.8% | 0.2% (0.1–0.3) | 0.2% (0.1–0.2) |
| 4 or more | 4382 | 12.6% (12.4–12.8) | 8.5% (7.8–8.7) | 1.4% | 0.0% (0.0–0.1) | 0.1% (0.0–0.1) |
| All | 20851 | 27.9% (27.6–28.2) | 7.4% (7.3–7.6) | 2.8% | 2.4% (2.2–2.5) | 3.2% (3.0–3.4) |

## Roots without a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3541 | 50.8% (49.9–51.8) | 3.7% (3.6–4.2) | 2.6% | 10.4% (9.6–10.9) | 14.9% (13.4–15.7) |
| 2 | 5282 | 35.5% (35.3–35.7) | 9.5% (8.8–9.7) | 4.3% | 1.5% (1.3–1.6) | 1.7% (1.2–1.8) |
| 3 | 1956 | 26.3% (24.5–27.3) | 8.5% (8.0–9.3) | 3.8% | 0.1% (0.1–0.2) | 0.1% (0.0–0.2) |
| 4 or more | 665 | 18.2% (17.7–21.1) | 8.3% (7.5–8.9) | 2.1% | 0.2% (0.0–0.3) | 0.0% (0.0–0.2) |
| All | 11444 | 37.8% (37.2–38.2) | 7.5% (7.1–7.7) | 3.6% | 3.9% (3.6–4.1) | 5.3% (5.0–5.7) |

## Roots with a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3 | 66.7% (33.3–100.0) | 33.3% (0.0–33.3) | 33.3% | 0.0% (0.0–0.0) | 33.3% (0.0–33.3) |
| 2 | 2301 | 22.6% (22.1–23.8) | 5.8% (5.6–6.3) | 2.2% | 1.7% (1.5–2.0) | 2.1% (1.4–2.3) |
| 3 | 3386 | 16.4% (15.7–16.5) | 7.2% (6.7–7.8) | 2.2% | 0.2% (0.1–0.4) | 0.3% (0.1–0.4) |
| 4 or more | 3717 | 11.3% (11.3–11.7) | 8.6% (7.7–8.9) | 1.3% | 0.1% (0.0–0.1) | 0.1% (0.0–0.1) |
| All | 9407 | 16.1% (15.7–16.1) | 7.4% (7.3–7.5) | 1.8% | 0.5% (0.5–0.6) | 0.6% (0.5–0.7) |

## Writer errors

0 of 104255 calls threw.
