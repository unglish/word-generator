# PR #590 development evidence

The English writer can mark a preceding stressed short vowel with ck, tch or dg after it chooses the root. This revision fits ck and tch to following vowel letters, preserves ordinary doubling decisions when a caller adds a closure rule, and identifies the sound that supplied a closure's letters in the serialized trace. The baseline is `8ca7a91c308143a5c0e0354a414d1eff5ca5be7a` and the candidate is `6b499f168d13342fab7c09a2db5100fb1598bb19`. [Implementation](https://github.com/unglish/word-generator/pull/590)

## Paired public output

Each of four profiles contributed five development streams of 10,000 words. The same inputs produced the same selected roots, retry accounting, lexical and surface phones, IPA, original grapheme decisions and structural events in all 200,000 draws. All 199,739 unchanged words matched as complete public objects, including every trace field. Each of the 261 changed words gained one letter. Of these, 66 had affixes.

| Closure | Screened positions | Baseline | Candidate | New spellings |
| --- | ---: | ---: | ---: | ---: |
| ck | 817 | 210 | 343 | 133 |
| tch | 185 | 0 | 96 | 96 |
| dg | 130 | 0 | 32 | 32 |

The coverage table includes all selected spellings at structurally eligible positions. The independent reference fit counts recognizable alternatives only. Both include positions where an earlier decision, the word's quota, a length constraint or attachment can prevent a new proposal. The screen checks complete vowel-letter groups and the root-final y exception. [Calibration by following vowel](corpus/followers/README.md)

| Development profile | Draws | Identical complete public words | Changed spellings |
| --- | ---: | ---: | ---: |
| lexicon-default | 50,000 | 49,897 | 103 |
| lexicon-bare | 50,000 | 49,903 | 97 |
| monosyllables-bare | 50,000 | 50,000 | 0 |
| text-default | 50,000 | 49,939 | 61 |

Retry traces and pronunciation matched for the changed words as well. Replaying every changed key with and without tracing verified the spelling budgets for root and assembled word, letter-length score, sibling letter ownership, location of the new spelling, final affix parts, hyphenation, selection identity and absence of a prior doubling roll. A closure's rewrite cells identified the exact intact selection that supplied them. The legacy and fitted golden fixtures and all their stage draw counts matched main. [Verification counts](ownership.json) · [Golden replay](goldens.json)

| Before | After | IPA | Profile | Seed | Draw (zero-based) |
| --- | --- | --- | --- | ---: | ---: |
| bacage | backage | ˈbæ.kʰədʒ | lexicon-default | 69212153 | 631 |
| clechy | cletchy | ˈkʰlɛ.tʃi: | lexicon-default | 101601885 | 8898 |
| pujers | pudgers | ˈpʰʌ.dʒɚz | lexicon-default | 2089697863 | 3311 |

The preceding published calibration at fb9e3890 changed 402 words against main. Of these, 201 retain the same revised spelling, 201 return to the baseline and 0 change differently. This revision also changes 60 words that fb9e3890 left alone. [Matched draw comparison](review-difference.json)

The full protocol has separate measures for spelling patterns, phoneme patterns, root lengths and other properties. Reader preference was not measured. [Standard quality comparison](quality-comparison.md) · [Machine-readable comparison](quality-comparison.json.gz)

## Reproduce

Use clean checkouts of the commits above, their Node dependencies, and Python 3. Run from the candidate checkout. Set `packet` to this directory, `baseline` and `candidate` to the checkouts, and `out` to a fresh scratch directory.

```sh
python3 "$packet/replay.py" "$baseline" "$candidate" "$out" --jobs 4
git show archive/pr-590-v2:evaluation/experiments/issue-586/changed-pairs.json.gz > "$out/previous-changes.json.gz"
python3 "$packet/review-difference.py" "$out/previous-changes.json.gz" "$out/results/changed-pairs.json.gz" "$out/results/review-difference.json"
python3 "$packet/source-manifest.py" "$candidate" "8ca7a91c308143a5c0e0354a414d1eff5ca5be7a" "$baseline" "6b499f168d13342fab7c09a2db5100fb1598bb19" "$candidate" "$out/results/source-manifest.json"
```

[Source manifest](source-manifest.json) · [Full paired results](paired-results.json) · [All changed pairs](changed-pairs.json.gz)
