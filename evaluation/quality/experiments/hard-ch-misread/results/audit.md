# #536 Hard-`ch` Misread Audit (`ce7983e6` vs `fix/536-hard-ch-misread`)

## 1. Issue batch (`generateWords(20000, { seed: 20261123, mode: 'lexicon', morphology: true, trace: true })`)

| Metric | BASE (`ce7983e6`) | HEAD (`#536`) | Delta |
| --- | ---: | ---: | ---: |
| Total `/k/` units | 6140 | 6125 | -0.24% |
| `ch` for `/k/` (total) | 285 | 145 | -49.12% |
| `ch` before `e/i/y` (base) | 127 | **0** | — |
| `ch` at root end | 16 | **0** | — |
| `ch` before `e/i/y` (surface attach) | 118 | 0 | — |
| `ch` allowed (`a/o/u/r/l/etc.`) | 142 | 145 | +2.11% |
| `cch` (before `e/i/y`) / `che` for `/k/` | 10 (9) / 7 | 11 (10) / 7 | — |
| Bare `q` for `/k/` | 204 | 205 | **+0.49%** |
| Silent `lk` for `/k/` | 25 | 26 | **+4.00%** |

## 2. 200,000 bare roots (`seeds 0..199,999`, `morphology: false`)

| Metric | BASE (`ce7983e6`) | HEAD (`#536`) | Delta |
| --- | ---: | ---: | ---: |
| Total `/k/` units | 62150 | 62044 | -0.17% |
| `ch` for `/k/` (total) | 2782 (4.48%) | 1356 (2.19%) | -51.26% |
| `ch` before `e/i/y` | 1318 | **0** | — |
| `ch` at root end | 147 | **0** | — |
| `ch` allowed (`a/o/u/r/l/etc.`) | 1317 | 1356 | +2.96% |
| `cch` (before `e/i/y`) / `che` for `/k/` | 71 (39) / 56 | 84 (52) / 57 | — |
| Bare `q` for `/k/` | 2001 | 2004 | **+0.15%** |
| Silent `lk` for `/k/` | 284 | 295 | **+3.87%** |

## 3. Paired Bare Words Where BASE Used Hard-`ch` Before `e/i/y` or Root End

| Seed | Before | IPA | After | IPA |
| ---: | --- | --- | --- | --- |
| 89 | berrochic | /ˈbɛ.rəʊ.kʰɪk/ | berrokick | /ˈbɛ.rəʊ.kʰɪk/ |
| 92 | synchedoddle | /ˌsɪ.kʰi:ˈdɑ.dəl/ | seakeedoddle | /ˌsɪ.kʰi:ˈdɑ.dəl/ |
| 222 | schehic | /ˈskɪ.hɪk/ | skihic | /ˈskɪ.hɪk/ |
| 237 | cheer | /kʰɪr/ | mob | /mɑb/ |
| 450 | cheso | /ˈkʰɛˌsəʊ/ | loopy | /ˈlu.pi:/ |
| 538 | checkungetax | /ˌkʰɛˈkʌŋ.əˌtʰeɪks/ | keckungetax | /ˌkʰɛˈkʌŋ.əˌtʰeɪks/ |
| 769 | checavash | /ˌkʰi:.kʰəˈvæʃ/ | kicavash | /ˌkʰi:.kʰəˈvæʃ/ |
| 795 | chiton | /ˈkʰaɪ.tən/ | posore | /pʰəˈzɔr/ |
| 987 | darchiblic | /ˈdɛr.kə.blɪk/ | dearkablic | /ˈdɛr.kə.blɪk/ |
| 1039 | chish | /kʰɪʃ/ | kish | /kʰɪʃ/ |
| 1172 | echid | /ˈɪ.kɪd/ | iqued | /ˈɪ.kɪd/ |
| 1542 | chestral | /ˈkʰɛ.strəl/ | kestral | /ˈkʰɛ.strəl/ |
| 1716 | chene | /kʰi:n/ | kine | /kʰi:n/ |
| 1737 | cheshy | /ˈkʰɛ.ʃi:/ | bishy | /ˈbɪ.ʃi:/ |
| 1762 | tech | /tʰɛk/ | teck | /tʰɛk/ |
| 1798 | eching | /ˈɪ.kɪŋ/ | earlane | /ɚˈleɪn/ |
| 1916 | echinin | /ɪˈkʰi:.nɪn/ | outorin | /ˈaʊˌtʰɔ.rən/ |
| 2066 | achemar | /ˈeɪ.kəˌmɑr/ | airalock | /ˈɛ.rəˌlɔk/ |
| 2319 | ponachy | /pʰəʊˈnæ.ki:/ | ponacky | /pʰəʊˈnæ.ki:/ |
| 2376 | twarch | /tʰwɑrk/ | twarc | /tʰwɑrk/ |
| 2518 | marchere | /ˌmɑrˈkʰɪr/ | markere | /ˌmɑrˈkʰɪr/ |
| 2688 | psyche | /ˈsaɪ.kʰi:/ | girmyrrh | /gɚˈmɚ/ |
| 2709 | hycherine | /ˈhaɪ.kʰɪˌri:n/ | haikirine | /ˈhaɪ.kʰɪˌri:n/ |
| 2731 | tech | /tɛk/ | teck | /tɛk/ |
| 2835 | chist | /kʰɪst/ | kist | /kʰɪst/ |
