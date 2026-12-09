# Writer real-word score

- **Version.** `writer-real-word-score-v1` at revision `c6dc460240a437c38b2fd6c178edc4d9a5ed3d1f`.
- **Writer.** `fitted-pair-trigram`, built from `englishConfig` through the writer seam by `createRootSpeller` in `evaluation/corpus/real-word-writer.ts`. Each root is spelled as a bare lexical root, without root selection, medial onset doubling, gap spellings, affixes or the root rime check.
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
| 1 | 3544 | 73.2% (72.6–73.8) | 2.0% (1.9–2.3) | 2.7% | 9.9% (9.5–10.0) | 12.4% (12.2–12.8) |
| 2 | 7583 | 69.3% (68.7–69.6) | 3.8% (3.7–3.9) | 3.7% | 1.8% (1.7–1.9) | 2.0% (2.0–2.3) |
| 3 | 5342 | 61.8% (60.6–62.1) | 2.8% (2.7–2.9) | 2.8% | 0.4% (0.3–0.5) | 0.6% (0.5–0.7) |
| 4 or more | 4382 | 57.6% (57.3–58.5) | 1.8% (1.5–1.9) | 1.4% | 0.2% (0.1–0.2) | 0.2% (0.2–0.3) |
| All | 20851 | 65.6% (65.1–66.0) | 2.8% (2.8–2.8) | 2.8% | 2.5% (2.4–2.6) | 3.1% (3.0–3.2) |

## Roots without a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3541 | 73.2% (72.6–73.8) | 2.0% (1.9–2.3) | 2.6% | 9.9% (9.5–10.1) | 12.4% (12.3–12.8) |
| 2 | 5282 | 75.0% (74.2–75.5) | 4.4% (4.3–4.5) | 4.3% | 1.5% (1.4–1.6) | 1.6% (1.5–1.9) |
| 3 | 1956 | 73.4% (72.7–74.2) | 4.0% (3.6–4.0) | 3.8% | 0.2% (0.1–0.2) | 0.2% (0.2–0.3) |
| 4 or more | 665 | 71.6% (71.0–72.0) | 2.4% (2.4–2.7) | 2.1% | 0.0% (0.0–0.2) | 0.2% (0.2–0.3) |
| All | 11444 | 74.0% (73.3–74.5) | 3.5% (3.4–3.5) | 3.6% | 3.8% (3.7–3.9) | 4.6% (4.6–4.8) |

## Roots with a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3 | 66.7% (33.3–66.7) | 33.3% (0.0–33.3) | 33.3% | 0.0% (0.0–0.0) | 0.0% (0.0–0.0) |
| 2 | 2301 | 56.1% (55.2–57.8) | 2.4% (2.1–2.7) | 2.2% | 2.6% (2.2–2.8) | 3.1% (2.9–3.3) |
| 3 | 3386 | 54.9% (53.6–55.6) | 2.2% (2.0–2.3) | 2.2% | 0.6% (0.4–0.6) | 0.8% (0.6–1.0) |
| 4 or more | 3717 | 55.2% (54.6–56.1) | 1.7% (1.3–1.7) | 1.3% | 0.2% (0.1–0.2) | 0.2% (0.2–0.3) |
| All | 9407 | 55.4% (54.4–55.9) | 2.0% (1.9–2.1) | 1.8% | 0.9% (0.8–1.0) | 1.1% (1.0–1.2) |

## Writer errors

0 of 104255 calls threw.
