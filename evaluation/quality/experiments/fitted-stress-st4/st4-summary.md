# PR 1 (#640 ST4 + #621) Measurement Summary

## 50,000 roots (seeds 4,000,000..4,049,999)

| Metric | Dictionary | BASE (39c21297) | HEAD (ST4) |
| --- | ---: | ---: | ---: |
| mono/stressed Rime TV | — | 30.80% | 16.00% |
| initial/stressed Rime TV | — | 17.47% | 9.08% |
| initial/unstressed Rime TV | — | 13.43% | 8.48% |
| medial/stressed Rime TV | — | 22.13% | 6.83% |
| medial/unstressed Rime TV | — | 7.58% | 3.29% |
| final/stressed Rime TV | — | 30.84% | 15.03% |
| final/unstressed Rime TV | — | 22.76% | 9.78% |
| medial/stressed Open % | 78.61% | 68.96% | 74.42% |
| medial/unstressed Open % | 92.42% | 88.20% | 89.97% |
| Stress 2-syl TV | — | 1.78% | 2.52% |
| Stress 3-syl TV | — | 5.83% | 5.62% |
| Stress 4-syl TV | — | 4.18% | 3.87% |
| Unstressed reduced share | 77.09% | 78.89% | 78.12% |
| Novel pairs (seg / any) | — | 0.81% / 2.08% | 0.34% / 1.01% |
| Novel sequences (seg / any) | — | 28.54% / 39.88% | 26.89% / 36.61% |

## 20,000 traced words (seeds 3,000,000..3,019,999, morphology: true)

- BASE any repair: 1983 (9.92%); RSN mono=0, poly=0
- HEAD any repair: 524 (2.62%); RSN mono=0, poly=0
- #621 vowel-blind audit reachability across (pos,stress,onset,vowel) space: 115 / 1564 reachable (mono:P|onset=j|vowel=ə, mono:P|onset=w|vowel=ə, mono:P|onset=l|vowel=ə, mono:P|onset=r|vowel=ə, mono:P|onset=m|vowel=ə, mono:P|onset=n|vowel=ə, mono:P|onset=f|vowel=ə, mono:P|onset=θ|vowel=ə, mono:P|onset=h|vowel=ə, mono:P|onset=v|vowel=ə); runtime 20k untraced-repair coda misses = 7

Top repairs on HEAD:
- alternateUnstressedRootNucleus: 153 (0.765%)
- clearBannedSecondaryStress: 131 (0.655%)
- repairFinalStressedNuclei: 80 (0.400%)
- repairClusters: 75 (0.375%)
- repairAffixBoundaryNucleus: 65 (0.325%)
- repairNucleusWordPositions: 11 (0.055%)
- readStressedOpening: 9 (0.045%)
- alternateMedialOnset: 7 (0.035%)
- repairNucleusRime: 5 (0.025%)
