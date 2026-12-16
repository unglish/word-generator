# #604 W7 on ST4: `letterLengthTargets` ON vs OFF

## 1. `lexicon-bare` (200,000 draws, seeds 8,000,000..8,199,999, morphology: false)

| Config | Mono n | 2 letters (CMU 0.89%) | 3 letters (CMU 8.43%) | <=3 letters (CMU 9.68%) | 4 letters | 5 letters | 6 letters | 7+ letters | Mono mean len | Mean len |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| band-on | 42925 | 0.11% | 2.72% | 2.83% | 52.97% | 34.40% | 9.78% | 0.02% | 4.511 | 6.880 |
| band-off | 42925 | 1.46% | 16.64% | 18.12% | 40.98% | 30.71% | 8.91% | 1.28% | 4.329 | 6.784 |

| Config | Distinct | Real Words | Mean Attempts | Fallbacks | Mono ps/pf/kh/gn/wh/ph | All ps/pf/kh/gn/wh/ph |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| band-on | 154407 (77.20%) | 20564 (10.28%) | 1.964 | 1944 (0.97%) | 22/14/45/68/752/329 | 199/24/148/200/1514/1385 |
| band-off | 154608 (77.30%) | 20922 (10.46%) | 1.400 | 1629 (0.81%) | 16/3/13/54/577/273 | 174/12/106/191/1317/1314 |

## 2. `lexicon-default` (50,000 draws, seeds 8,200,000..8,249,999, morphology: true)

| Config | Distinct | Real Words | Mean Letters | Mean Attempts | Fallbacks |
| --- | ---: | ---: | ---: | ---: | ---: |
| band-on | 48099 (96.20%) | 2992 (5.98%) | 7.941 | 1.962 | 502 (1.00%) |
| band-off | 48222 (96.44%) | 3081 (6.16%) | 7.861 | 1.406 | 413 (0.83%) |

- Paired changes: 11922/50,000 (23.84%) words; 11912/50,000 (23.82%) pronunciations.

## 3. ST4 Root Metrics (50,000 roots, seeds 4,000,000..4,049,999)

| Metric | Band-On | Band-Off |
| --- | ---: | ---: |
| mono/stressed Rime TV | 16.45% | 13.64% |
| medial/stressed Rime TV | 6.15% | 6.18% |
| medial/stressed Open % | 74.48% | 74.78% |
| medial/unstressed Open % | 90.05% | 89.85% |
| Stress 2-syl TV | 2.69% | 0.94% |
| Stress 3-syl TV | 5.17% | 4.14% |
| Stress 4-syl TV | 4.07% | 4.61% |
| Unstressed reduced share | 77.97% | 76.01% |
| Novel sequences (seg / any) | 26.74% / 36.66% | 26.29% / 35.88% |

## 4. Untraced Speed (10 alternating rounds × 5,000 words)

| Profile | Band-On (w/s) | Band-Off (w/s) | Median Speedup (Off/On) |
| --- | ---: | ---: | ---: |
| morphology=false | 2470 | 3373 | 1.36x |
| morphology=true | 2434 | 3288 | 1.35x |

## 5. Paired Words

### Default (7,000,000..7,000,019)

| Seed | Band-On | IPA | Band-Off | IPA | Change |
| ---: | --- | --- | --- | --- | --- |
| 7000000 | roctoke | /rɑkˈtʰəʊk/ | roctoke | /rɑkˈtʰəʊk/ | same |
| 7000001 | kickey | /ˈkʰɪ.ki:/ | busha | /ˈbʌ.ʃə/ | changed |
| 7000002 | nilatest | /ˈnaɪ.leɪt.ɪst/ | nilatest | /ˈnaɪ.leɪt.ɪst/ | same |
| 7000003 | minysting | /ˈmaɪ.nəst.ɪŋ/ | minysting | /ˈmaɪ.nəst.ɪŋ/ | same |
| 7000004 | seast | /si:st/ | seast | /si:st/ | same |
| 7000005 | starnesta | /ˌstɑrˈnɛ.stə/ | starnesta | /ˌstɑrˈnɛ.stə/ | same |
| 7000006 | eyest | /aɪst/ | and | /ænd/ | changed |
| 7000007 | wears | /wɛrz/ | wugs | /wʌgz/ | changed |
| 7000008 | caricymous | /ˌkʰæ.rəˈsi:.məs/ | caricymous | /ˌkʰæ.rəˈsi:.məs/ | same |
| 7000009 | evaseclant | /i:ˈveɪ.sɪ.klənt/ | evaseclant | /i:ˈveɪ.sɪ.klənt/ | same |
| 7000010 | retrolet | /ri:ˈtrɑ.lət/ | retrolet | /ri:ˈtrɑ.lət/ | same |
| 7000011 | sicagraling | /sɪˈkʰeɪ.grəl.ɪŋ/ | sicagraling | /sɪˈkʰeɪ.grəl.ɪŋ/ | same |
| 7000012 | downwers | /ˈdaʊn.wɚz/ | schifelays | /ˈʃaɪˌfleɪz/ | changed |
| 7000013 | nimps | /nɪmps/ | nimps | /nɪmps/ | same |
| 7000014 | raste | /reɪst/ | raste | /reɪst/ | same |
| 7000015 | coffee | /ˈkʰɑ.fi:/ | coffee | /ˈkʰɑ.fi:/ | same |
| 7000016 | guchics | /ˈgʌ.tʃɪks/ | lemans | /ˈlɛ.mənz/ | changed |
| 7000017 | issess | /ɪˈʃɛs/ | issess | /ɪˈʃɛs/ | same |
| 7000018 | hinior | /ˈhaɪn.jɚ/ | hinior | /ˈhaɪn.jɚ/ | same |
| 7000019 | ruff | /rʌf/ | ruff | /rʌf/ | same |

### Monosyllables (from 7,200,000, bare)

| Seed | Band-On | IPA | Band-Off | IPA | Change |
| ---: | --- | --- | --- | --- | --- |
| 7200004 | boud | /baʊd/ | boud | /baʊd/ | same |
| 7200018 | trep | /tʰrɛp/ | trep | /tʰrɛp/ | same |
| 7200020 | maypse | /meɪps/ | maypse | /meɪps/ | same |
| 7200021 | moup | /mup/ | fic | /fɪk/ | changed |
| 7200023 | phap | /fæp/ | phap | /fæp/ | same |
| 7200029 | slen | /slɛn/ | slen | /slɛn/ | same |
| 7200033 | vack | /væk/ | vack | /væk/ | same |
| 7200035 | range | /reɪndʒ/ | range | /reɪndʒ/ | same |
| 7200038 | nafe | /neɪf/ | nafe | /neɪf/ | same |
| 7200039 | kette | /kʰɛt/ | kette | /kʰɛt/ | same |
