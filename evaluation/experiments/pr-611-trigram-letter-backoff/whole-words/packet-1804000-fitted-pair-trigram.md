# Whole-word packet, seeds from 1804000

Writer compared with legacy: `fitted-pair-trigram`. 48 affixed words, the first from seed 1804000 on, in seed order (91 seeds read, bare words skipped).
Sounds are held fixed: the root is the default generator's, and the second writer spells that same root on the selected attempt's spell stream. Its word then goes through the steps that run after the writer (affix rules, join rules, consonant-letter cap). The medial onset doubler is off for the second writer, as a fitted writer's config has it.

Parts are joined with `·`. The column with the root as each writer wrote it shows the root before any step after the writer; for legacy it is before the medial onset doubler too. Diff: blank = same word; `root` = only the root letters differ, the affixes and the join rules that fired are the same; **join** = an affix spelling or the join rules that fired differ too.

| seed | sounds | root sounds | plan | legacy | fitted-pair-trigram | diff | root as each writer wrote it (legacy / fitted-pair-trigram) | steps after the writer (legacy / fitted-pair-trigram) |
|---|---|---|---|---|---|---|---|---|
| 1804000 | /ˈhɛkˌneɪndʒd/ | ˈh ɛ k . ˌn eɪ n dʒ | root + -ed | hecnang·ed | hechnang·ed | root | hecnange / hechnange | drop-silent-e / drop-silent-e |
| 1804001 | /ˌɪnˈʃɔr.dæg.ləs/ | ˈʃ ɔ r . d æ g | in- + root + -less | in·shaurdag·less | in·shordag·less | root | shaurdag / shordag | – / – |
| 1804004 | /ˈtʰɚʒ.ɚ.ɪŋ/ | ˈt ɚ ʒ . ɚ | root + -ing | terzer·ing | terrsur·ing | **join** | terzer / terrsure | – / drop-silent-e |
| 1804005 | /hɛlps/ | ˈh ɛ l p | root + -s | help·s | hellp·s | **join** | help / hellp | – / budget-exceeded-cap-skipped |
| 1804008 | /ˌpʰræˈʃʌn.əs/ | ˈp r æ . ˈʃ ʌ n | root + -ous | prashon·ous | prashun·ous | root | prashon / prashun | – / – |
| 1804011 | /ˈdɑn.tʰɚd.ɪd/ | ˈd ɑ n . t ɚ d | root + -ed | dontured·ed | donterd·ed | root | dontured / donterd | – / – |
| 1804012 | /ˌrɪˈtɛkts/ | ˈt ɛ k t | re- + root + -s | re·tect·s | re·tect·s |  | tect / tect | – / – |
| 1804013 | /ˈkʰi:.dɚʒ.eɪz/ | ˈk i: . d ɚ ʒ . eɪ | root + -s | kedursay·s | chedersiay·s | **join** | kedursay / chedersiay | – / budget-exceeded-cap-skipped |
| 1804016 | /ˈɪ.stuz/ | ˈɪ . s t u | root + -s | istew·s | estu·s | root | istew / estu | – / – |
| 1804017 | /ˈɛˌni:t.ɪd/ | ˈɛ . ˌn i: t | root + -ed | eneat·ed | anyt·ed | root | eneat / anyt | – / – |
| 1804018 | /ˈkʰlɚˌni:z/ | ˈk l ɚ . ˌn i: | root + -s (es) | clurni·es | clerni·s | **join** | clurny / clerni | y-to-i, suffix-spelled-es / – |
| 1804019 | /kʰəˈnɪ.kʰeɪz/ | k ə . ˈn ɪ . k eɪ | root + -s | cannikey·s | conique·s | root | cannikey / conique | – / – |
| 1804020 | /ən.taɪmˈpʰʌ.dənts/ | ə n . t aɪ m . ˈp ʌ . d ə n t | root + -s | antimepodant·s | untimepuddent·s | root | antimepodant / untimepuddent | – / – |
| 1804023 | /ˈbeɪ.stɛdz/ | ˈb eɪ . s t ɛ d | root + -s | basted·s | bastead·s | root | basted / bastead | – / – |
| 1804025 | /ˈlʌdʒ.ɪz/ | ˈl ʌ dʒ | root + -s (es) | log·es | ludg·es | root | loge / ludge | drop-silent-e / drop-silent-e |
| 1804026 | /pʰri:dz/ | ˈp r i: d | root + -s | prede·s | prede·s |  | prede / prede | – / – |
| 1804028 | /ˈrʌŋk.sɛr.ɪŋ/ | ˈr ʌ ŋ k . s ɛ r | root + -ing | runksear·ing | runkssar·ing | **join** | runksear / runkssare | – / drop-silent-e |
| 1804029 | /ˈglɪˌstɪŋ.i:.ɪŋ/ | ˈg l ɪ . ˌs t ɪ ŋ . i: | root + -ing | glistinguy·ing | glistingy·ing | root | glistinguy / glistingy | – / – |
| 1804030 | /ˌɪmˈmɑ.ðɚd/ | ˈm ɑ . ð ɚ | in (im)- + root + -ed | im·mather·ed | im·mother·ed | root | mather / mother | – / – |
| 1804031 | /ˈhaɪz.ɪŋ/ | ˈh aɪ z | root + -ing | his·ing | his·ing |  | hise / his | drop-silent-e / – |
| 1804032 | /ˈbæ.stɚmz/ | ˈb æ . s t ɚ m | root + -s | basturem·s | basterm·s | root | basturem / basterm | – / – |
| 1804034 | /ˌpʰri:ˈrʌn.deɪ/ | ˈr ʌ n . d eɪ | pre- + root | pre·rundai | pre·runday | root | rundai / runday | – / – |
| 1804035 | /ˈrʌst.ɪŋ/ | ˈr ʌ s t | root + -ing | rost·ing | rust·ing | root | rost / rust | – / – |
| 1804037 | /ˈkʰrɑ.tʰɪns.li:/ | ˈk r ɑ . t ɪ n s | root + -ly | crotins·ly | crotince·ly | root | crotins / crotince | – / – |
| 1804040 | /ˈkʰwɪ.kə.tʰrəz/ | ˈk w ɪ . k ə . t r ɔ | root + -s | quicutro·s | quicketraw·s | root | quicutro / quicketraw | – / – |
| 1804042 | /ˈkʰʌˌluts/ | ˈk ʌ . ˌl u t | root + -s | colute·s | colute·s |  | colute / colute | – / – |
| 1804044 | /ˈkʰæˌskreɪdz/ | ˈk æ . ˌs k r eɪ d | root + -s | cascrade·s | cascrade·s |  | cascrade / cascrade | – / – |
| 1804045 | /ˌfɔrˈdi:ns.ɪz/ | ˌf ɔ r . ˈd i: n s | root + -s (es) | fordeans·es | fordeanc·es | **join** | fordeans / fordeance | – / drop-silent-e |
| 1804047 | /ˈbæ.tʰəns.ɪz/ | ˈb æ . t ə n s | root + -s (es) | battans·es | battenc·es | **join** | batans / battence | medial-onset-doubler / drop-silent-e |
| 1804049 | /ˈstuld.nəs/ | ˈs t u l d | root + -ness | stoold·ness | stuled·ness | root | stoold / stuled | – / – |
| 1804052 | /ˈɪn.tɚz/ | ˈɪ n . t ɚ | root + -s | intre·s | inter·s | root | intre / inter | – / – |
| 1804053 | /ˈəʊ.vɚˌstæk/ | ˈs t æ k | over- + root | over·stack | over·stack |  | stack / stack | – / – |
| 1804055 | /ˈfɛtʃ.əz/ | ˈf ɛ tʃ | root + -s (es) | fech·es | fetch·es | root | fech / fetch | – / – |
| 1804057 | /ˈsli:t.li:/ | ˈs l i: t | root + -ly | sleat·ly | sleat·ly |  | sleat / sleat | – / – |
| 1804060 | /pʰi:mz/ | ˈp i: m | root + -s | peam·s | peam·s |  | peam / peam | – / – |
| 1804061 | /ˈəʊ.vɚ.əˌfeɪ.ʃəl/ | æ . ˈf eɪ . ʃ ə l | over- + root | over·afaeshal | over·affacial | root | afaeshal / affacial | – / – |
| 1804063 | /ˈɑr.dɪˌtəʊdz/ | ˈɑ r . d ɪ . ˌt əʊ d | root + -s | orditode·s | ardetoed·s | root | orditode / ardetoed | – / – |
| 1804064 | /ˌrɪˈsəʊ.ləz/ | ˈs əʊ . l ə | re- + root + -s | re·sowla·s | re·sola·s | root | sowla / sola | – / – |
| 1804065 | /ˈseɪnt.ə.bəl/ | ˈs eɪ n t | root + -able | saint·able | seint·able | root | saint / seint | – / – |
| 1804068 | /pʰɪks/ | ˈp ɪ k | root + -s | pick·s | pic·s | root | pick / pic | – / – |
| 1804069 | /ˈaʊnt.ɚ/ | ˈaʊ n t | root + -er | ownt·er | ount·er | root | ownt / ount | – / – |
| 1804072 | /ˈɚdˌhægd/ | ˈɚ d . ˌh æ g | root + -ed | urdhagg·ed | irdhagg·ed | root | urdhag / irdhag | double-consonant / double-consonant |
| 1804074 | /ˈɪ.ʃeɪt.ɪd/ | ˈɪ . ʃ eɪ t | root + -ed | ishat·ed | issat·ed | root | ishate / issate | drop-silent-e / drop-silent-e |
| 1804080 | /ˈmɚb.məz/ | ˈm ɚ b . m ə | root + -s | murbma·s | morbma·s | root | murbma / morbma | – / – |
| 1804082 | /məʊlz/ | ˈm əʊ l | root + -s | mole·s | mole·s |  | mole / mole | – / – |
| 1804083 | /ˈlaɪnd.səz.əz/ | ˈl aɪ n d . s ə z | root + -s (es) | lindsas·es | lindsas·es |  | lindsas / lindsas | – / – |
| 1804087 | /ˌrɪˈɛ.raɪ.pʰɪ.ni:/ | ˈɛ . r aɪ . p ɛ . n i: | re- + root | re·eripeny | re·eripenny | root | eripeny / eripenny | – / – |
| 1804090 | /ˈdɛs.ɪŋ/ | ˈd ɛ s | root + -ing | dess·ing | dess·ing |  | dess / dess | – / – |

Same word: 11. Root only: 30. Join too: 7. Error: 0.
Self-checks failed: 0.
