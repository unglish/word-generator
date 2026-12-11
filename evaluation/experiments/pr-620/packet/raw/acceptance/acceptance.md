# Acceptance cases, rerun end to end

Made at `f2149f579dbae59c76919e6e16f851a9c7a782ca`. Each issue's own sample, run twice through the public API: `today` is the default English generator; `fitted-pair-trigram` is the same config with `writer: "fitted-pair-trigram"`, `gapSpellings: []` and no `doubling.medialOnset`, as `docs/fitted-writer.md` sets a fitted writer. Each writer picks its own roots, so the columns are different words from the same sample definition. Counts are words.

## #486: Spelling slips (seven inventory slips)

Sample: `generateWords(20000, { seed: 20261121, trace: true })` (draw numbers one-based).

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| q not before u | 0 | 0 |
| /kw/ written kw | 15 | 21 |
| /ʃ/ written s in an onset | 85 | 16 |
| initial ci/ti/si for /ʃ/ | 4 | 0 |
| /b/ written pb | 1 | 5 |
| initial ew for /u/ | 2 | 0 |
| consonant + re for final /ɚ/ | 81 | 3 |

- today, /kw/ written kw: 20261121/940 `kwudmap` /ˈkʰwʊd.məp/; 20261121/1009 `kwurgaspas` /kʰwɚˈgæ.spəs/; 20261121/1325 `kwurjirs` /ˈkʰwɚ.dʒərz/; 20261121/1821 `kwureat` /kʰwʊˈrɛt/; 20261121/2898 `rakwurched` /ˈræ.kʰwɚtʃt/
- today, /ʃ/ written s in an onset: 20261121/51 `alaiseses` /æˈleɪ.ʃəs.əz/; 20261121/147 `papayninaesat` /pʰɑˈpʰeɪ.nə.neɪ.ʃət/; 20261121/156 `honeesofanter` /ˈhɑ.ni:.ʃə.fənt.ɚ/; 20261121/207 `sehensast` /si:ˈhɛn.ʃəst/; 20261121/383 `porchersid` /ˈpʰɑr.tʃɚ.ʃəd/
- today, initial ci/ti/si for /ʃ/: 20261121/3924 `ciurter` /ˈʃɚ.tɚ/; 20261121/10353 `tiareak` /ʃəˈri:k/; 20261121/15487 `sianages` /ʃəˈneɪdʒ.əz/; 20261121/17981 `siulcons` /ˈʃʌl.kʰənz/
- today, /b/ written pb: 20261121/19560 `copbwises` /ˈkʰʌb.waɪz.ɪz/
- today, initial ew for /u/: 20261121/6246 `ewla` /ˈu.lə/; 20261121/7923 `ewnoyly` /ˈu.nɔɪ.li:/
- today, consonant + re for final /ɚ/: 20261121/581 `trafres` /ˈtʰrɑ.fɚz/; 20261121/832 `murkre` /ˈmɚ.kʰɚ/; 20261121/1489 `biporealtered` /bə.pɑˈrɛl.tɚd/; 20261121/1503 `nildered` /ˈnɪl.dɚd/; 20261121/1651 `waphibered` /wəˈfɪ.bɚd/
- fitted-pair-trigram, /kw/ written kw: 20261121/697 `beskwhying` /ˈbɛˌskwaɪ.ɪŋ/; 20261121/940 `kwoodmop` /ˈkʰwʊd.məp/; 20261121/1463 `kwerve` /kwɚv/; 20261121/4178 `kword` /kʰwɚd/; 20261121/4338 `escruckwicking` /ɪˈskrʌ.kwɪk.ɪŋ/
- fitted-pair-trigram, /ʃ/ written s in an onset: 20261121/275 `bitousas` /bɪ.təˈʃæs/; 20261121/1495 `censcent` /sɛnˈʃɛnt/; 20261121/2411 `overlinsons` /ˈəʊ.vɚˌlɪnˌʃɔnz/; 20261121/2740 `kinsaied` /ˈkʰɪnˌʃaɪd/; 20261121/2910 `stensenal` /ˌstɛnˈʃɛn.əl/
- fitted-pair-trigram, /b/ written pb: 20261121/2682 `cupbapsing` /ˈkʰʌˌbæps.ɪŋ/; 20261121/6117 `cupbanka` /ˌkʰʌˈbæŋ.ə/; 20261121/8327 `canspbawment` /ˈkʰænzˌbɔ.mənt/; 20261121/15207 `cupbice` /ˈkʰʌˌbaɪs/; 20261121/19560 `cupbwises` /ˈkʰʌb.waɪz.ɪz/
- fitted-pair-trigram, consonant + re for final /ɚ/: 20261121/4556 `swombre` /ˈswɪm.bɚ/; 20261121/9567 `sogres` /ˈsəʊ.gɚz/; 20261121/19648 `ashemacre` /ˈæ.ʃə.mə.kɚ/

