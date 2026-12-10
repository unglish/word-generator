# W6 review packet: today's words beside the trigram's, at 0bfe02e1

Head of PR #614, which carries #612 and #613. The left column is today's default generator with #612's join fix. The right column is the same config with the trigram writer. 192 seeds in four runs of 48, every seed in order, the same seeds as `archive/issue-604-end-to-end-words`.

## End-to-end words, seeds 2604000 to 2604047

Public API, default options, `trace: true`. Left: the default generator. Right: the same config with `writer: "fitted-pair-trigram"`, no gap spellings and no medial onset doubler, as `docs/fitted-writer.md` sets a fitted writer. Each writer picks its own roots, so a row's two words share only the seed. Every seed in order.

| Seed | Today: sounds | Today | fitted-pair-trigram: sounds | fitted-pair-trigram | Parts (today / fitted-pair-trigram) |
| --- | --- | --- | --- | --- | --- |
| 2604000 | /ˈɪˌtʰɛ.strɪs/ | ittestris | /ˈɪˌtʰɛ.strɪs/ | etestress | root / root |
| 2604001 | /ˌɛˈtʰeɪʒ.məl/ | etaizmal | /ˌɛˈtʰeɪʒ.məl/ | etasimal | root / root |
| 2604002 | /ˈrɪk.stəb/ | rixtob | /ˈrɪk.stəb/ | rextub | root / root |
| 2604003 | /ˈpʰæ.ʃəz/ | pashas | /ˈpʰæ.ʃəz/ | pacias | root + -s / root + -s |
| 2604004 | /ˈɚ.lənd/ | urlaned | /ˈɚ.lənd/ | earlained | root + -ed / root + -ed |
| 2604005 | /daʊzd/ | dowsed | /ˈlʊd.ɪd/ | looded | root + -ed / root + -ed |
| 2604006 | /ˈlɛ.ri:ld/ | lerield | /ˈlɛ.ri:ld/ | laireald | root / root |
| 2604007 | /əˈkʰweɪ.ʃɪks/ | iquaiscics | /əˈkʰweɪ.ʃɪks/ | equashics | root + -s / root + -s |
| 2604008 | /ˈkʰæ.sənd/ | casand | /ˈkʰæ.sənd/ | cassand | root / root |
| 2604009 | /ˈkʰɚndz.ɪŋ/ | kerndsing | /ˈmɚlpt.ɪŋ/ | mirlpting | root + -ing / root + -ing |
| 2604010 | /maɪts/ | mights | /maɪts/ | mites | root + -s / root + -s |
| 2604011 | /æˈnɪ.ʃət/ | annitiat | /æˈnɪ.ʃət/ | aniciet | root / root |
| 2604012 | /ˈəʊ.vɚˌtʰʌv.li:/ | overtovely | /ˈəʊ.vɚˌtʰʌv.li:/ | overtovely | over- + root + -ly / over- + root + -ly |
| 2604013 | /ˈsɪn.jət/ | cinyat | /ˈreɪt.laɪz/ | ratelize | root / root |
| 2604014 | /ˈwɑˌnɑrm/ | wanarm | /ˈwɑˌnɑrm/ | wonarm | root / root |
| 2604015 | /ˈæ.fɚn/ | afern | /ˈʌ.fəl/ | uffle | root / root |
| 2604016 | /æˈsɪˌleɪt/ | acilate | /ˈæ.tʰə.nəl/ | attinal | root / root |
| 2604017 | /ˈaɪmˌpʰæ.li:nθ/ | impalienth | /ˈaɪmˌpʰæ.li:nθ/ | impallenth | root / root |
| 2604018 | /ˈkʰi:ʒ.un/ | kezune | /ˈlɑˌmɔl/ | lamall | root / root |
| 2604019 | /ˈmɛnˌdʒɔɪz/ | menjoys | /ˈpʰəʊl.ji:z/ | polyees | root + -s / root + -s |
| 2604020 | /ˌsuˈpʰleɪ.ʃə/ | supleatia | /ˌsuˈpʰleɪ.ʃə/ | suplacia | root / root |
| 2604021 | /kʰəˈnɛk/ | caneak | /kʰəˈnɛk/ | coneck | root / root |
| 2604022 | /ˈbaɪ.həˌdʒɪt.ɪŋ/ | biehigitting | /ˈbaɪ.həˌdʒɪt.ɪŋ/ | buyhagitting | root + -ing / root + -ing |
| 2604023 | /ˈsæ.sɪk/ | sacick | /ˈkʰu.kʰən/ | kooken | root / root |
| 2604024 | /ˈmɛ.hi:n/ | mehean | /ˈbu.pəd/ | boopid | root / root |
| 2604025 | /ˈnɑ.faɪl.ɪŋ/ | nofiling | /ˈnɑ.faɪl.ɪŋ/ | nophiling | root + -ing / root + -ing |
| 2604026 | /ˈlɔɪ.lə.faɪz/ | loilafies | /ˈlɔɪ.lə.faɪz/ | loilefies | root + -s / root + -s |
| 2604027 | /ˈhæˌdi:ld/ | hadeald | /ˈhæˌdi:ld/ | hadield | root / root |
| 2604028 | /ˈsaɪ.feɪ/ | siefay | /ˈsaɪ.feɪ/ | siphe | root / root |
| 2604029 | /ˈkʰlænˌtʰɪld.ɪd/ | clantilded | /ˈkʰlænˌtʰɪld.ɪd/ | clantelded | root + -ed / root + -ed |
| 2604030 | /ˈɪˌbəʊp/ | ibope | /ˈɪˌbəʊp/ | ebope | root / root |
| 2604031 | /ˈdɛn.ʃə/ | dencia | /ˌsʌˈkʰwɔ/ | suckwhaw | root / root |
| 2604032 | /ˈgɑr.bɚt/ | garbert | /ˈgɑr.bɚt/ | garbert | root / root |
| 2604033 | /ˈbaɪf.tɚ.ɪŋ/ | bifeturing | /ˈgɪl.sə.ɪŋ/ | gillsaing | root + -ing / root + -ing |
| 2604034 | /ˈsæp.ʃəm/ | sapsham | /ˈsæp.ʃəm/ | saptiom | root / root |
| 2604035 | /ˈju.ʃət/ | yushat | /ˈju.ʃət/ | utiate | root / root |
| 2604036 | /ˈslɛ.nə.dɚft/ | slennadurfed | /ˈslɛ.nə.dɚft/ | slenadorffed | root + -ed / root + -ed |
| 2604037 | /bi:f/ | beef | /bi:f/ | beef | root / root |
| 2604038 | /ˈeɪn.dəz/ | anedas | /ˈɪn.saɪz/ | inseyes | root + -s / root + -s |
| 2604039 | /ˌlæmˈbʌvd/ | lamboved | /ˌlæmˈbʌvd/ | lamboved | root + -ed / root + -ed |
| 2604040 | /nɪˈkʰeɪf.tɪŋ/ | nicaifting | /nɪˈkʰeɪf.tɪŋ/ | nicafeting | root / root |
| 2604041 | /ˌlaɪˈgrɪsps/ | ligrisps | /ˌlaɪˈgrɪsps/ | ligrisps | root + -s / root + -s |
| 2604042 | /ˈaʊtˌhi:ld.əd/ | outheelded | /ˈaʊtˌhi:ld.əd/ | outhelded | out- + root + -ed / out- + root + -ed |
| 2604043 | /ˈðɛ.vɚdʒ.ɪz/ | theverdges | /ˈðɛ.vɚdʒ.ɪz/ | thevernges | root + -s / root + -s |
| 2604044 | /ˌrɪˈdɑrn/ | redorn | /ˌrɪˈdɑrn/ | redarn | re- + root / re- + root |
| 2604045 | /ˈnu.sɪŋ/ | nucing | /ˈnu.sɪŋ/ | newsing | root / root |
| 2604046 | /ˈwɑ.grəlm/ | wogralm | /ˈwɑ.grəlm/ | wogrlem | root / root |
| 2604047 | /ˈʃɛs.əz/ | shesses | /dɔrz/ | doors | root + -s / root + -s |

