# Writer real-word score

- **Version.** `writer-real-word-score-v1` at revision `3301c352a1102f1db0f084040287d5c136f82f84`.
- **Writer.** `fitted-context-free`, built from `englishConfig` through the writer seam by `createRootSpeller` in `evaluation/corpus/real-word-writer.ts`. Each root is spelled as a bare lexical root, without root selection, medial onset doubling, gap spellings, affixes or the root rime check.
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
| 1 | 3544 | 19.0% (18.7–19.6) | 23.3% (22.7–24.2) | 2.7% | 11.7% (11.0–11.9) | 20.6% (18.8–21.3) |
| 2 | 7583 | 5.9% (5.7–6.3) | 30.7% (30.4–30.8) | 3.7% | 1.1% (1.0–1.3) | 1.4% (1.3–1.7) |
| 3 | 5342 | 2.2% (1.7–2.5) | 35.5% (34.5–36.1) | 2.8% | 0.1% (0.0–0.1) | 0.1% (0.0–0.1) |
| 4 or more | 4382 | 0.8% (0.7–1.0) | 40.3% (39.5–41.2) | 1.4% | 0.0% (0.0–0.0) | 0.0% (0.0–0.0) |
| All | 20851 | 6.1% (5.9–6.4) | 32.6% (32.5–32.9) | 2.8% | 2.4% (2.3–2.5) | 4.0% (3.7–4.2) |

## Roots without a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3541 | 19.0% (18.7–19.6) | 23.2% (22.7–24.3) | 2.6% | 11.7% (11.0–11.8) | 20.6% (18.8–21.3) |
| 2 | 5282 | 6.7% (6.5–7.3) | 32.8% (32.0–33.1) | 4.3% | 1.2% (1.0–1.3) | 1.3% (1.1–1.6) |
| 3 | 1956 | 3.4% (2.8–4.2) | 37.9% (37.2–38.9) | 3.8% | 0.1% (0.0–0.1) | 0.1% (0.0–0.2) |
| 4 or more | 665 | 2.0% (1.5–3.0) | 42.7% (38.3–43.3) | 2.1% | 0.0% (0.0–0.2) | 0.0% (0.0–0.0) |
| All | 11444 | 9.6% (9.4–10.1) | 31.1% (31.0–31.5) | 3.6% | 4.2% (3.9–4.2) | 6.9% (6.4–7.3) |

## Roots with a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3 | 33.3% (33.3–33.3) | 33.3% (0.0–33.3) | 33.3% | 33.3% (0.0–66.7) | 66.7% (66.7–66.7) |
| 2 | 2301 | 4.1% (3.7–4.2) | 25.9% (25.1–26.7) | 2.2% | 1.1% (1.0–1.1) | 1.6% (1.3–2.0) |
| 3 | 3386 | 1.4% (1.1–1.6) | 34.4% (33.0–34.9) | 2.2% | 0.1% (0.0–0.1) | 0.0% (0.0–0.1) |
| 4 or more | 3717 | 0.6% (0.5–0.7) | 40.4% (39.3–40.9) | 1.3% | 0.0% (0.0–0.1) | 0.0% (0.0–0.0) |
| All | 9407 | 1.7% (1.6–1.8) | 34.5% (34.1–35.1) | 1.8% | 0.3% (0.3–0.3) | 0.4% (0.4–0.5) |

## Writer errors

0 of 104255 calls threw.
