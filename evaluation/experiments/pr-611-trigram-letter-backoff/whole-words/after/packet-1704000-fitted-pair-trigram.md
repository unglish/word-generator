# Whole-word packet, seeds from 1704000

Writer compared with legacy: `fitted-pair-trigram`. 48 affixed words, the first from seed 1704000 on, in seed order (90 seeds read, bare words skipped).
Sounds are held fixed: the root is the default generator's, and the second writer spells that same root on the selected attempt's spell stream. Its word then goes through the steps that run after the writer (affix rules, join rules, consonant-letter cap). The medial onset doubler is off for the second writer, as a fitted writer's config has it.

Parts are joined with `·`. The column with the root as each writer wrote it shows the root before any step after the writer; for legacy it is before the medial onset doubler too. Diff: blank = same word; `root` = only the root letters differ, the affixes and the join rules that fired are the same; **join** = an affix spelling or the join rules that fired differ too.

| seed | sounds | root sounds | plan | legacy | fitted-pair-trigram | diff | root as each writer wrote it (legacy / fitted-pair-trigram) | steps after the writer (legacy / fitted-pair-trigram) |
|---|---|---|---|---|---|---|---|---|
| 1704000 | /ˈkʰrɛk.tʰəl.ɪŋ/ | ˈk r ɛ k . t ə l | root + -ing | crectal·ing | crectal·ing |  | crectal / crectal | – / – |
| 1704002 | /ˈstaʊ.zi:d/ | ˈs t aʊ . z i: | root + -ed | stouzi·ed | stousi·ed | root | stouzy / stousy | y-to-i / y-to-i |
| 1704003 | /ˈnɛ.flən.ləs/ | ˈn ɛ . f l ə n | root + -less | neflan·less | nephlen·less | root | neflan / nephlen | – / – |
| 1704005 | /ɪnˈbɛkst/ | ɪ n . ˈb ɛ k s | root + -ed | inbeaks·ed | inbex·ed | root | inbeaks / inbex | – / – |
| 1704007 | /vɚsts/ | ˈv ɚ s t | root + -s | verst·s | verst·s |  | verst / verst | budget-exceeded-cap-skipped / budget-exceeded-cap-skipped |
| 1704009 | /ˈæ.ʃəˌkʰu.mɪs.ɚ/ | ˈæ . ʃ ə . ˌk u . m ɛ s | root + -er | ashicumes·er | ashacumess·er | root | ashicumes / ashacumess | – / – |
| 1704010 | /ˈɔsˌtʃi:r.ɪŋ/ | ˈɔ s . ˌtʃ i: r | root + -ing | oscher·ing | osther·ing | root | oschere / osthere | drop-silent-e / drop-silent-e |
| 1704011 | /ˈɑ.ðɚz/ | ˈɑ . ð ɚ | root + -s | author·s | awether·s | root | author / awether | – / – |
| 1704015 | /ˈsu.pʰəʊl.nɪk.ɪŋ/ | ˈs u . p əʊ l . n ɪ k | root + -ing | supolenick·ing | supolnick·ing | **join** | supolenick / supolnic | – / unstressed-ic-to-ick |
| 1704016 | /ˈɛ.reɪl.ɪŋ/ | ˈɛ . r eɪ l | root + -ing | eral·ing | aerail·ing | **join** | erale / aerail | drop-silent-e / – |
| 1704018 | /ˈfeɪˌlɪ.nə.lɪvz/ | ˈf eɪ . ˌl ɪ . n ə . l ɪ v | root + -s | falinulive·s | failinalive·s | root | falinulive / failinalive | – / – |
| 1704019 | /ˈdrɪst.ɪd/ | ˈd r ɪ s t | root + -ed | drist·ed | drist·ed |  | drist / drist | – / – |
| 1704020 | /mɪŋz/ | ˈm ɪ ŋ | root + -s | ming·s | ming·s |  | ming / ming | – / – |
| 1704022 | /ˈfrɛ.ʃən.fəl/ | ˈf r ɛ . ʃ ə n | root + -ful | fresion·ful | fression·ful | root | fresion / fression | – / – |
| 1704025 | /bʌmpt/ | ˈb ʌ m p | root + -ed | bomp·ed | bump·ed | root | bomp / bump | – / – |
| 1704027 | /ˈmɛnt.ɚ/ | ˈm ɛ n t | root + -er | ment·er | ment·er |  | ment / ment | – / – |
| 1704028 | /ˌdɪsˈkɑ.fɪʃt/ | ˈk ɑ . f ɪ ʃ | dis- + root + -ed | dis·cafish·ed | dis·cophish·ed | root | cafish / cophish | – / – |
| 1704029 | /ənˈtʰəʊnˌdɪnt.ɚ/ | ə n . ˈt əʊ n . ˌd ɪ n t | root + -er | antowndint·er | anteaundent·er | **join** | antowndint / anteaundent | – / budget-exceeded-cap-skipped |
| 1704033 | /ˈʌ.ʃən.ɪŋ/ | ˈʌ . ʃ ə n | root + -ing | ushan·ing | ussion·ing | root | ushan / ussion | – / – |
| 1704034 | /ˈkʰɚg.ɪŋ/ | ˈk ɚ g | root + -ing | curg·ing | curg·ing |  | curg / curg | – / – |
| 1704035 | /ˈɛ.ʃənt.ɪd/ | ˈɛ . ʃ ə n t | root + -ed | etiant·ed | echent·ed | root | etiant / echent | – / – |
| 1704037 | /skænz/ | ˈs k æ n | root + -s | scan·s | scan·s |  | scan / scan | – / – |
| 1704038 | /ˈrɪn.si:rz/ | ˈr ɪ n . s i: r | root + -s | rinseer·s | rinseer·s |  | rinseer / rinseer | – / – |
| 1704044 | /ˈaɪd.həʊʒ.wəl.ɪŋ/ | ˈaɪ d . h əʊ ʒ . w ɔ l | root + -ing | idhoazwol·ing | eyedhosiwall·ing | root | idhoazwol / eyedhosiwall | – / – |
| 1704046 | /ˌflɛˈsɔnt.ləs/ | ˌf l ɛ . ˈs ɔ n t | root + -less | flesont·less | flesaunt·less | root | flesont / flesaunt | – / – |
| 1704048 | /ˌɪmˈpʰaʊn.kʰeɪ.li:/ | ˈp aʊ n . k eɪ | in (im)- + root + -ly | im·pownkey·ly | im·pounkay·ly | root | pownkey / pounkay | – / – |
| 1704051 | /dɑrts/ | ˈd ɑ r t | root + -s | dort·s | dart·s | root | dort / dart | – / – |
| 1704052 | /læˈzəʊ.vɚz.ɪz/ | l æ . ˈz əʊ . v ɚ z | root + -s (es) | lazowvurs·es | lazovers·es | root | lazowvurs / lazovers | – / – |
| 1704053 | /ˈɚ.frət.ɪŋ/ | ˈɚ . f r ə t | root + -ing | urfrat·ing | erfrot·ing | root | urfrat / erfrot | – / – |
| 1704054 | /li:z/ | ˈl i: | root + -s | lea·s | lie·s | root | lea / lie | – / – |
| 1704056 | /ˌbɑ.nuˈtʰri:.tɪŋd/ | ˌb ɑ . n u . ˈt r i: . t ɪ ŋ | root + -ed | banutrieting·ed | bonnutreating·ed | root | banutrieting / bonnutreating | – / – |
| 1704060 | /ˈfaɪˌri:.ɚ/ | ˈf aɪ . ˌr i: | root + -er | fieri·er | firi·er | root | fiery / firy | y-to-i / y-to-i |
| 1704062 | /ˈbrɑŋ.əz/ | ˈb r ɑ ŋ . ə | root + -s | branga·s | brona·s | root | branga / brona | – / – |
| 1704063 | /ˈsɛ.li:kt/ | ˈs ɛ . l i: k | root + -ed | seleak·ed | seliqu·ed | **join** | seleak / selique | – / drop-silent-e |
| 1704064 | /ˈlaɪd.nəs/ | ˈl aɪ d | root + -ness | lide·ness | lide·ness |  | lide / lide | – / – |
| 1704066 | /ˈraɪ.ɚ/ | ˈr aɪ | root + -er | ry·er | ry·er |  | rye / rye | drop-silent-e / drop-silent-e |
| 1704067 | /hɪsts/ | ˈh ɪ s t | root + -s | hist·s | hist·s |  | hist / hist | – / – |
| 1704068 | /ˈʃʊnˌtʰæp.ɪŋ/ | ˈʃ ʊ n . ˌt æ p | root + -ing | shuntapp·ing | suntapp·ing | root | shuntap / suntap | double-consonant / double-consonant |
| 1704071 | /vi:ldz/ | ˈv i: l d | root + -s | vield·s | veald·s | root | vield / veald | – / – |
| 1704072 | /ˈməʊld.ɚ/ | ˈm əʊ l d | root + -er | mold·er | mold·er |  | mold / mold | – / – |
| 1704073 | /ˈʌn.tʰɚbz/ | ˈʌ n . t ɚ b | root + -s | untorb·s | untorb·s |  | untorb / untorb | – / – |
| 1704074 | /ˌʌn.trəˈmɛ.nənt.əd/ | t r ə . ˈm ɛ . n ə n t | un- + root + -ed | un·trammenant·ed | un·tramenent·ed | root | trammenant / tramenent | – / – |
| 1704075 | /ˈdɛl.kʰə.geɪ.ɚ/ | ˈd ɛ l . k ʌ . g eɪ | root + -er | delcogey·er | delkugga·er | **join** | delcogey / delkuggae | – / drop-silent-e |
| 1704078 | /ˌʌnˈræˌstrəʊlts/ | ˈr æ . ˌs t r əʊ l t | un- + root + -s | un·rastrolt·s | un·rastrolt·s |  | rastrolt / rastrolt | – / – |
| 1704081 | /ˈɑ.li:sts/ | ˈɑ . l i: s t | root + -s | oleast·s | olyst·s | root | oleast / olyst | – / – |
| 1704082 | /ˌʌnˈgun.ɪst/ | ˈg u n | un- + root + -est | un·ghun·est | un·goon·est | **join** | ghune / goon | drop-silent-e / – |
| 1704083 | /ˈtʰɑr.kʰəst.ɚ/ | ˈt ɑ r . k ʌ s t | root + -er | tarcost·er | tarcust·er | root | tarcost / tarcust | – / – |
| 1704089 | /ˌdɪsˈbɚ.tɚz/ | ˈb ɚ . t ɚ | dis- + root + -s | dis·burtor·s | dis·bertur·s | root | burtor / bertur | – / – |

Same word: 14. Root only: 28. Join too: 6. Error: 0.
Self-checks failed: 0.
