# Whole-word packet, seeds from 1904000

Writer compared with legacy: `fitted-pair-trigram`. 48 affixed words, the first from seed 1904000 on, in seed order (98 seeds read, bare words skipped).
Sounds are held fixed: the root is the default generator's, and the second writer spells that same root on the selected attempt's spell stream. Its word then goes through the steps that run after the writer (affix rules, join rules, consonant-letter cap). The medial onset doubler is off for the second writer, as a fitted writer's config has it.

Parts are joined with `·`. The column with the root as each writer wrote it shows the root before any step after the writer; for legacy it is before the medial onset doubler too. Diff: blank = same word; `root` = only the root letters differ, the affixes and the join rules that fired are the same; **join** = an affix spelling or the join rules that fired differ too.

| seed | sounds | root sounds | plan | legacy | fitted-pair-trigram | diff | root as each writer wrote it (legacy / fitted-pair-trigram) | steps after the writer (legacy / fitted-pair-trigram) |
|---|---|---|---|---|---|---|---|---|
| 1904000 | /ˈkʰɪ.tʰɪn.duz/ | ˈk ɪ . t ɛ n . d u | root + -s | kittendue·s | kitendue·s | root | kitendue / kitendue | medial-onset-doubler / – |
| 1904003 | /glaɪdz/ | ˈg l aɪ d | root + -s | glide·s | glide·s |  | glide / glide | – / – |
| 1904004 | /fæˈkʰɪn.ɚ/ | f æ . ˈk ɪ n | root + -er | fackinn·er | phakinn·er | root | fackin / phakin | double-consonant / double-consonant |
| 1904005 | /ˈflʌb.li:/ | ˈf l ʌ b | root + -ly | flob·ly | flub·ly | root | flob / flub | – / – |
| 1904009 | /ˈɚ.neɪdz/ | ˈɚ . n eɪ d | root + -s | ernade·s | ernade·s |  | ernade / ernade | – / – |
| 1904010 | /kʰɔˈreɪ.kʰəd/ | k ɔ . ˈr eɪ . k ə | root + -ed | coraik·ed | coureaka·ed | **join** | coraike / coureaka | drop-silent-e / – |
| 1904011 | /rəˈnəʊ.ʃən.ɪŋ/ | r ə . ˈn əʊ . ʃ ə n | root + -ing | ranoeshan·ing | reneotion·ing | root | ranoeshan / reneotion | – / – |
| 1904014 | /ˈrɛkˌʃɑz/ | ˈr ɛ k . ˌʃ ɑ | root + -s | recsha·s | reksha·s | root | recsha / reksha | – / – |
| 1904021 | /ˈdʒɪ.li:z.ɪz/ | ˈdʒ ɪ . l i: z | root + -s (es) | gileas·es | jilies·es | root | gileas / jilies | – / – |
| 1904022 | /ˈvaɪtˌhænz/ | ˈv aɪ t . ˌh æ n | root + -s | vitehan·s | vithan·s | root | vitehan / vithan | – / – |
| 1904024 | /ˈpʰlʌst.ɪz.əm/ | ˈp l ʌ s t | root + -ism | plost·ism | plust·ism | root | plost / plust | – / – |
| 1904029 | /əˈkeɪnt.ɪd/ | ə . ˈk eɪ n t | root + -ed | acaint·ed | acant·ed | root | acaint / acant | – / – |
| 1904033 | /ˈtʰɛ.zə.dʒɪgz/ | ˈt ɛ . z ə . dʒ ɪ g | root + -s | tezigig·s | tesogig·s | root | tezigig / tesogig | – / – |
| 1904034 | /ˈrəʊ.li:z/ | ˈr əʊ . l i: | root + -s (es) | rowli·es | roli·es | root | rowly / roly | y-to-i, suffix-spelled-es / y-to-i, suffix-spelled-es |
| 1904036 | /ˌlæˈli:dz/ | ˌl æ . ˈl i: d | root + -s | lalede·s | lalid·s | root | lalede / lalid | – / – |
| 1904037 | /ˌɪnˈkeɪn/ | ˈk eɪ n | in- + root | in·cain | in·cane | root | cain / cane | – / – |
| 1904038 | /fɔrmz/ | ˈf ɔ r m | root + -s | form·s | form·s |  | form / form | – / – |
| 1904040 | /ˈɛnˌtʰræʃt/ | ˈɛ n . ˌt r æ ʃ | root + -ed | entrash·ed | entrash·ed |  | entrash / entrash | – / – |
| 1904042 | /ˈpʰri:ld.ɪŋ/ | ˈp r i: l d | root + -ing | preeld·ing | prield·ing | root | preeld / prield | – / – |
| 1904044 | /ˈnɑ.kəks.ə.bəl/ | ˈn ɑ . k ɑ k s | root + -able | nacocks·able | nocox·able | root | nacocks / nocox | – / – |
| 1904046 | /ˈkʰæl.təd/ | ˈk æ l . t ə | root + -ed | calta·ed | calta·ed |  | calta / calta | – / – |
| 1904047 | /ˈtʰeɪ.ʃəd/ | ˈt eɪ . ʃ ə | root + -ed | tasha·ed | tacea·ed | **join** | tasha / tacea | – / budget-exceeded-cap-skipped |
| 1904052 | /ˈtʰɛk.ʃən.ɪŋ/ | ˈt ɛ k . ʃ ə n | root + -ing | tecshan·ing | tection·ing | root | tecshan / tection | – / – |
| 1904053 | /ˈpʰæ.zeɪs.tʃi:.ɪŋ/ | ˈp æ . z eɪ s . tʃ i: | root + -ing | pazeaschy·ing | pazeschy·ing | root | pazeaschy / pazeschy | – / – |
| 1904054 | /ˈhɪn.kɚ.dəz/ | ˈh ɪ n . k ɚ . d ə | root + -s | hincorda·s | hincurda·s | root | hincorda / hincurda | – / – |
| 1904056 | /ˈkʰlæt.nəs/ | ˈk l æ t | root + -ness | clat·ness | clat·ness |  | clat / clat | – / – |
| 1904058 | /ˈtʰɪnt.ə.bəl/ | ˈt ɪ n t | root + -able | tint·able | tint·able |  | tint / tint | – / – |
| 1904059 | /ˈfɑ.dʒəˌtʰɪŋz/ | ˈf ɑ . dʒ ə . ˌt ɪ ŋ | root + -s | fodgeting·s | fogeting·s | root | fojeting / fogeting | medial-onset-doubler / – |
| 1904061 | /ˈdrɪ.leɪd.ɪd/ | ˈd r ɪ . l eɪ d | root + -ed | drilaid·ed | dreallad·ed | **join** | drilaid / dreallade | – / drop-silent-e |
| 1904063 | /pʰʊkt/ | ˈp ʊ k | root + -ed | pook·ed | puck·ed | root | pook / puck | – / – |
| 1904064 | /ˈpʰɛpˌmeɪndʒ.ɪz/ | ˈp ɛ p . ˌm eɪ n dʒ | root + -s (es) | pepmang·es | pepmang·es |  | pepmange / pepmange | drop-silent-e / drop-silent-e |
| 1904066 | /ˈʃɚt.ɪst/ | ˈʃ ɚ t | root + -est | ciurt·est | shirt·est | root | ciurt / shirt | – / – |
| 1904068 | /ˈpʰɪ.rə.pləʊld.aɪz/ | ˈp ɪ . r ɪ . p l əʊ l d | root + -ize | piriplold·ize | piriplold·ize |  | piriplold / piriplold | – / – |
| 1904069 | /ˈgulˌtʰeɪt.ɚ/ | ˈg u l . ˌt eɪ t | root + -er | guletat·er | goultat·er | root | guletate / goultate | drop-silent-e / drop-silent-e |
| 1904072 | /ˌrɪˈɛbˌzudz/ | ˈɛ b . ˌz u d | re- + root + -s | re·ebzude·s | re·ebzood·s | root | ebzude / ebzood | – / – |
| 1904074 | /ˈɪ.gə.nəlz/ | ˈɪ . g ə . n ə l | root + -s | iganal·s | igonal·s | root | iganal / igonal | – / – |
| 1904075 | /ˈtʃɪ.kʰeɪn.li:/ | ˈtʃ ɪ . k eɪ n | root + -ly | chicane·ly | chicane·ly |  | chicane / chicane | – / – |
| 1904077 | /ˈmaɪm.bəz/ | ˈm aɪ m . b ə | root + -s | mimeba·s | maemba·s | root | mimeba / maemba | – / – |
| 1904079 | /ˈwaɪl.tə.əz.əm/ | ˈw aɪ l . t ə | root + -ism | wileta·ism | wilta·ism | root | wileta / wilta | – / – |
| 1904080 | /ˌʌnˈmup/ | ˈm u p | un- + root | un·mupe | un·moop | root | mupe / moop | – / – |
| 1904081 | /ˈsləʊt.lənz/ | ˈs l əʊ t . l ə n | root + -s | slotelan·s | sloatlan·s | root | slotelan / sloatlan | – / – |
| 1904084 | /ˈɛˌrəʊlz/ | ˈɛ . ˌr əʊ l | root + -s | erole·s | aeroll·s | root | erole / aeroll | – / – |
| 1904088 | /ˈkʰri:ld.ɪd/ | ˈk r i: l d | root + -ed | creeld·ed | creld·ed | root | creeld / creld | – / – |
| 1904090 | /ˌrɪˈkʰrɛl/ | ˈk r ɛ l | re- + root | re·crel | re·crell | root | crel / crell | – / – |
| 1904092 | /ˈpʰɑ.ni:.kʰwɛts/ | ˈp ɑ . n i: . k w ɛ t | root + -s | panequet·s | ponequette·s | root | panequet / ponequette | – / – |
| 1904093 | /ˌʌnˈlut/ | ˈl u t | un- + root | un·loot | un·loot |  | loot / loot | – / – |
| 1904096 | /stɑks/ | ˈs t ɑ k | root + -s | stauke·s | stock·s | root | stauke / stock | – / – |
| 1904097 | /ˈri:s.tʃaɪz/ | ˈr i: s . tʃ aɪ | root + -s (es) | reaschi·es | reschi·s | **join** | reaschy / reschi | y-to-i, suffix-spelled-es / – |

Same word: 11. Root only: 33. Join too: 4. Error: 0.
Self-checks failed: 0.
