# E2 vowel-neighbor fitting packet (#555 / PR #574)

Experimental assumption unchanged (X5b option C): vowel-neighbor tables; `ER`→`/ɚ/`;
keep `AH`; audited-min3 when syllables required; shipping letter filter kept.

## Review follow-up fixes

1. **Held-out grading.** Every method is scored on the same event population.
   Raw MLE zero-probability cells set `meanNats` to `"Infinity"` and report
   `coverage` / `finiteMeanNats`. Diversity and rare-tail come from each
   method's fitted predictive distribution.
2. **Folds.** Train/dev/held-out group by stressed CMU pronunciation. The old
   spelling-keyed split leaked 78 of 2,070 held-out stems into training
   pronunciations; the new split leaks 0.

## Reproducibility

| Artifact | SHA-256 |
| --- | --- |
| mapped-roots.jsonl (archive/pr-568) | `11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308` |
| counts-surface.json | `26250b52492d0f6cf14920db98ff6d8e6552438c971b3c5f825ad00a690fc306` |
| counts-distinct.json | `b7de43b019ebaf2aad9e01e7364cdb8a50a9d2189f6dc939c5681a45433a0618` |
| letter-filter-results.json | `e98690844eff006d53c03ab43afa930fef815e4f5127c753c30a600b42721063` |

Count tables are unchanged from the first E2 run (byte-identical surface/distinct digests).

## X4 estimation


### full-reference
Roots 20851; pronunciations 20399; folds {'train': 16697, 'dev': 2061, 'heldOut': 2093}.
Spelling-keyed leak (diagnostic): 78 / 2070; pronunciation-keyed leaks: 0.

#### vowelNext
Selected α: add-alpha=0.5, class-backoff=64
| method | events | coverage | zero-prob | mean nats | finite mean | eff. support | rare-tail mass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| raw | 9762 | 0.9959 | 40 | ∞ | 2.2121 | 9.018 | 0.0665 |
| add-alpha | 9762 | 1.0000 | 0 | 2.2418 | 2.2418 | 13.377 | 0.1404 |
| class-backoff | 9762 | 1.0000 | 0 | 2.2419 | 2.2419 | 11.043 | 0.1413 |

#### previousVowel
Selected α: add-alpha=0.5, class-backoff=64
| method | events | coverage | zero-prob | mean nats | finite mean | eff. support | rare-tail mass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| raw | 9762 | 0.9965 | 34 | ∞ | 1.8461 | 5.861 | 0.1612 |
| add-alpha | 9762 | 1.0000 | 0 | 1.8628 | 1.8628 | 8.461 | 0.2060 |
| class-backoff | 9762 | 1.0000 | 0 | 1.8697 | 1.8697 | 7.782 | 0.2328 |

### subsample-16000
Roots 16000; pronunciations 15737; folds {'train': 12823, 'dev': 1562, 'heldOut': 1615}.
Spelling-keyed leak (diagnostic): 42 / 1605; pronunciation-keyed leaks: 0.

#### vowelNext
Selected α: add-alpha=0.5, class-backoff=32
| method | events | coverage | zero-prob | mean nats | finite mean | eff. support | rare-tail mass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| raw | 7450 | 0.9932 | 51 | ∞ | 2.2293 | 8.850 | 0.0764 |
| add-alpha | 7450 | 1.0000 | 0 | 2.2736 | 2.2736 | 14.023 | 0.1651 |
| class-backoff | 7450 | 1.0000 | 0 | 2.2721 | 2.2721 | 10.615 | 0.1406 |

#### previousVowel
Selected α: add-alpha=1, class-backoff=64
| method | events | coverage | zero-prob | mean nats | finite mean | eff. support | rare-tail mass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| raw | 7450 | 0.9942 | 43 | ∞ | 1.8447 | 5.759 | 0.1773 |
| add-alpha | 7450 | 1.0000 | 0 | 1.8762 | 1.8762 | 9.385 | 0.2537 |
| class-backoff | 7450 | 1.0000 | 0 | 1.8831 | 1.8831 | 7.849 | 0.2545 |

## Reproduce

```sh
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz | gunzip > /tmp/mapped-roots.jsonl
node --import tsx evaluation/corpus/fit-cli.ts --mapped-roots /tmp/mapped-roots.jsonl --out /tmp/e2-fit
```

