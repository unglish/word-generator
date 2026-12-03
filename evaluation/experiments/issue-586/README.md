# Revised medial closure spelling evidence for #586

[PR #590](https://github.com/unglish/word-generator/pull/590) changes English root spelling after selection. The baseline is `8ca7a91c308143a5c0e0354a414d1eff5ca5be7a` and the revised implementation is `fb9e3890b332d10cb5edec1f06df6cb765d9d7aa`. The archived [corpus analysis](corpus/review-context.md) reports the denominator, reviewed family joins and uncertainty behind the English proposals.

## Paired development results

The published protocol supplies four profiles, each with five development seeds and 10,000 continuous public-generator draws per seed. Every one of the 200,000 pairs kept the lexical root, realized syllables, IPA, root-selection and retry trace, structural events, and initial grapheme draws. All 199,598 words whose spellings stayed the same were also deeply equal as complete public objects including every trace field.

| Spelling | Screened positions | Before | After | New edits |
| --- | ---: | ---: | ---: | ---: |
| `ck` | 989 | 249 | 489 | 240 |
| `tch` | 398 | 0 | 130 | 130 |
| `dg` | 130 | 0 | 32 | 32 |

The independent trace screen requires a stressed, open root syllable with one vowel spelled with its configured letter (æ/a, ɛ/e, ɪ/i, ʌ/u, ɑ/o), followed by a singleton consonant onset and a vowel-owned vowel letter. It checks that the assembled word keeps the stressed vowel. The tense-follower guard allows only root-final /i:/ written `y` for the English `ck` and `tch` rules. For `dg`, the following written vowel run must be `e` or `eo` with an in-root consonant beyond it. Source and replacement spellings, other spellings at the position, and positions a quota, a previous roll, a budget or an attachment check would reject all count in this table. A letter with one recorded source unit was attributed to the phone of that unit. These figures measure coverage in the generator. The dictionary proposal rates are conditioned on recognized alternatives and reviewed joins.

| Development profile | Draws | Identical complete words and traces | Changed words |
| --- | ---: | ---: | ---: |
| lexicon-default | 50,000 | 49,844 | 156 |
| lexicon-bare | 50,000 | 49,843 | 157 |
| monosyllables-bare | 50,000 | 50,000 | 0 |
| text-default | 50,000 | 49,911 | 89 |

All 402 changed words gained exactly one letter. Of those, 103 had affixes. A second replay of every changed pair checked the written root and its precise edit, ownership of every replacement letter, orthography ownership outside the edit, retained suffix and prefix parts, spelling after attachment, syllable-break count, the unchanged letter-length score, and the before/after spelling budgets of both the root and the finished word. Tracing on and off returned the same public word. Every changed onset's original doubling record had no probability roll. All 50,000 forced monosyllables and their traces matched.

| Before | After | IPA | Profile | Seed | Zero-based draw |
| --- | --- | --- | --- | ---: | ---: |
| bacage | backage | ˈbæ.kʰədʒ | lexicon-default | 69212153 | 631 |
| hachers | hatchers | ˈhæ.tʃɚz | lexicon-default | 101601885 | 1695 |
| pujers | pudgers | ˈpʰʌ.dʒɚz | lexicon-default | 2089697863 | 3311 |

The [changed pairs](changed-pairs.json.gz) contain all changed draws. [Paired results](paired-results.json) includes counts by profile, sound and spelling, unchanged controls, and SHA-256 digests of each stream's keys and spellings. [Ownership verification](ownership.json) gives separate counts for `c` and `k` becoming `ck`, and for `g` and `j` becoming `dg`. The replay measures spelling changes and sound and trace stability.

## Review revision

The first published candidate had 492 spelling changes over the same baseline. Of those, 389 have the same revised spelling, 103 return to the baseline spelling, and 0 still change with a different spelling. The revised implementation also changes 13 words that the first candidate left unchanged. [Matched draw comparison](review-difference.json)

Both goldens were regenerated in memory and matched their respective committed fixture bytes at each revision. Across four cases of 40 words per engine, the legacy fixture matched the baseline. In the fitted fixture, bare-lexicon seed 4, draw 19 changed *bachat* to *batchat* with the same /ˈbæ.tʃət/. All recorded per-stage draw totals matched. [Golden replay](goldens.json)

## Reproduce

Use clean checkouts of the two revisions above. Install the repository's Node dependencies and run from the candidate checkout with Python 3 and Node. Set `packet` to this evidence directory, `baseline` and `candidate` to the checkouts, and `out` to an empty scratch directory.

```sh
python3 "$packet/replay.py" "$baseline" "$candidate" "$out" --jobs 4
git show 137a1567aa9e524a4d111b95e069f94f0dc14bd7:evaluation/experiments/issue-586/changed-pairs.json.gz > "$out/original-changes.json.gz"
python3 "$packet/review-difference.py" "$out/original-changes.json.gz" "$out/results/changed-pairs.json.gz" "$out/results/review-difference.json"
python3 "$packet/source-manifest.py" "$candidate" "8ca7a91c308143a5c0e0354a414d1eff5ca5be7a" "$baseline" "fb9e3890b332d10cb5edec1f06df6cb765d9d7aa" "$candidate" "$out/results/source-manifest.json"
```

The [source manifest](source-manifest.json) records the two immutable tree IDs, package files, generator sources, supporting data, protocol, and respective file digests. The profile check requires a full protocol-sized capture. Each changed word is replayable independently from its recorded stream key.

## Standard quality comparison

The [development quality report](quality-comparison.md) compares the clean merge base and the clean revised commit. Default-lexicon spelling-trigram divergence fell from 0.139943 to 0.139689 bits. The full report includes the other three profiles and the per-stream ranges. [Machine-readable comparison](quality-comparison.json.gz)