Same sounds in both columns: 35 of 48.

## End-to-end words, seeds 2704000 to 2704047

Public API, default options, `trace: true`. Left: the default generator. Right: the same config with `writer: "fitted-pair-trigram"`, no gap spellings and no medial onset doubler, as `docs/fitted-writer.md` sets a fitted writer. Each writer picks its own roots, so a row's two words share only the seed. Every seed in order.

| Seed | Today: sounds | Today | fitted-pair-trigram: sounds | fitted-pair-trigram | Parts (today / fitted-pair-trigram) |
| --- | --- | --- | --- | --- | --- |
| 2704000 | /luz/ | loos | /luz/ | lieus | root + -s / root + -s |
| 2704001 | /ˈstɑm.pʰə.bəns.ɪŋ/ | stampabansing | /ˈstɑm.pʰə.bəns.ɪŋ/ | stompabancing | root + -ing / root + -ing |
| 2704002 | /lɪˈtʰɔr.waɪt/ | litorwight | /lɪˈtʰɔr.waɪt/ | litorwite | root / root |
| 2704003 | /ˈwɪ.næˌpəʊf/ | winapoaf | /ˈwɪ.næˌpəʊf/ | winapoff | root / root |
| 2704004 | /ˈdʒɪm.bəm/ | jimbam | /ˈdʒɪm.bəm/ | gymbum | root / root |
| 2704005 | /ˈtʰæ.li:n/ | taleen | /ˈtʰæ.li:n/ | tallen | root / root |
| 2704006 | /ˈsɛ.kʰə.sɪmz/ | cecasims | /ˈsɛ.kʰə.sɪmz/ | secacyms | root + -s / root + -s |
| 2704007 | /ˈsɑr.trəts/ | sartrats | /ˈdʒʌŋk.saɪts/ | junksites | root + -s / root + -s |
| 2704008 | /ˌpʰæˈtʰɪŋkts/ | patinkts | /ˌpʰæˈtʰɪŋkts/ | patincts | root + -s / root + -s |
| 2704009 | /ˌdʒɪˈkʰɚʒ.əl/ | gikergel | /ˌdʒɪˈkʰɚʒ.əl/ | gicursial | root / root |
| 2704010 | /ˈkʰwɪˌdɪʃ.əz/ | quidishes | /ˈkʰwɪˌdɪʃ.əz/ | quidishes | root + -s / root + -s |
| 2704011 | /ˈkʰeɪl.də/ | chaleda | /ˈkʰeɪl.də/ | chalde | root / root |
| 2704012 | /gleɪz/ | glays | /gleɪz/ | glays | root + -s / root + -s |
| 2704013 | /ˈskɑrkˌstɛt/ | scarxtet | /ˈskɑrkˌstɛt/ | scarkstet | root / root |
| 2704014 | /dæks/ | dacks | /wɛrz/ | wares | root + -s / root + -s |
| 2704015 | /tʰrɛ.lɪˈlæ.nɪst/ | trelillanist | /tʰrɛ.lɪˈlæ.nɪst/ | trelilanist | root / root |
| 2704016 | /ˈpɑn.grut.əd/ | pongruted | /ˈpɑn.grut.əd/ | pongruted | root + -ed / root + -ed |
| 2704017 | /ˈdɛ.dud/ | dedewed | /ˈdɛ.dud/ | deadued | root + -ed / root + -ed |
| 2704018 | /ˌɪmˈbaɪtˌlaɪz/ | imbitelise | /ˌɪnˌsænˈtʰɛl/ | insantel | in- + root / in- + root |
| 2704019 | /ˌrɛnˈjeɪt.əl/ | renyaital | /ˌrɛnˈjeɪt.əl/ | renatal | root + -al / root + -al |
| 2704020 | /ˌɛ.rə.tʰɚˈbæs.nəs/ | ereterbasness | /ˌɛ.rə.tʰɚˈbæs.nəs/ | araterbassness | root + -ness / root + -ness |
| 2704021 | /wɚts/ | werts | /wɚts/ | whirts | root + -s / root + -s |
| 2704022 | /ˈdi:ˌspɛk/ | despeck | /ˈdi:ˌspɛk/ | despeck | root / root |
| 2704023 | /kʰəˈveɪʒ.əʊ.bɪn.ɚ/ | covaigeowbener | /kʰəˈveɪʒ.əʊ.bɪn.ɚ/ | covaziobener | root + -er / root + -er |
| 2704024 | /ˈmʌ.lɚdʒ/ | mullurge | /ˈkaʊ.dən/ | kaoden | root / root |
| 2704025 | /ˈpʰɪn.jəz/ | pinyas | /ˈpʰɪn.jəz/ | pinias | root / root |
| 2704026 | /ʃəʊˈmɪd.nəs/ | shomidnas | /ˈhaɪ.brə.kʰəs/ | hibricus | root / root |
| 2704027 | /ˈdɪn.freɪts/ | dinfrates | /ˈdɪn.freɪts/ | denfrates | root + -s / root + -s |
| 2704028 | /ˈhaɪ.məˌlɛ.təp.ɪŋ/ | himalletiping | /ˈhaɪ.məˌlɛ.təp.ɪŋ/ | hymelettiping | root + -ing / root + -ing |
| 2704029 | /ˈdəʊl.əs/ | dolous | /ˈdəʊl.əs/ | dolous | root + -ous / root + -ous |
| 2704030 | /ˌaɪ.pɔ.ri:ˈməʊ.kʰə/ | iporemowca | /ˌaɪ.pɔ.ri:ˈməʊ.kʰə/ | eyeporemocha | root / root |
| 2704031 | /ˌbaʊˈli:/ | boulee | /ˈlʌ.kɚ/ | lucker | root / root |
| 2704032 | /ˈslɔɪd.nəs/ | sloidness | /ˈslɔɪd.nəs/ | sloyedness | root + -ness / root + -ness |
| 2704033 | /ə.məˈfɚn/ | imefern | /ə.məˈfɚn/ | immifern | root / root |
| 2704034 | /gli:rd/ | glered | /gli:rd/ | gleared | root + -ed / root + -ed |
| 2704035 | /ˈtʰɑ.nə.ləs.ɪz/ | tanalases | /ˈtʰɑ.nə.ləs.ɪz/ | tonolises | root + -s / root + -s |
| 2704036 | /ˈkʰɑdˌstɑp/ | codstap | /ˈkʰɑdˌstɑp/ | caudstop | root / root |
| 2704037 | /ˈvɪ.ʃəl/ | vishal | /ˈvɪ.ʃəl/ | vicial | root / root |
| 2704038 | /ˈsɛk.tɚpt/ | secterped | /ˈsɛk.tɚpt/ | secturped | root + -ed / root + -ed |
| 2704039 | /əkˈtʰeɪ.ni:l.ɪŋ/ | uctayneeling | /əkˈtʰeɪ.ni:l.ɪŋ/ | uctaneling | root + -ing / root + -ing |
| 2704040 | /pʰrɪˈkʰeɪn/ | pricane | /pʰrɪˈkʰeɪn/ | pricane | root / root |
| 2704041 | /ˈbæm.bən/ | bambon | /ˈbæm.bən/ | bamban | root / root |
| 2704042 | /ˈhɛˌræʃ/ | herash | /ˈhɛˌræʃ/ | hairash | root / root |
| 2704043 | /ˈpʰɚk.tə/ | percta | /ˈræk.tə/ | rackta | root / root |
| 2704044 | /leɪndʒd/ | langed | /leɪndʒd/ | langed | root + -ed / root + -ed |
| 2704045 | /fəˌskrɛˈmaɪ.ləst/ | fiscremilast | /fəˌskrɛˈmaɪ.ləst/ | fiscremilist | root / root |
| 2704046 | /ˈwæ.pʰɚ.ɪŋ/ | wapuring | /ˈtʰɛ.kɚ.ɪŋ/ | techoring | root + -ing / root + -ing |
| 2704047 | /ˈpʰɛˌsu/ | pesue | /bʊˈlaɪ/ | bulleye | root / root |