## #486 (comment): Other /ʃ/ spellings: ce, ssi, sc, sch

Sample: `generateWord({ seed, trace: true })`, seeds 4000000–4019999.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| /ʃ/ ce | 4 | 17 |
| /ʃ/ ssi before a consonant | 0 | 0 |
| /ʃ/ sc | 9 | 15 |
| /ʃ/ sch | 23 | 28 |

- today, /ʃ/ ce: 4000394 `iceca` /ˈɪʃ.kə/; 4004390 `ritices` /ˈrɪ.tʰɪʃ.ɪz/; 4007388 `dinace` /ˌdɪˈnæʃ/; 4016333 `bacelant` /ˈbæʃ.lənt/
- today, /ʃ/ sc: 4005243 `fricaisca` /ˌfrɪˈkʰeɪ.ʃə/; 4006708 `sculdrashes` /ˈʃʊlˌdræʃ.ɪz/; 4008656 `scellorcsies` /ˈʃɛ.lɚk.si:z/; 4009011 `miscoles` /ˌmɪˈʃəʊlz/; 4012244 `dinscy` /dɪnˈʃi:/
- today, /ʃ/ sch: 4001532 `ischow` /əˈʃaʊ/; 4001766 `hischift` /həˈʃɪft/; 4003921 `cascheba` /ˈkʰeɪ.ʃi:.bə/; 4003956 `arnischeets` /ˌɑr.nəˈʃi:ts/; 4004694 `ischal` /ˈɪ.ʃəl/
- fitted-pair-trigram, /ʃ/ ce: 4000331 `taceaged` /ˈtʰeɪ.ʃədʒd/; 4003921 `caceseba` /ˈkʰeɪ.ʃi:.bə/; 4004342 `elaceouned` /ɛˈleɪ.ʃɪnd/; 4004562 `onaceoub` /ˈəʊ.neɪ.ʃɪb/; 4005759 `baceals` /ˈbeɪ.ʃəlz/
- fitted-pair-trigram, /ʃ/ sc: 4002273 `pirescubsipa` /ˈpʰaɪ.ri:ˌʃʌb.sə.pə/; 4002521 `rescan` /rəˈʃɑn/; 4002631 `rescur` /rɪˈʃɚ/; 4003089 `efascitines` /ˈɪ.fæ.ʃɪ.ti:nz/; 4003463 `oresciia` /ˈɔ.rə.ʃi:.jə/
- fitted-pair-trigram, /ʃ/ sch: 4000644 `esches` /ˈɛˌʃi:z/; 4001799 `schisits` /ˈʃɪˌsɪts/; 4002470 `eschumb` /ɛˈʃʌm/; 4002508 `schilosses` /ʃɪˈlɔs.əz/; 4002944 `disescheabines` /ˌdɪsˈɛˌʃi:.bi:nz/

## #488: Coda /ʃ/ written ch

Sample: `generateWords(20000, { seed: 20261121, trace: true })` (draw numbers one-based).

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| coda /ʃ/ ch | 25 | 1 |

