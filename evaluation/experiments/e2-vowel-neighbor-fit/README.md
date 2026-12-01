# E2 vowel-neighbor fitting packet (#555)

Experimental assumption: vowel-neighbor tables; `ER`→`/ɚ/`; keep `AH` convention;
audited-min3 only where syllables are required; shipping letter filter kept.
No maintainer X5b decision was recorded on #555; see `assumption.json` and
`docs/e2-vowel-neighbor-fitting.md`.

## Reproducibility

| Artifact | SHA-256 |
| --- | --- |
| mapped-roots.jsonl (archive/pr-568) | `11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308` |
| counts-surface.json (two runs) | `26250b52492d0f6cf14920db98ff6d8e6552438c971b3c5f825ad00a690fc306` |
| counts-distinct.json (two runs) | `b7de43b019ebaf2aad9e01e7364cdb8a50a9d2189f6dc939c5681a45433a0618` |
| letter-filter-results.json (two runs) | `e98690844eff006d53c03ab43afa930fef815e4f5127c753c30a600b42721063` |

Frozen #304 onset/rime model rebuilt from the pinned CMU dict:
digest `98d71552d9419d465977520c1101480a1f1ebfa968fb7e3b89eefea30e031878`, 3,076 constituent cells.

## Reconciliation

```json
{
  "e1aNativePairs": {
    "retained": {
      "distinctStems": 20851,
      "surfaceObservations": 42670
    },
    "pairTotals": {
      "stemWeightedOccurrences": 116157,
      "surfaceWeightedOccurrences": 212430
    }
  },
  "syllableSlots": {
    "onset": 97581,
    "withheldOnset": 0,
    "rime": 97581,
    "withheldRime": 0,
    "policy": "audited-min3"
  },
  "neighborEvents": {
    "vowelNext": 97581,
    "previousVowel": 97581,
    "interlude": 54911,
    "phonemes": 255100
  }
}
```

Neighbor event totals match X5b option C (97,581 V→next / previous→V; 54,911 interludes).
Native pairs match the E1a audited census. With ER→ɚ, withheld onset/rime mass is 0.

## Estimation (held-out)

Fold seed `e2-vowel-neighbor-v1`; sizes train/dev/heldOut = {'train': 16748, 'dev': 2033, 'heldOut': 2070}.


### vowelNext
Selected α: add-alpha=0.5, class-backoff=32
| method | mean nats | unseen events | events |
| --- | ---: | ---: | ---: |
| raw | 2.2116 | 47 | 9728 |
| add-alpha | 2.2423 | 47 | 9775 |
| class-backoff | 2.2395 | 47 | 9775 |

### previousVowel
Selected α: add-alpha=0.5, class-backoff=64
| method | mean nats | unseen events | events |
| --- | ---: | ---: | ---: |
| raw | 1.8559 | 82 | 9693 |
| add-alpha | 1.8910 | 82 | 9775 |
| class-backoff | 1.8925 | 82 | 9775 |

## Letter-length filter (shipping filter kept)

Development seeds only; 10,000 words × 5. Paired filter-on vs filter-off.


- Identical output: 35996 / 50000 (72.0%); same CV shape 49438

| table | filtered vs unfiltered | filtered vs CMU | unfiltered vs CMU | filter closer (seeds) |
| --- | ---: | ---: | ---: | ---: |
| phonemes | 0.017 | 0.064 | 0.070 | 5/5 |
| vowelNext | 0.065 | 0.405 | 0.416 | 5/5 |
| previousVowel | 0.050 | 0.355 | 0.361 | 5/5 |
| interlude | 0.148 | 0.726 | 0.723 | 1/5 |

## Reproduce

```sh
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz | gunzip > /tmp/mapped-roots.jsonl
node --import tsx evaluation/corpus/fit-cli.ts --mapped-roots /tmp/mapped-roots.jsonl --out /tmp/e2-fit
node --import tsx evaluation/corpus/fit-letter-filter.ts --mapped-roots /tmp/mapped-roots.jsonl --out /tmp/e2-letter.json
```