Same sounds in both columns: 39 of 48.

## End-to-end words, seeds 2804000 to 2804047

Public API, default options, `trace: true`. Left: the default generator. Right: the same config with `writer: "fitted-pair-trigram"`, no gap spellings and no medial onset doubler, as `docs/fitted-writer.md` sets a fitted writer. Each writer picks its own roots, so a row's two words share only the seed. Every seed in order.

| Seed | Today: sounds | Today | fitted-pair-trigram: sounds | fitted-pair-trigram | Parts (today / fitted-pair-trigram) |
| --- | --- | --- | --- | --- | --- |
| 2804000 | /haɪd/ | hied | /pʰeɪd/ | payed | root + -ed / root + -ed |
| 2804001 | /ˈlæn.ʃə/ | lansha | /ˈlæn.ʃə/ | lancia | root / root |
| 2804002 | /ˈrɪ.bælvd/ | ribbalved | /ˈrɪ.bælvd/ | reballved | root + -ed / root + -ed |
| 2804003 | /ˈkʰæs.ɪŋ/ | cassing | /ˈkʰæs.ɪŋ/ | cassing | root + -ing / root + -ing |
| 2804004 | /ˈmɛ.rɪˌrɪ.vɛ.məp/ | mererriveamap | /ˈpʰɚ.gə.ni:.ləʊ.ʃən/ | pergoneilocean | root / root |
| 2804005 | /ˈɪŋˌeɪt/ | ingate | /ˈɪŋˌeɪt/ | ingate | root / root |
| 2804006 | /ˈbrum.fəz/ | brumefas | /ˈbrum.fəz/ | broomfas | root + -s / root + -s |
| 2804007 | /ˈrʌŋ.i:/ | runguy | /ˈfɛ.və/ | pheava | root / root |
| 2804008 | /brəˈfɪk/ | briphick | /brəˈfɪk/ | brifick | root / root |
| 2804009 | /ˈməʊl.tʰəl.li:/ | moletally | /ˈməʊl.tʰəl.li:/ | moltilely | root + -ly / root + -ly |
| 2804010 | /twaɪks/ | twikes | /twaɪks/ | twikes | root + -s / root + -s |
| 2804011 | /kʰɑˈpɔɪz/ | capois | /kʰɑˈpɔɪz/ | copoise | root / root |
| 2804012 | /dʒəˈsteɪn.dəld/ | jostaindaled | /dʒəˈsteɪn.dəld/ | justaindled | root + -ed / root + -ed |
| 2804013 | /ˈhæ.ʃən.drɪʃ.ɪz/ | hashendrishes | /ˌmɪnˈtʰi:m.peɪks/ | mintimpaics | root + -s / root + -s |
| 2804014 | /ˈkʰeɪ.mɪˌkʰwɑnz/ | chaemiquons | /nəˈʃɛm.pʰɪʃ.ɪz/ | nishempishes | root + -s / root + -s |
| 2804015 | /daɪl/ | dile | /daɪl/ | dile | root / root |
| 2804016 | /ˈhɛn.dʒɪ.kənd/ | hengicand | /ˈhɛn.dʒɪ.kənd/ | hengicand | root / root |
| 2804017 | /ˈfɔrm.ɚ/ | former | /ˈfɔrm.ɚ/ | former | root + -er / root + -er |
| 2804018 | /pʰɑʃ/ | pash | /pʰɑʃ/ | posh | root / root |
| 2804019 | /ˈdaɪ.lɪ.bi:/ | dileby | /ˈdaɪ.lɪ.bi:/ | dilebie | root / root |
| 2804020 | /ˈfeɪt.ɪd/ | fated | /ˈfeɪt.ɪd/ | fated | root + -ed / root + -ed |
| 2804021 | /ˈstəʊ.keɪ.ɚ/ | stokeyer | /ˌsti:ˈləʊ.ɚ/ | steelower | root + -er / root + -er |
| 2804022 | /ˈræf.spəld/ | rafspaled | /ˈræf.spəld/ | raffspeled | root + -ed / root + -ed |
| 2804023 | /hɚnˈfɪks/ | hurnfics | /hɚnˈfɪks/ | hernfics | root + -s / root + -s |
| 2804024 | /ˈhæ.li:ks/ | haleeks | /ˈhæ.li:ks/ | hallics | root + -s / root + -s |
| 2804025 | /ˌwɑˈleɪnt.li:/ | walaintly | /ˌwɑˈleɪnt.li:/ | wallantly | root + -ly / root + -ly |
| 2804026 | /ˈɛˌvɛnt/ | event | /ˈu.ləts/ | oolets | root / root |
| 2804027 | /ˈjun.ʃəz/ | yuneshas | /ˈfʌk.tɑz/ | fucktas | root + -s / root + -s |
| 2804028 | /kʰəˈtɑrd.ɪŋ/ | catarding | /kʰəˈtɑrd.ɪŋ/ | cotarding | root + -ing / root + -ing |
| 2804029 | /fləˈtʰɪp/ | flatip | /fləˈtʰɪp/ | flatip | root / root |
| 2804030 | /ˈbi:.pʰaɪz/ | beapies | /hʊˈdɚz/ | hoodures | root + -s / root + -s |
| 2804031 | /maɪd/ | mied | /θɑd/ | thahed | root + -ed / root + -ed |
| 2804032 | /ˈdrɛ.rəz/ | dreris | /ˈdrɛ.rəz/ | draries | root / root |
| 2804033 | /ˈbɚˌpʰæŋ/ | barpang | /ˈbɚˌpʰæŋ/ | berpang | root / root |
| 2804034 | /ˈdʒɚd.həb/ | jurdhab | /ˈdʒɚd.həb/ | girdhub | root / root |
| 2804035 | /ˈkʰæs.ə.bəl/ | cassable | /ˈkʰæs.ə.bəl/ | cassable | root + -able / root + -able |
| 2804036 | /ˈsæˌdʒɛ.dʒɪg.nəs/ | sagegignas | /ˈsæˌdʒɛ.dʒɪg.nəs/ | sajejigness | root / root |
| 2804037 | /ˈmɑk.ɚ/ | macker | /ˈmɑk.ɚ/ | mocker | root + -er / root + -er |
| 2804038 | /ˈpʰɑŋˌkʰweɪk/ | pankwake | /ˈpʰɑŋˌkʰweɪk/ | ponquake | root / root |
| 2804039 | /ˈdi:.vɚk.li:/ | devorkly | /ˈdi:.vɚk.li:/ | devarkly | root + -ly / root + -ly |
| 2804040 | /pʰrʌl/ | prol | /pʰrʌl/ | prull | root / root |
| 2804041 | /bɪˈkɑʃ/ | bicash | /ˈrɑˌdʒɪz/ | rogize | root / root |
| 2804042 | /drəˈtʰɪŋd/ | dratinged | /blɛˈkʰɛθt/ | blexethed | root + -ed / root + -ed |
| 2804043 | /mənˈʃɔn.li:/ | manshonly | /mənˈʃɔn.li:/ | manshonly | root + -ly / root + -ly |
| 2804044 | /ˈɪgˌhɛr/ | ighear | /ˈɪgˌhɛr/ | ighair | root / root |
| 2804045 | /ˌʌnˈdi:.wɚv.ɪŋ/ | undewerving | /ˌʌnˈdi:.wɚv.ɪŋ/ | undiwurving | un- + root + -ing / un- + root + -ing |
| 2804046 | /kʰəˈsɪ.fraɪ.ɪŋ/ | cacifrying | /kʰəˈsɪ.fraɪ.ɪŋ/ | caciffrying | root + -ing / root + -ing |
| 2804047 | /ˌfæˈstaɪp.ɚ/ | fastiper | /ˌfæˈstaɪp.ɚ/ | fastyper | root + -er / root + -er |