- today, coda /ʃ/ ch: 20261121/229 `pamich` /ˈpʰɑˌmɪʃ/; 20261121/320 `ruchclife` /rʊʃˈkʰlɪv/; 20261121/1087 `jachyinyol` /ˈdʒæʃ.jənˌjɔl/; 20261121/1874 `dinjoches` /ˈdɪn.dʒəʃ.ɪz/; 20261121/3583 `jochcass` /ˈdʒʌʃˌkʰæs/
- fitted-pair-trigram, coda /ʃ/ ch: 20261121/448 `intachunjinger` /ˈɪn.tʰæʃ.jənˌdʒɪŋ.gɚ/

## #489: Rules delete pronounced letters; trace and surface disagree

Sample: `generateWords(20000, { seed: 20261121, trace: true })` (draw numbers one-based).

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| a root sound with no letters | 72 | 0 |
| a vowel sound with no letters | 9 | 0 |
| eng-to-ing on an ee or ie | 0 | 0 |
| iw/uw/iy deleted a vowel | 0 | 0 |
| selections differ from the root's letters | 5366 | 0 |

- today, a root sound with no letters: 20261121/166 `interjoomnisat` /ˈɪn.tɚˌdʒum.nɪs.ʃət/; 20261121/294 `codithackearment` /ˈkʰɔ.dəˌθæk.si:r.mənt/; 20261121/867 `penbaterkil` /ˈpʰɛnˌbæ.tʰɚk.sɪl/; 20261121/1327 `stinkecter` /stɪŋkˈsɛkt.ɚ/; 20261121/1482 `reickeeds` /ˌrɪˈɪk.si:dz/
- today, a vowel sound with no letters: 20261121/3809 `mestazedant` /mɛˈsteɪʒ.ɪ.dənt/; 20261121/4195 `sargesalig` /ˈsɚʒ.ɛ.sɑ.lɪg/; 20261121/5541 `attorsiverk` /æˈtʰɚʒ.ə.vɚk/; 20261121/6277 `pleshorly` /pʰlɪˈʃɚl.ji:/; 20261121/7873 `dimalaigerer` /ˈdɪ.məˌleɪʒ.ɛr.ɚ/
- today, selections differ from the root's letters: 20261121/1 `valoning` /ˈvɑ.ləʊn.ɪŋ/; 20261121/3 `nitehess` /ˌnaɪtˈhɛs/; 20261121/8 `hotize` /ˈhəʊt.aɪz/; 20261121/17 `crivave` /ˈkʰrɪ.vəv/; 20261121/18 `fitelor` /ˈfaɪt.lɚ/

## #504: Soft g before a or o (gack for /dʒæk/)

Sample: five `generateWords(4000, { seed, trace: true })` calls, seeds 20261122, 111823, 37029, 99173, 61057.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| onset /dʒ/ g before a/o/u | 30 | 9 |
| ge/dge lost its e before a suffix's a/o/u | 0 | 0 |

- today, onset /dʒ/ g before a/o/u: 20261122/822 `ciegay` /ˈsaɪˌdʒeɪ/; 20261122/1229 `regansgranded` /ˌrɪˈdʒænzˌgrænd.ɪd/; 20261122/1864 `molvergablin` /ˈmʌl.vɚ.dʒæ.blɪn/; 20261122/2752 `goid` /dʒɔɪd/; 111823/776 `kwurgoy` /kʰwɚˈdʒɔɪ/
- fitted-pair-trigram, onset /dʒ/ g before a/o/u: 20261122/2939 `chagarda` /ˈʃæ.dʒɚ.də/; 111823/837 `treguane` /ˈtʰrɛ.dʒə.weɪn/; 111823/2648 `goversiapetuga` /dʒʌˈvɚʒ.eɪˌpʰɛ.tʃə.gə/; 37029/1837 `edonogate` /ˈɛˌdɑ.nə.dʒeɪt/; 99173/33 `deguy` /ˈdɪˌdʒaɪ/

## #504 (comment): /ʒ/ written g before a, o or u

Sample: `generateWord({ seed, trace: true })`, seeds 5000000–5019999.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| /ʒ/ g before a/o/u | 0 | 6 |

