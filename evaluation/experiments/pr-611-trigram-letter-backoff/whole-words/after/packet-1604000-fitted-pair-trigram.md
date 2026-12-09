# Whole-word packet, seeds from 1604000

Writer compared with legacy: `fitted-pair-trigram`. 48 affixed words, the first from seed 1604000 on, in seed order (98 seeds read, bare words skipped).
Sounds are held fixed: the root is the default generator's, and the second writer spells that same root on the selected attempt's spell stream. Its word then goes through the steps that run after the writer (affix rules, join rules, consonant-letter cap). The medial onset doubler is off for the second writer, as a fitted writer's config has it.

Parts are joined with `·`. The column with the root as each writer wrote it shows the root before any step after the writer; for legacy it is before the medial onset doubler too. Diff: blank = same word; `root` = only the root letters differ, the affixes and the join rules that fired are the same; **join** = an affix spelling or the join rules that fired differ too.

| seed | sounds | root sounds | plan | legacy | fitted-pair-trigram | diff | root as each writer wrote it (legacy / fitted-pair-trigram) | steps after the writer (legacy / fitted-pair-trigram) |
|---|---|---|---|---|---|---|---|---|
| 1604000 | /ˈkʰrəʊ.di:.dɛr.ɚ/ | ˈk r əʊ . d i: . d ɛ r | root + -er | crodeeder·er | crodidar·er | **join** | crodeeder / crodidare | – / drop-silent-e |
| 1604002 | /ˌpʰri:ˈkʰɔrnz/ | ˈk ɔ r n | pre- + root + -s | pre·corn·s | pre·corn·s |  | corn / corn | – / – |
| 1604003 | /ˈmaʊn.də.ɪŋ/ | ˈm aʊ n . d ə | root + -ing | mounda·ing | mounda·ing |  | mounda / mounda | – / – |
| 1604005 | /pʰɛˈfun.tə.naɪndz/ | p ɛ . ˈf u n . t ə . n aɪ n d | root + -s | pefewntinind·s | peafoontanind·s | root | pefewntinind / peafoontanind | – / – |
| 1604007 | /ˈju.si:rz/ | ˈj u . s i: r | root + -s | yusear·s | useer·s | root | yusear / useer | – / – |
| 1604010 | /dɪˈʃɚd/ | d ɪ . ˈʃ ɚ | root + -ed | dishirr·ed | disherr·ed | root | dishir / disher | double-consonant / double-consonant |
| 1604011 | /ˈdɚ.θi:n.ɚ/ | ˈd ɚ . θ i: n | root + -er | dertheen·er | dearthin·er | root | dertheen / dearthin | – / – |
| 1604012 | /ˈɪn.ʃən.ɚ/ | ˈɪ n . ʃ ə n | root + -er | inshan·er | ension·er | root | inshan / ension | – / – |
| 1604015 | /ˌdɪˈzʌst.ɪ.ti:/ | ˈd ɪ . ˌz ʌ s t | root + -ity | dizzost·ity | desust·ity | root | dizzost / desust | – / – |
| 1604017 | /ənˈsɪn.dɚsts/ | ə n . ˈs ɪ n . d ɚ s t | root + -s | ancindorst·s | unsinderst·s | root | ancindorst / unsinderst | budget-exceeded-cap-skipped / budget-exceeded-cap-skipped |
| 1604018 | /ˈlɛ.rɑ.li:dz/ | ˈl ɛ . r ɑ . l i: d | root + -s | leroleed·s | lairollyd·s | root | leroleed / lairollyd | – / – |
| 1604020 | /ˌrɪˈbʊl.snəʊd/ | ˈb ʊ l . s n əʊ | re- + root + -ed | re·bulsno·ed | re·bulsnow·ed | root | bulsno / bulsnow | – / – |
| 1604021 | /ə.vəˈθeɪ.kəʊz/ | æ . v ə . ˈθ eɪ . k əʊ | root + -s | avothaico·s | avethakeo·s | root | avothaico / avethakeo | – / – |
| 1604023 | /ˈʌ.tʰeɪg.ɪŋ/ | ˈʌ . t eɪ g | root + -ing | utagu·ing | utag·ing | **join** | utague / utag | drop-silent-e / – |
| 1604029 | /ˈpʰɚˌti:d.ɪŋ/ | ˈp ɚ . ˌt i: d | root + -ing | purtead·ing | parteed·ing | root | purtead / parteed | – / – |
| 1604031 | /ˌneɪkˈtʰi:z.ɪz/ | ˌn eɪ k . ˈt i: z | root + -s (es) | naketes·es | naketies·es | **join** | naketese / naketies | drop-silent-e / – |
| 1604036 | /ˌmɪsˈrɪdʒ.ɪz/ | ˈr ɪ dʒ | mis- + root + -s (es) | mis·rig·es | mis·ridg·es | root | rige / ridge | drop-silent-e / drop-silent-e |
| 1604037 | /də.pi:ˈlaɪn.dʒəʊlz/ | d ɪ . p i: . ˈl aɪ n . dʒ əʊ l | root + -s | dipelinejowl·s | dipilingeole·s | root | dipelinejowl / dipilingeole | – / – |
| 1604038 | /ˈkʰlʌtʃ.li:/ | ˈk l ʌ tʃ | root + -ly | cloch·ly | clutch·ly | root | cloch / clutch | – / – |
| 1604042 | /ˈʃæ.tʰeɪt.ɪd/ | ˈʃ æ . t eɪ t | root + -ed | shatat·ed | shatat·ed |  | shatate / shatate | drop-silent-e / drop-silent-e |
| 1604044 | /ˈseɪt.nəs/ | ˈs eɪ t | root + -ness | sate·ness | sate·ness |  | sate / sate | – / – |
| 1604048 | /ˌɪnˈkʰrɪn.tənz/ | ˈk r ɪ n . t ə n | in- + root + -s | in·crintan·s | in·crintan·s |  | crintan / crintan | – / – |
| 1604050 | /ˈpʰrɪ.dəlz/ | ˈp r ɪ . d ə l | root + -s | priddal·s | priddle·s | root | pridal / priddle | medial-onset-doubler / – |
| 1604051 | /ɛlz/ | ˈɛ l | root + -s | ell·s | el·s | root | ell / el | – / – |
| 1604052 | /kʰəʊts/ | ˈk əʊ t | root + -s | cout·s | coat·s | root | cout / coat | – / – |
| 1604053 | /ˈbɛs.əz/ | ˈb ɛ s | root + -s (es) | bec·es | bus·es | **join** | bece / bus | drop-silent-e / – |
| 1604056 | /ˈhɛˌreɪ.ɪz.əm/ | ˈh ɛ . ˌr eɪ | root + -ism | herey·ism | hairay·ism | root | herey / hairay | – / – |
| 1604057 | /ˌrɪˈbæ.tʰɪk.ɪŋ/ | ˈb æ . t ɪ k | re- + root + -ing | re·batick·ing | re·batick·ing |  | batick / batic | – / unstressed-ic-to-ick |
| 1604058 | /ˈʃeɪˌkʰɔrz/ | ˈʃ eɪ . ˌk ɔ r | root + -s | shacor·s | shakeore·s | root | shacor / shakeore | – / – |
| 1604063 | /ˈfɔ.rəˌwɑz/ | ˈf ɔ . r ə . ˌw ɑ | root + -s | forewo·s | forijua·s | root | forewo / forijua | – / – |
| 1604064 | /ˈbaɪˌtʰrækts/ | ˈb aɪ . ˌt r æ k t | root + -s | bitract·s | bitract·s |  | bitract / bitract | – / – |
| 1604065 | /ˈməʊ.pʰɚ.gə.dəʊts/ | ˈm əʊ . p ɚ . g ə . d əʊ t | root + -s | mopergudoat·s | mopergadote·s | root | mopergudoat / mopergadote | – / – |
| 1604068 | /di:md/ | ˈd i: m | root + -ed | dem·ed | dem·ed |  | deme / deme | drop-silent-e / drop-silent-e |
| 1604069 | /ˌskʌˈðɪdʒ.ɪv/ | ˈs k ʌ . ð ɪ dʒ | root + -ive | scuthig·ive | scuthiag·ive | root | scuthige / scuthiage | drop-silent-e / drop-silent-e |
| 1604073 | /ˌsəʊˈtʰɚmz/ | ˌs əʊ . ˈt ɚ m | root + -s | sotorm·s | soaterm·s | root | sotorm / soaterm | – / – |
| 1604074 | /ˈdɔɪ.leɪ.ɪŋ/ | ˈd ɔɪ . l eɪ | root + -ing | doilay·ing | doilay·ing |  | doilay / doilay | – / – |
| 1604076 | /ˈfleɪst.ɪd/ | ˈf l eɪ s t | root + -ed | flast·ed | flast·ed |  | flaste / flaste | drop-silent-e / drop-silent-e |
| 1604077 | /ˈmaɪ.lɪnt.əd/ | ˈm aɪ . l ɪ n t | root + -ed | milint·ed | mylint·ed | root | milint / mylint | – / – |
| 1604079 | /ˌɪnˈzuldz/ | ˌɪ n . ˈz u l d | root + -s | inzoold·s | enzoold·s | root | inzoold / enzoold | – / – |
| 1604080 | /ʃɔɪz/ | ˈʃ ɔɪ | root + -s | shoy·s | choy·s | root | shoy / choy | – / – |
| 1604081 | /ˌdaɪˈzi:l.əl/ | ˈd aɪ . z i: l | root + -al | dizeal·al | dizeal·al |  | dizeal / dizeal | – / – |
| 1604084 | /ˈmaɪnd.nəs/ | ˈm aɪ n d | root + -ness | mined·ness | mind·ness | root | mined / mind | – / – |
| 1604085 | /ˈpʰrɪ.zɪk.ɪŋ/ | ˈp r ɪ . z ɪ k | root + -ing | prizick·ing | presick·ing | **join** | prizick / presic | – / unstressed-ic-to-ick |
| 1604089 | /ˈpʰi:t.ɪd/ | ˈp i: t | root + -ed | pet·ed | peet·ed | **join** | pete / peet | drop-silent-e / – |
| 1604091 | /ˈfɚ.təˌvædz/ | ˈf ɚ . t ə . ˌv æ d | root + -s | furtuvad·s | fortavad·s | root | furtuvad / fortavad | – / – |
| 1604092 | /ˈtʰɔf.saɪnd/ | ˈt ɔ f . s aɪ n | root + -ed | taufcin·ed | toffsign·ed | **join** | taufcine / toffsign | drop-silent-e / – |
| 1604093 | /ˌdɪsˈkɛntˌswɑks/ | ˈk ɛ n t . ˌs w ɑ k | dis- + root + -s | dis·chentswac·s | dis·kentswalk·s | root | chentswac / kentswalk | – / – |
| 1604097 | /ˈpʰreɪt.ɪŋ/ | ˈp r eɪ t | root + -ing | prait·ing | prait·ing |  | prait / prait | – / – |

Same word: 12. Root only: 29. Join too: 7. Error: 0.
Self-checks failed: 0.
