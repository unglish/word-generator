# Writer real-word score

- **Version.** `writer-real-word-score-v1` at revision `7e9c03fdd813accd705f7db1c7ce62bc28a909ae`.
- **Writer.** `legacy`, built from `englishConfig` through the writer seam by `createRootSpeller` in `evaluation/corpus/real-word-writer.ts`. Each root is spelled as a bare lexical root, without root selection, medial onset doubling, gap spellings, affixes or the root rime check.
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
| 1 | 3544 | 42.2% (41.7–42.7) | 4.3% (4.0–4.6) | 2.7% | 12.0% (11.5–12.7) | 19.2% (18.7–20.4) |
| 2 | 7583 | 17.1% (16.5–17.3) | 13.6% (13.3–13.9) | 3.7% | 1.3% (1.2–1.3) | 3.7% (3.5–4.1) |
| 3 | 5342 | 6.0% (5.9–6.4) | 19.7% (19.2–19.7) | 2.8% | 0.1% (0.1–0.2) | 0.3% (0.1–0.4) |
| 4 or more | 4382 | 1.5% (1.4–1.7) | 30.7% (30.7–31.0) | 1.4% | 0.0% (0.0–0.0) | 0.0% (0.0–0.1) |
| All | 20851 | 15.2% (15.1–15.5) | 17.1% (17.0–17.4) | 2.8% | 2.5% (2.5–2.7) | 4.8% (4.6–4.9) |

## Roots without a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3541 | 42.2% (41.7–42.6) | 4.3% (4.0–4.6) | 2.6% | 12.0% (11.5–12.7) | 19.2% (18.6–20.4) |
| 2 | 5282 | 19.8% (19.2–20.3) | 15.2% (14.8–15.4) | 4.3% | 1.2% (1.1–1.2) | 3.0% (2.8–3.4) |
| 3 | 1956 | 9.2% (9.1–9.5) | 20.1% (19.9–20.8) | 3.8% | 0.1% (0.1–0.3) | 0.1% (0.0–0.2) |
| 4 or more | 665 | 4.5% (3.9–5.1) | 27.5% (26.0–28.4) | 2.1% | 0.0% (0.0–0.0) | 0.0% (0.0–0.0) |
| All | 11444 | 23.9% (23.8–24.3) | 13.4% (13.2–13.5) | 3.6% | 4.2% (4.2–4.5) | 7.5% (7.1–7.6) |

## Roots with a reduced vowel (/ə/)

| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word | Duplicate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3 | 66.7% (33.3–66.7) | 33.3% (0.0–33.3) | 33.3% | 0.0% (0.0–33.3) | 66.7% (33.3–66.7) |
| 2 | 2301 | 10.7% (10.3–11.4) | 9.9% (9.6–10.7) | 2.2% | 1.5% (1.3–1.7) | 5.3% (5.0–5.7) |
| 3 | 3386 | 4.2% (3.9–4.6) | 19.2% (18.7–19.4) | 2.2% | 0.1% (0.1–0.2) | 0.5% (0.2–0.7) |
| 4 or more | 3717 | 1.0% (0.9–1.2) | 31.3% (31.1–31.8) | 1.3% | 0.0% (0.0–0.0) | 0.1% (0.1–0.1) |
| All | 9407 | 4.5% (4.4–4.9) | 21.8% (21.4–22.0) | 1.8% | 0.4% (0.4–0.5) | 1.5% (1.5–1.6) |

## Writer errors

10 of 104255 calls threw.
- `paperboy`, replicate 0: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `ratatouille`, replicate 0: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `paperboy`, replicate 1: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `ratatouille`, replicate 1: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `paperboy`, replicate 2: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `ratatouille`, replicate 2: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `paperboy`, replicate 3: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `ratatouille`, replicate 3: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `paperboy`, replicate 4: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
- `ratatouille`, replicate 4: No legal grapheme for /j/ at segment 6 (coda, syllable 2; no-positional-candidates)