- fitted-pair-trigram, /ʒ/ g before a/o/u: 5007947 `suegapeciewa` /ˈsuʒ.eɪ.pʰɪ.ʃi:.wə/; 5008582 `irregama` /ˈɪ.rəʒ.ə.mə/; 5008841 `legombiking` /ləʒˈɑm.bi:k.ɪŋ/; 5010131 `degamaral` /dəʒˈeɪˌmɛ.rəl/; 5010422 `chagua` /ˈtʃɑʒ.wə/

## #507: /v/ written f at the root's end, ph in an onset

Sample: `generateWord({ seed, trace: true })`, seeds 4000000–4019999.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| root-final /v/ written f or fe | 2 | 1 |
| onset /v/ written ph | 9 | 0 |

- today, root-final /v/ written f or fe: 4011637 `quantif` /ˈkʰwɑn.tɪv/; 4014937 `sloffing` /ˈslɔv.ɪŋ/
- today, onset /v/ written ph: 4000147 `jerpha` /ˈdʒɚ.və/; 4001070 `disfiephans` /ˌdɪsˈfaɪˌvɑnz/; 4003807 `phavand` /ˈvæˌvænd/; 4009657 `uganotorsophureses` /ˈʌ.gɑ.nə.tɚ.sə.vɚz.ɪz/; 4011878 `phevap` /ˈvɛˌvɑp/
- fitted-pair-trigram, root-final /v/ written f or fe: 4015456 `cuxpoffed` /kʰʌkˈspʌvd/

## #510: Root-final /ks/ written x

Sample: `generateWord({ seed, trace: true })`, seeds 4000000–4019999. Note: share of qualifying roots.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| roots ending in coda /k s/ | 86 | 66 |
| x | 6 (7.0%) | 35 (53.0%) |
| ks | 27 (31.4%) | 5 (7.6%) |
| cks | 13 (15.1%) | 7 (10.6%) |
| cs | 40 (46.5%) | 16 (24.2%) |
| other | 0 (0.0%) | 3 (4.5%) |

- today, x: 4004179 `lindoxes` /ˈlɪnˌdɑks.ɪz/; 4007576 `unetex` /ˈunˌtɛks/; 4009714 `kindienxed` /ˈkʰɪn.di:ŋkst/; 4011729 `loctix` /ˈlʌkˌtʰɪks/; 4015044 `surmix` /ˈsɚˌmaɪks/
- today, ks: 4000191 `ceaksal` /ˈsɛks.əl/; 4004507 `vartinks` /ˈvɑr.tɪŋks/; 4004538 `cloaks` /kʰləʊks/; 4005510 `faiks` /feɪks/; 4006161 `farks` /fɚks/
- today, cks: 4002493 `flocksity` /ˈflɑks.ə.tʰi:/; 4003964 `pecksed` /pʰɛkst/; 4004173 `incackses` /ˌɪnˈkʰæks.ɪz/; 4006063 `tockses` /ˈtʰɑks.ɪz/; 4006623 `redecksed` /ˌrɪˈdɛkst/
- today, cs: 4000179 `orndicsly` /ˈɔrn.dɪks.li:/; 4001444 `cangricses` /ˈkʰɑŋ.grɪks.ɪz/; 4001724 `cownticses` /ˈkʰaʊnˌtʰɪks.ɪz/; 4002991 `babberbacs` /bæˈbɚ.bəks/; 4003087 `racs` /ræks/
- fitted-pair-trigram, x: 4000649 `wetwax` /ˈwɛˌtʰwɑks/; 4000982 `rummercieadox` /ˈrʌ.mɚ.ʃɪ.dɑks/; 4001444 `congrixes` /ˈkʰɑŋ.grɪks.ɪz/; 4001724 `countixes` /ˈkʰaʊnˌtʰɪks.ɪz/; 4002493 `floxity` /ˈflɑks.ə.tʰi:/
- fitted-pair-trigram, ks: 4006161 `firks` /fɚks/; 4007500 `railaperks` /ˈreɪ.lə.pɚks/; 4009782 `memorkses` /məˈmɚks.ɪz/; 4010255 `forksing` /ˈfɚks.ɪŋ/; 4013977 `reflirkses` /ˌrɪˈflɚks.ɪz/
- fitted-pair-trigram, cks: 4000136 `flamickses` /ˈflæˌmɪks.ɪz/; 4004173 `incackses` /ˌɪnˈkʰæks.ɪz/; 4007171 `packsed` /pʰækst/; 4007267 `idrocks` /ˈaɪˌdrɑks/; 4008491 `tockses` /ˈtʰɑks.ɪz/
- fitted-pair-trigram, cs: 4000179 `orndicsly` /ˈɔrn.dɪks.li:/; 4003282 `nectifurcs` /ˈnɛk.tə.fɚks/; 4004846 `forestatorcsing` /fɔ.rɪˈsteɪ.tʰɚks.ɪŋ/; 4005132 `undricsed` /ˈʌn.drɪkst/; 4008346 `inaprogrics` /ˈɪ.nəˌpʰrəʊ.grəks/
- fitted-pair-trigram, other: 4005510 `phakes` /feɪks/; 4013750 `oakessing` /ˈɔks.ɪŋ/; 4015044 `surmikes` /ˈsɚˌmaɪks/

