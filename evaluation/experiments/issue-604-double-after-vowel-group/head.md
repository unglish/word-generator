# #604 W5: doubling after a vowel group, and ck after a long vowel (trigram only)

Branch `feat/604-double-after-vowel-group`, on `f2149f57`:
- `fbe111a9`: mark a letter that continues its pair in the letter histories
- `e38b7f3e`: give ck no chance after anything but a short vowel letter (taken from config `hardLetters` with `onlyAfterShortVowel`)

`npm run check` passed at e38b7f3e (see check.log).

## Held-out exact match (W2 scorer, family split, 5 replicates)
| main f2149f57 | marks fbe111a9 | marks + ck e38b7f3e |
| ---: | ---: | ---: |
| 41.87% | 41.96% | 41.98% |

## Speed (trigram, 16k words, best of 3)
main 0.413–0.418 ms/word; e38b7f3e 0.420–0.426 ms/word (about +2%). Letter-level derivation at build time goes from 6.9 to 9.7 ms.

## Hashes over seeds 2,604,000–2,607,999 (output / trace weights)
- legacy 849eed38915e0392 / e90174bf63f4df43: identical at all three commits
- bigram 76d9176a5af5e005 / cb744a8d776f263c: identical
- control f573dbf7b34c1a5b / cc61c7bb1b1ec104: identical
- trigram: main bc6b12f4a6e285db / ed238d19222c6745 → fbe111a9 08e3d475f06ba9d8 / 44fd307628ff79f0 → e38b7f3e 66e9572d5ee820f6 / f489c2d8b691360e

## Rule report rows (16,000 words, seed 7,604,000)

