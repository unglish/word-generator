# Window counts by right-vowel position

The fitter scans the audited flat pronunciations of 20,851 distinct stems, representing 42,670 retained surface observations. For each consecutive pair of vowels, it counts the left vowel, all intervening consonants (including none) and the right vowel. Each retained surface contributes one vote. The surface-weighted counts use the frozen E2 sound identities, including AH0 → /ə/, AH1/AH2 → /ʌ/ and ER0/ER1/ER2 → /ɚ/. [Fitter](../../corpus/build-sound-first-data.ts) · [Pinned source](https://github.com/unglish/word-generator/blob/archive/pr-568/evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz)

| Which window | Weighted observations | Distinct sound sequences | Left vowel × consonant-count contexts |
| --- | ---: | ---: | ---: |
| Two-vowel root | 15,644 | 4,421 | 72 |
| Three or more, right vowel internal | 23,863 | 3,653 | 66 |
| Three or more, right vowel final | 15,404 | 1,793 | 58 |
| All | 54,911 | 6,992 | 77 |

For a root of three or more vowels, the last window supplies a final observation and every preceding window supplies an internal observation. The fitter learns the 65-entry audited onset inventory from initial consonants, one vote per distinct audited stem. All 6,992 pooled weights and their ordering reproduce the published pooled bundle byte for byte. Its SHA-256 is `688ceb2653287f7d8bbef453670d0121bb2de8356e298eeaa018ae1ee80b37a6`. The separate positional file is 109,027 bytes with SHA-256 `9401382e94c3bccaf01bfd3e6d91484dfa269461f928c7f8f5b98f14b65ea76f`. [Verified totals](position-fit.json)

Some contexts have little positional evidence. For three or more nuclei the draw interpolates the observed positional distribution with the original pooled distribution among legal options in the sampling context. With N positional observations covering T distinct outcomes, their relative weights are N and T (Witten–Bell interpolation). With zero observations the existing pooled distribution applies. Disyllables use the original weights directly. [Sampler](../../../src/core/engines/sound-first-windows.ts)

## Reproduction

From a checkout with installed dependencies and the `archive/pr-568` tag, run the commands below. Set `packet` to this archive's evidence directory. The fitter writes both tables next to the given pooled output. The independent verifier reads the pinned source directly and visits the phones from right to left. It checks every window's pooled, internal and final count, every onset, and the byte hash of the original pooled file.

```sh
first=$(mktemp -d)
second=$(mktemp -d)
node --import tsx evaluation/corpus/build-sound-first-data.ts --out "$first/sound-first-v1.json"
node --import tsx evaluation/corpus/build-sound-first-data.ts --out "$second/sound-first-v1.json"
diff -rq "$first" "$second"
cmp "$first/sound-first-v1.json" src/core/engines/data/sound-first-v1.json
cmp "$first/sound-first-positions-v1.json" src/core/engines/data/sound-first-positions-v1.json
python3 "$packet/verify-position-fit.py" --bundle-dir "$first"
```