## #517 (comment screen): Root-internal doubling after a stressed short vowel

Sample: `generateWords(20000, { seed: 20261124, trace: true })`. Note: words with a qualifying site; a hit has at least one doubled.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| qualifying positions (counted as words with one or more) | 2358 | 2229 |
| doubled | 348 (14.8%) | 859 (38.5%) |

- today, doubled: 20261124/102 `disscattint` /ˌdɪsˌskæˈtʰɪnt/; 20261124/125 `dinnurlding` /ˈdɪ.nɚld.ɪŋ/; 20261124/128 `chummamment` /ˈtʃʌ.məm.mənt/; 20261124/178 `willond` /ˈwɪ.lənd/; 20261124/232 `luddives` /ˈlʌ.dɪvz/
- fitted-pair-trigram, doubled: 20261124/10 `lillames` /ˈlɪˌleɪmz/; 20261124/38 `kitteem` /ˈkʰɪ.tʰi:m/; 20261124/51 `stannay` /ˈstæ.neɪ/; 20261124/57 `silla` /ˈsɪ.lə/; 20261124/60 `homazillessed` /ˈɑ.məˌzɪ.lɛst/

## #535: Silent e after a hard /g/ (smoge)

Sample: `generateWords(20000, { seed: 20261123, morphology: true, trace: true })`.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| root ends ge for /g/ | 8 | 2 |
| still ends ge after morphology | 5 | 2 |

- today, root ends ge for /g/: 20261123/3591 `dislalitege` /ˌdɪs.læˈlɪˌti:g/; 20261123/4885 `hemotrege` /ˈhi:.mə.tri:g/; 20261123/5422 `ashages` /æˈʃeɪgz/; 20261123/6931 `dege` /di:g/; 20261123/12299 `deges` /di:gz/
- today, still ends ge after morphology: 20261123/3591 `dislalitege` /ˌdɪs.læˈlɪˌti:g/; 20261123/4885 `hemotrege` /ˈhi:.mə.tri:g/; 20261123/5422 `ashages` /æˈʃeɪgz/; 20261123/6931 `dege` /di:g/; 20261123/12299 `deges` /di:gz/
- fitted-pair-trigram, root ends ge for /g/: 20261123/826 `neges` /nɪgz/; 20261123/17216 `oeuneges` /ˈuˌnɪgz/
- fitted-pair-trigram, still ends ge after morphology: 20261123/826 `neges` /nɪgz/; 20261123/17216 `oeuneges` /ˈuˌnɪgz/

## #536: /k/ written ch

Sample: `generateWords(20000, { seed: 20261123, morphology: true, trace: true })`.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| /k/ ch | 121 | 287 |
| onset /k/ ch | 121 | 258 |

