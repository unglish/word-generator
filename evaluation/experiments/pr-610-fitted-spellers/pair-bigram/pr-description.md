feat(write): add a pair bigram writer that samples whole roots (#604 W4)

## Why
The context-free control writer (`fitted-context-free`) picks each letter group with no regard to its neighbours or its place in the word, so it writes `ck` at the start of a root, a silent-e group in the middle, `q` without `u` and `c` for /s/ before the wrong letter. This adds the first fitted writer that reads context, as a third writer behind the seam, for the maintainer to judge by reading. English's default writer stays `legacy`; its output does not change.

## What changed
- `fitted-pair-bigram` reads each aligned dictionary root as a chain of pairs (letters with the one or two sounds they spell) between a start and an end mark, and learns how often each pair follows the one before it. Unseen sequences back off to the context-free rates with Witten-Bell smoothing.
- It spells a whole root at once: a backward pass sums every way to finish the root from each pair, then a forward pass draws each pair with those sums, so an early letter never strands a later sound. It draws only from `input.rand`.
- `npm run fit:writer-tables` now writes both tables from one aligner run. The control's table is byte-identical; the new one is 41 KB in the repository (15 KB gzipped) and byte-identical across runs.
- The control and the new writer share phone order, base-spelling appends and trace records (`fitted-spelling.ts`). The control's output is unchanged.

## Scope
Non-default writer, its table, its fitting, tests and docs (`docs/fitted-writer.md`). No change to the seam contract in `registry.ts`.

## Tradeoffs
- 5,000 fixed roots, legacy / control / bigram: silent-e group inside a root 26 / 704 / 215; `c` for /s/ before the wrong letter 64 / 126 / 3; doubled consonant at the start 0 / 135 / 0; `q` without `u` 0 / 47 / 0; root-initial `ck` 0 / 37 / 0; /ʃ/ as `ti`, `ci` or `si` 34 / 267 / 220 (only 2 of the bigram's 220 are not before a vowel letter, as in `-tion`); `ch` for /k/ 34 / 46 / 74.
- Real-word exact match: legacy 15.2%, control 6.1%, bigram 27.9% in sample and 25.7% with each fold held out of its table (the aligner is still fitted on every fold). Writer-rare: 17.1% / 32.5% / 7.4% (7.8% held out).
- Still wrong, by reading: vowel letters that read as another vowel (`herd` for /hi:rd/, `arine` for /ɛ.raɪn/), `ch` for /k/ (`chetray`), /tʃ/ as `t`/`ti`/`cc` outside `-ture` (`firtun`, `crucc`), `c` closing a one-syllable root (`snic`), and rare dictionary pairs (`pn`, letter-name spans).
- A pair trigram, tried in scratch, reads about the same but scores much higher held out (46.9% exact, 3.8% writer-rare); its table is about four times larger.
- The writer is about 1.7 times legacy's cost per root (30 against 18 µs); whole words 96 against 85 µs.

## Blast Radius
Only configs that name `fitted-pair-bigram`. 20,000 generated roots and 20,000 words: zero throws. Backoff on 1.7% of draws, the /ɜ/ fallback on 53 roots.

## Verification
- `npm run check` at 4150930f on a clean cloud VM: passed (lint, typecheck, models, all suites). `npm run build` passed; the built table is 55 KB in `dist` (tsc pretty-prints JSON), 16.6 KB gzipped.
- Tests: determinism by seed, the seam contract over 300 seeds, sampling against a hand-computed table, fallback; the table fitter; `golden-output.test.ts` holds English byte-identical.
- Evidence (packets, classes, scores, held-out, probes) lives outside the repository; to be kept in an `archive/pr-<number>` tag. Counts come from each spelling's base-spelling units through `writeRoot`, the data `WordTrace.baseSpelling` records.

<details><summary>New roots, first 20 of 48 (seeds 704000 + 25·i, roots held fixed)</summary>

| # | Seed | Sounds | legacy | control | pair bigram |
| ---: | ---: | --- | --- | --- | --- |
| 1 | 704000 | /ˈpæ.ˌgræp/ | pagrap | pagrap | pagrap |
| 2 | 704025 | /ˈhɛd.vɚ/ | hedvur | heddver | headver |
| 3 | 704050 | /ˌpɔ.ˈri:.vɚd/ | poreevord | poreevird | poreavird |
| 4 | 704075 | /ˈtrɛ.ʃən/ | treshan | tretiern | tression |
| 5 | 704100 | /ˈmɑrk/ | mark | morc | mark |
| 6 | 704125 | /ˈgaʊs/ | gous | gouce | gouse |
| 7 | 704150 | /ˈdɛl.ˌwɑn/ | delwan | delwon | dealwon |
| 8 | 704175 | /ˈvɚk/ | verk | vorc | vork |
| 9 | 704200 | /ˈkæ.dɚ/ | cador | cador | cader |
| 10 | 704225 | /ˈfɚ.tʃən/ | furchan | farchen | firtun |
| 11 | 704250 | /ˈɔrn.tʃɚ/ | ornchur | arnter | ornture |
| 12 | 704275 | /ˈləʊm.bəl/ | lomebal | lombal | lomble |
| 13 | 704300 | /ˈhɔ.spɑ.ˌgəʊz/ | hospagoas | hospogos | hospogose |
| 14 | 704325 | /ˈlɛ.ˌri:n/ | lerene | laryn | learine |
| 15 | 704350 | /ˈdrɪ.li:d/ | drilede | driled | drilled |
| 16 | 704375 | /ˈpreɪm/ | prame | pram | prame |
| 17 | 704400 | /fʊ.mə.ˈpli:d.hənd/ | fumipleedhand | fumaplidhond | fummappleedhand |
| 18 | 704425 | /ˈhæ.fən.ˌveɪndʒ/ | hafinvainge | hafanvange | halfenvainge |
| 19 | 704450 | /ˈkraɪ.tɚn/ | crituren | critteyrn | crighterrn |
| 20 | 704475 | /ˈkɪ.grɛn/ | chigren | ccigran | chigren |
</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)