Same sounds in both columns: 36 of 48.

## End-to-end words, seeds 2904000 to 2904047

Public API, default options, `trace: true`. Left: the default generator. Right: the same config with `writer: "fitted-pair-trigram"`, no gap spellings and no medial onset doubler, as `docs/fitted-writer.md` sets a fitted writer. Each writer picks its own roots, so a row's two words share only the seed. Every seed in order.

| Seed | Today: sounds | Today | fitted-pair-trigram: sounds | fitted-pair-trigram | Parts (today / fitted-pair-trigram) |
| --- | --- | --- | --- | --- | --- |
| 2904000 | /ˈtʰrɑ.kəl.mənt/ | tracalment | /ˈtʰrɑ.kəl.mənt/ | trocklement | root + -ment / root + -ment |
| 2904001 | /ˈræl.mɑ.maɪd/ | ralmomied | /ˈræl.mɑ.maɪd/ | rallmammied | root + -ed / root + -ed |
| 2904002 | /ˈdrut.ɪd/ | druted | /ˈdrut.ɪd/ | drooted | root + -ed / root + -ed |
| 2904003 | /ˈɪ.laɪnd.ɪd/ | ilinded | /ˈɑˌtʰɪkt.ɪd/ | auticted | root + -ed / root + -ed |
| 2904004 | /ˈəʊ.gɚk/ | ogork | /ˈəʊ.gɚk/ | ogark | root / root |
| 2904005 | /tʰrɔl/ | trol | /tʰrɔl/ | trawl | root / root |
| 2904006 | /ˈkʰʌnˌdeɪzd/ | cundased | /ˈkʰʌnˌdeɪzd/ | cundazed | root + -ed / root + -ed |
| 2904007 | /ˈkʰɑ.fəl/ | cofal | /ˈnɑ.dəl/ | noddle | root / root |
| 2904008 | /ˈɪ.tʰɚ.ɪŋ/ | ituring | /ˈɑˌneɪ.ɪŋ/ | honeighing | root + -ing / root + -ing |
| 2904009 | /ˈfɛnt.stəld/ | fentstild | /ˈfɛnt.stəld/ | fentstald | root / root |
| 2904010 | /ˈkʰwɑ.vɪ.tʰə/ | quoveta | /ˈkʰwɑ.vɪ.tʰə/ | quaveta | root / root |
| 2904011 | /ˈli:.kwəz/ | leques | /ˈli:.kwəz/ | lequas | root + -s / root + -s |
| 2904012 | /ˌnaɪzˈmɚnz/ | nisemorns | /ˌnaɪzˈmɚnz/ | nizmurns | root + -s / root + -s |
| 2904013 | /ˈaʊd.vɛn.dʒɪlz/ | oudvenjels | /ˈaʊd.vɛn.dʒɪlz/ | owdvengels | root + -s / root + -s |
| 2904014 | /kʰaʊn/ | cown | /kʰaʊn/ | cown | root / root |
| 2904015 | /ˈbæ.fɚ.ɪŋ/ | bafering | /ˈmʌ.fə.ɪŋ/ | meuphaing | root + -ing / root + -ing |
| 2904016 | /ˈsɚ.tɪk.əst/ | sartickest | /ˈsɚ.tɪk.əst/ | certickest | root + -est / root + -est |
| 2904017 | /ˈmʌ.naɪ.fərnz/ | muniforns | /ˈmʌ.naɪ.fərnz/ | moniforns | root + -s / root + -s |
| 2904018 | /ˈstæ.ræk.ləs/ | staracless | /ˈstæ.ræk.ləs/ | staracless | root + -less / root + -less |
| 2904019 | /ˈnɔs.tʃɚ/ | noschor | /ˈnɔs.tʃɚ/ | nosture | root / root |
| 2904020 | /ˈəʊ.vɚˌɪnˌpʰreɪd/ | overinprade | /ˈəʊ.vɚˌɪnˌpʰreɪd/ | overinprade | over- + root / over- + root |
| 2904021 | /strʌts/ | strots | /strʌts/ | struts | root + -s / root + -s |
| 2904022 | /ˈkʰəʊz.leɪt.ɪŋ/ | coselating | /ˈkʰəʊz.leɪt.ɪŋ/ | cozlating | root + -ing / root + -ing |
| 2904023 | /ˈæs.θəmz/ | asthoms | /ˈæs.θəmz/ | asthems | root + -s / root + -s |
| 2904024 | /ˈfɑn.dɪps/ | fandips | /ˈfɑn.dɪps/ | fondips | root + -s / root + -s |
| 2904025 | /ˌrɑ.pʰæŋˈæ.mə/ | ropangama | /ˌrɑ.pʰæŋˈæ.mə/ | ropanama | root / root |
| 2904026 | /ˈnɪˌsɛlθ.ɪŋ/ | niselthing | /ˈnɪˌsɛlθ.ɪŋ/ | nicelthing | root + -ing / root + -ing |
| 2904027 | /ˈmɑˌθi:/ | mathea | /ˈtʃɪ.lə/ | chilla | root / root |
| 2904028 | /ˈpʰaɪˌneɪ/ | pinay | /ˈmɑ.ði:/ | marthy | root / root |
| 2904029 | /ˈi:ˌmi:k.ɪŋ/ | emieking | /ˈɪ.tɚd.ɪŋ/ | itarding | root + -ing / root + -ing |
| 2904030 | /fəʊdz/ | fodes | /fəʊdz/ | foads | root + -s / root + -s |
| 2904031 | /ˈtʃɛd.vət/ | chedvat | /ˈtʃɛd.vət/ | cheddvot | root / root |
| 2904032 | /spɛb/ | speb | /spɛb/ | speb | root / root |
| 2904033 | /stɛrz/ | sters | /stɛrz/ | stairs | root + -s / root + -s |
| 2904034 | /ˈsɑ.ʃə/ | sasha | /ˈdʌ.kʰə/ | ducca | root / root |
| 2904035 | /ˈhɛn.tʰɚˌhɛrd/ | hentorherred | /ˈhɛn.tʰɚˌhɛrd/ | henterhaired | root + -ed / root + -ed |
| 2904036 | /pʰrɔks/ | prox | /pʰrɔks/ | prox | root / root |
| 2904037 | /ˈæ.pɚˌbɑ.nə.tɚd/ | aporbanotord | /ˈæ.pɚˌbɑ.nə.tɚd/ | aperbonitard | root / root |
| 2904038 | /ˈɑn.dɚf.ɪŋ/ | andurfing | /ˈɑn.dɚf.ɪŋ/ | onderffing | root + -ing / root + -ing |
| 2904039 | /nut/ | nute | /tʰɛr/ | tair | root / root |
| 2904040 | /ˈkʰwɪˌfəʊn.li:/ | quifoanly | /ˈkʰwɪˌfəʊn.li:/ | quiphonely | root + -ly / root + -ly |
| 2904041 | /ˈkʰɑnˌstɪk.ɪŋ/ | cansticking | /ˈkʰɑnˌstɪk.ɪŋ/ | consticking | root + -ing / root + -ing |
| 2904042 | /ˈhɪʃ.jən.ʃə/ | hichyensha | /ˈhɪʃ.jən.ʃə/ | hicionsha | root / root |
| 2904043 | /ˈdɑd.lənz/ | dodlans | /ˈdɑd.lənz/ | doddlines | root + -s / root + -s |
| 2904044 | /fʊrz/ | foors | /fʊrz/ | fures | root + -s / root + -s |
| 2904045 | /ˈæ.nɚt/ | anurt | /ˈæ.rəf/ | ariff | root / root |
| 2904046 | /ˈkʰru.nəp/ | crunap | /ˈkʰru.nəp/ | crunup | root / root |
| 2904047 | /ˈleɪˌtʰi:d/ | latede | /ˈleɪˌtʰi:d/ | lateed | root / root |

Same sounds in both columns: 38 of 48.