- today, /k/ ch: 20261123/108 `chipa` /ˈkʰɪ.pə/; 20261123/291 `ichill` /ˌɪˈkʰɪl/; 20261123/755 `chipser` /ˈkʰɪps.ɚ/; 20261123/801 `forchate` /ˈfɔrˌkʰeɪt/; 20261123/1031 `rachy` /ˈræ.kʰi:/
- today, onset /k/ ch: 20261123/108 `chipa` /ˈkʰɪ.pə/; 20261123/291 `ichill` /ˌɪˈkʰɪl/; 20261123/755 `chipser` /ˈkʰɪps.ɚ/; 20261123/801 `forchate` /ˈfɔrˌkʰeɪt/; 20261123/1031 `rachy` /ˈræ.kʰi:/
- fitted-pair-trigram, /k/ ch: 20261123/24 `echielded` /ˌɪˈkʰi:ld.ɪd/; 20261123/66 `chloride` /ˈkʰlɔˌraɪd/; 20261123/76 `ischetaled` /ˈɪ.skɪ.teɪld/; 20261123/179 `armparchful` /ɑrmˈpʰɑrk.fəl/; 20261123/185 `echmortack` /ɪkˈmɔrˌtʰæk/
- fitted-pair-trigram, onset /k/ ch: 20261123/24 `echielded` /ˌɪˈkʰi:ld.ɪd/; 20261123/66 `chloride` /ˈkʰlɔˌraɪd/; 20261123/76 `ischetaled` /ˈɪ.skɪ.teɪld/; 20261123/201 `chis` /kʰaɪz/; 20261123/233 `chrotechs` /ˈkʰrɑˌtʰɛks/

## #547: lk for /k/ after written i or u

Sample: `generateWords(20000, { seed: 20261124, trace: true })`.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| coda /k/ lk after i/u | 0 | 0 |


## #534: Medial /dʒ/ before /g/, /d/, /r/

Sample: `generateWord({ seed, trace: true })`, seeds 5000000–5099999 (100,000).

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 100000 | 100000 |
| /dʒ/ ge before /g/ | 0 | 0 |
| /dʒ/ dg before /d/ | 0 | 0 |
| /dʒ/ ge before /r/ | 1 | 1 |
| any /dʒ/ before /g d r/ | 1 | 2 |

- today, /dʒ/ ge before /r/: 5015053 `reafichaigerat` /ˌrɪ.ə.fɪˈkʰeɪdʒ.rət/
- today, any /dʒ/ before /g d r/: 5015053 `reafichaigerat` /ˌrɪ.ə.fɪˈkʰeɪdʒ.rət/
- fitted-pair-trigram, /dʒ/ ge before /r/: 5015053 `reaficagerit` /ˌrɪ.ə.fɪˈkʰeɪdʒ.rət/
- fitted-pair-trigram, any /dʒ/ before /g d r/: 5015053 `reaficagerit` /ˌrɪ.ə.fɪˈkʰeɪdʒ.rət/; 5073912 `famnagract` /ˌfæmˈnædʒ.rækt/

## #545: Suffix removes the e of root-final ge

Sample: two `generateWords(10000, { seed, trace: true })` calls, seeds 69212153 and 101601885.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| ge (/dʒ/) lost its e before a/o/u | 0 | 0 |


## #549: Suffix strips the e of root-final re for /ɚ/

Sample: `generateWord({ seed, trace: true })`, seeds 8172000–8181999.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 10000 | 10000 |
| re (/ɚ/) lost its e | 11 | 1 |

- today, re (/ɚ/) lost its e: 8172663 `heverable` /ˈhɛ.vɚ.ə.bəl/; 8173618 `foferred` /ˌfɑˈfɚd/; 8174215 `cumbered` /ˈkʰʊm.bɚd/; 8174752 `meterer` /ˈmi:.tɚ.ɚ/; 8175709 `ashitering` /ˈeɪ.ʃə.tɚ.ɪŋ/
- fitted-pair-trigram, re (/ɚ/) lost its e: 8179896 `dichering` /ˈdaɪ.kʰɚ.ɪŋ/

## #550: u inserted after ng for /ŋ/

Sample: `generateWord({ seed, trace: true })`, seeds 8172000–8181999.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 10000 | 10000 |
| u after ng (/ŋ/) | 39 | 1 |

- today, u after ng (/ŋ/): 8172095 `manguinza` /ˈmæŋ.ən.zə/; 8172202 `shanguys` /ˈʃɑŋˌi:z/; 8172519 `dangue` /ˈdæŋ.ə/; 8172642 `dinguy` /ˈdɪŋ.i:/; 8172687 `henguy` /ˈhɛŋˌi:/
- fitted-pair-trigram, u after ng (/ŋ/): 8176784 `kinguck` /ˈkʰɪŋˌgɪk/

## #514: False digraph over a coda + /h/ inside the root

Sample: `generateWord({ seed, trace: true })`, seeds 5000000–5019999.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| sh/ch/th/ph/gh over a coda + /h/ | 55 | 37 |
| h lost after a digraph | 8 | 0 |

- today, sh/ch/th/ph/gh over a coda + /h/: 5000026 `asheast` /əzˈhɛst/; 5000386 `peshefing` /ˈpʰɛs.hɛf.ɪŋ/; 5000774 `ichulant` /ˈɪk.hu.lənt/; 5001244 `ighotes` /ˈɪg.həʊts/; 5002871 `imposhilds` /ˌɪmˈpʰɔs.haɪldz/
- today, h lost after a digraph: 5000448 `woteecha` /ˈwɔ.tʰi:tʃ.hə/; 5001035 `noothows` /ˈnuθ.haʊz/; 5001436 `coachor` /ˈkʰəʊtʃ.hɚ/; 5003703 `roothadding` /ˈruθˌhæd.ɪŋ/; 5005576 `attapisorthat` /ˈæˌtʰæ.pə.sɚθ.hət/
- fitted-pair-trigram, sh/ch/th/ph/gh over a coda + /h/: 5000054 `fighecking` /ˈfɪgˌhɛk.ɪŋ/; 5001244 `ighotes` /ˈɪg.həʊts/; 5002871 `imposhileds` /ˌɪmˈpʰɔs.haɪldz/; 5003334 `maphetful` /ˈmæpˌhɛt.fəl/; 5004052 `noshounded` /ˈnəʊs.haʊnd.ɪd/

## #557: Hyphenated form disagrees with the clean form

Sample: `generateWord({ seed, morphology })`, seeds 0–19999, morphology off and on (40,000 words). Note: affixed words join parts with '-' in `hyphenated`; both '-' and '&shy;' are removed before comparing.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 40000 | 40000 |
| hyphenated ≠ clean | 918 | 0 |

- today, hyphenated ≠ clean: 31 `chindry` /ˈtʃɪnˌdraɪ/; 68 `chay` /tʃeɪ/; 78 `squerk` /skwɚk/; 140 `erway` /ˈɚˌweɪ/; 165 `casofay` /ˈkʰɑ.sə.feɪ/

## #454: Selected aue + final ce/se emits other letters

Sample: `generateWord({ seed, morphology: false, trace: true })`, seeds 0–39999.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 40000 | 40000 |
| final /s/ selected ce/se and the root differs from the selections | 78 | 0 |
| any word whose selections differ from its letters | 10424 | 0 |

- today, final /s/ selected ce/se and the root differs from the selections: 967 `alejance` /ˈeɪl.dʒəns/; 1467 `effurce` /ˈɛ.fɚs/; 2016 `asworce` /ˈæʒ.wɚs/; 2636 `muce` /mus/; 3611 `branece` /ˌbræˈni:s/
- today, any word whose selections differ from its letters: 0 `trenuse` /ˈtʰrɛˌnus/; 1 `neduke` /ˈnɛ.duk/; 3 `lise` /laɪz/; 4 `code` /kʰəʊd/; 6 `hise` /haɪz/

## #457: fallbackOnly /i:/ ee selected

Sample: `generateWords(20000, { seed: 20261121, trace: true })` (draw numbers one-based). Note: only `legacy` has an inventory fallback; the fitted writers never record `selection.fallback`.

| | today | fitted-pair-trigram |
|---|---:|---:|
| words | 20000 | 20000 |
| fallback /i:/ ee | 0 | 0 |


