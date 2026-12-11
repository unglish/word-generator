# W6 review packet: today's writer beside the trigram, at `f2149f57`

Made at `origin/main` `f2149f579dbae59c76919e6e16f851a9c7a782ca`, after #612–#617. Issue #604, step W6: should the English default writer switch from `legacy` to `fitted-pair-trigram`? No code was changed to make this packet.

## Summary

Every number below is **measured** unless it says **inferred**.

1. **Same sounds, new letters.** In 146 of 192 seeds both sides say the same sounds; the trigram changes only the letters. Example: /ˈnɔs.tʃɚ/ `noschor` becomes `nosture`.
2. **Better: more English-looking spellings.** 8.14% of 20,000 words are real dictionary words, against 6.12% today. Example: /strʌts/ `strots` becomes `struts`.
3. **Better: most open spelling issues shrink.** Of the 20 acceptance cases, 3 are gone, 10 reduced, 4 unchanged and 3 worse. Example (#550): `u` stuck after `ng` falls from 39 words to 1.
4. **Better: root-final /k s/ is written `x`** in 53% of roots, against 7% today and 81% in the dictionary (#510). Example: seed 4,001,724, /ˈkʰaʊnˌtʰɪks.ɪz/, today `cownticses`, trigram `countixes`.
5. **Worse: /k/ written `ch` (#536).** 287 words against 121 today; 5.0% of /k/ sounds against 2.3% today and 3.5% in the dictionary. In about three sites of four, English would not reliably read that `ch` as /k/. Example: `chell` for /kʰɛl/.
6. **Worse: some odd new letter choices**, each in a handful of words: /ʃ/ as `ce` (4 → 17), /ʒ/ as `g` before a vowel (0 → 6), `le` inside a root (`wogrlem`), and /j/ with no letter of its own (`reneatal`).
7. **Worse: speed.** Without a trace, a word takes 0.297 ms against 0.090 ms today, 3.3 times as long.
8. **Unchanged: length, repeats and over-long spellings.** 7.94 letters per word against 7.84; 2.31% repeated words against 2.23%; 1.29% over a spelling budget against 1.26%. Example: /ˈgɑr.bɚt/ is `garbert` on both sides.
9. **Since the last packet (`0bfe02e1`), 8 of 192 trigram words changed.** The only source change since then that touches the trigram is #617's join table (inferred from the source diff). Example: `hicionsha` becomes `hicunsha`.
10. **Rule report:** the trigram has 8 measures outside the dictionary's band, all on the 5 rules already marked open; `legacy` has 9.

## Words used in this packet

- **Today**, or **legacy**: the current default, `createGenerator(englishConfig)`.
- **Trigram**: the same config with `writer: "fitted-pair-trigram"`, `gapSpellings: []` and no `doubling.medialOnset`, as `src/core/writers/fitted-pair-trigram.test.ts` builds it. The trigram picks each spelling from counts taken from real English words, looking at the two sound-and-letter pairs before it.
- **Sounds**: the word's pronunciation in IPA, between slashes. `ˈ` marks main stress, `ˌ` second stress, `.` a syllable break.
- **Root**: the core of a word, before a prefix such as `re-` or a suffix such as `-ing`.
- **Parts**: which prefix and suffix the word has.
- **Real word**: a spelling found in the CMU pronouncing dictionary (117,493 spellings).
- **Duplicate**: a word that already came up earlier in the same 20,000.
- **Spelling budget**: limits in the English config on runs of letters, such as how many vowel letters may sit in a row. A word over budget gets respelled or trimmed.
- **Band**: the rule report's rough range for "close to the dictionary". It is a guide, not a gate.
- **Measured**: counted in this packet's own runs. **Inferred**: my reading of those counts or of the code.

## End-to-end words

Seeds 2,604,000–2,604,047, 2,704,000–2,704,047, 2,804,000–2,804,047 and 2,904,000–2,904,047, every seed in order. Public API, `generateWord({ seed, trace: true })`. Each side picks its own roots, partly by written length, so a row's two words can have different sounds. When they do, the row compares two different words that share only a seed.

**Same sounds in both columns: 146 of 192** (35, 38, 36 and 37 per block). The last packet, at `0bfe02e1`, had 148.

### Seeds 2,604,000 to 2,604,047

| Seed | Today: sounds | Today | Trigram: sounds | Trigram | Parts (today / trigram) |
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
| 2604013 | /ˈsɪn.jət/ | cinyat | /ˈsɪn.jət/ | sinute | root / root |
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
| 2604041 | /ˌlaɪˈgrɪsps/ | ligrisps | /ˈtʰɚn.justs/ | tournusts | root + -s / root + -s |
| 2604042 | /ˈaʊtˌhi:ld.əd/ | outheelded | /ˈaʊtˌhi:ld.əd/ | outhelded | out- + root + -ed / out- + root + -ed |
| 2604043 | /ˈðɛ.vɚdʒ.ɪz/ | theverdges | /ˈðɛ.vɚdʒ.ɪz/ | thevernges | root + -s / root + -s |
| 2604044 | /ˌrɪˈdɑrn/ | redorn | /ˌrɪˈdɑrn/ | redarn | re- + root / re- + root |
| 2604045 | /ˈnu.sɪŋ/ | nucing | /ˈnu.sɪŋ/ | newsing | root / root |
| 2604046 | /ˈwɑ.grəlm/ | wogralm | /ˈwɑ.grəlm/ | wogrlem | root / root |
| 2604047 | /ˈʃɛs.əz/ | shesses | /dɔrz/ | doors | root + -s / root + -s |

Same sounds in both columns: 35 of 48.

### Seeds 2,704,000 to 2,704,047

| Seed | Today: sounds | Today | Trigram: sounds | Trigram | Parts (today / trigram) |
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
| 2704019 | /ˌrɛnˈjeɪt.əl/ | renyaital | /ˌrɛnˈjeɪt.əl/ | reneatal | root + -al / root + -al |
| 2704020 | /ˌɛ.rə.tʰɚˈbæs.nəs/ | ereterbasness | /ˌɛ.rə.tʰɚˈbæs.nəs/ | araterbassness | root + -ness / root + -ness |
| 2704021 | /wɚts/ | werts | /wɚts/ | whirts | root + -s / root + -s |
| 2704022 | /ˈdi:ˌspɛk/ | despeck | /ˈdi:ˌspɛk/ | despeck | root / root |
| 2704023 | /kʰəˈveɪʒ.əʊ.bɪn.ɚ/ | covaigeowbener | /kʰəˈveɪʒ.əʊ.bɪn.ɚ/ | covaziobener | root + -er / root + -er |
| 2704024 | /ˈmʌ.lɚdʒ/ | mullurge | /ˈkaʊ.dən/ | kaoden | root / root |
| 2704025 | /ˈpʰɪn.jəz/ | pinyas | /ˈri:nˌli:t/ | renlete | root / root |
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

Same sounds in both columns: 38 of 48.

### Seeds 2,804,000 to 2,804,047

| Seed | Today: sounds | Today | Trigram: sounds | Trigram | Parts (today / trigram) |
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
| 2804009 | /ˈməʊl.tʰəl.li:/ | moletally | /ˈməʊl.tʰəl.li:/ | moltlely | root + -ly / root + -ly |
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
| 2804022 | /ˈræf.spəld/ | rafspaled | /ˈræf.spəld/ | raffspled | root + -ed / root + -ed |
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

### Seeds 2,904,000 to 2,904,047

| Seed | Today: sounds | Today | Trigram: sounds | Trigram | Parts (today / trigram) |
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
| 2904023 | /ˈæs.θəmz/ | asthoms | /ˈɪmˌbæfs/ | embaphs | root + -s / root + -s |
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
| 2904042 | /ˈhɪʃ.jən.ʃə/ | hichyensha | /ˈhɪʃ.jən.ʃə/ | hicunsha | root / root |
| 2904043 | /ˈdɑd.lənz/ | dodlans | /ˈdɑd.lənz/ | doddlines | root + -s / root + -s |
| 2904044 | /fʊrz/ | foors | /fʊrz/ | fures | root + -s / root + -s |
| 2904045 | /ˈæ.nɚt/ | anurt | /ˈæ.rəf/ | ariff | root / root |
| 2904046 | /ˈkʰru.nəp/ | crunap | /ˈkʰru.nəp/ | crunup | root / root |
| 2904047 | /ˈleɪˌtʰi:d/ | latede | /ˈleɪˌtʰi:d/ | lateed | root / root |

Same sounds in both columns: 37 of 48.

## What changed since the last packet

The same 192 seeds, trigram only, at `0bfe02e1` (the last packet) and at `f2149f57` (now). Today's column is identical at both commits in all 192 rows. The archived packet in `archive/pr-614-vowelless` was regenerated at `0bfe02e1` and matches byte for byte.

`0bfe02e1` already held the content of #612–#614 (it is #614's branch head, which carried #612 and #613). Between it and `f2149f57`, the only change under `src/` that the trigram reads is #617's join table: `fitted-pair-join-v1.json`, `fitted-pair-joins.ts` and the trigram's use of it. #615 and #616 add tests only. So these 8 rows are #617's effect (inferred from `git diff 0bfe02e1 origin/main -- src`).

| Seed | Sounds before | Word before | Sounds now | Word now | Kind |
| --- | --- | --- | --- | --- | --- |
| 2604013 | /ˈreɪt.laɪz/ | ratelize | /ˈsɪn.jət/ | **sinute** | root changed |
| 2604041 | /ˌlaɪˈgrɪsps/ | ligrisps | /ˈtʰɚn.justs/ | **tournusts** | root changed |
| 2704019 | /ˌrɛnˈjeɪt.əl/ | renatal | same | **reneatal** | spelling only |
| 2704025 | /ˈpʰɪn.jəz/ | pinias | /ˈri:nˌli:t/ | **renlete** | root changed |
| 2804009 | /ˈməʊl.tʰəl.li:/ | moltilely | same | **moltlely** | spelling only |
| 2804022 | /ˈræf.spəld/ | raffspeled | same | **raffspled** | spelling only |
| 2904023 | /ˈæs.θəmz/ | asthems | /ˈɪmˌbæfs/ | **embaphs** | root changed |
| 2904042 | /ˈhɪʃ.jən.ʃə/ | hicionsha | same | **hicunsha** | spelling only |

Changed: 8 of 192 rows (sounds changed in 4, word changed in 8).

Reading the 8 rows:

- 4 rows keep the sounds and change the letters. None reads clearly better (inferred): `renatal` → `reneatal` puts `e` on /j/, `hicionsha` → `hicunsha` puts `c` on /ʃ/, `moltilely` → `moltlely` and `raffspeled` → `raffspled` drop a vowel letter.
- 4 rows have a new root. The generator chooses roots partly by written length, so new spellings change which attempt it keeps.

## Guide measures, 20,000 words from seed 2,604,000

Measured. Script `scripts/measures.ts`, raw output `raw/measures/measures-2604000.md`.

| Measure | Today | Trigram |
| --- | ---: | ---: |
| Words that throw an error | 0 | 0 |
| Real words | 1,223 (6.12%) | 1,629 (8.14%) |
| Distinct real words | 1,055 | 1,412 |
| Duplicates | 445 (2.23%) | 461 (2.31%) |
| Letters per word | 7.84 | 7.94 |
| Words over a spelling budget before the respelling and cap | 252 (1.26%) | 258 (1.29%) |
| Words still over a budget after them | 221 (1.10%) | 258 (1.29%) |
| Words with an `x` | 86 (0.43%) | 275 (1.38%) |
| ms per word, no trace (median of 3 passes) | 0.090 | 0.297 |
| ms per word, with trace | 0.271 | 0.427 |

- **Real words.** The trigram copies more dictionary words (`chicken`, `pulling`, `sheaves`). Today's 7-letter-plus real words are mostly inflections (`staying`, `grinned`). At `0bfe02e1` the trigram's rate was 8.16%; #617 did not move it.
- **Budget.** Over-budget words are as common on both sides. Today has 252 over before the respelling and cap and 221 after. The trigram has 258 before and 258 after, so the respelling step fixes none of them. Most trigram overs are runs of vowel letters (156 words, against 126 today).
- **Speed.** 3.3 times as long without a trace and 1.6 times with one. The trace costs `legacy` more, so the gap looks smaller with a trace on. The last packet measured 1.49 times with a trace on 5,000 words. Issue #604 notes the earlier spelling experiments #344 and #345 were closed at 16% and 63% slowdowns. The timing is from one machine, run while nothing else in this packet was running.
- **`x`.** The trigram writes `x` in 1.38% of words, three times today's 0.43%. The dictionary has an `x` in 2.53% of roots (rule report). First trigram examples: `rextub`, `dexilard`, `cadstrox`, `excerging`, `rouxs`, `mucksixton`, `dexples`.

The letter-count spread is in `raw/measures/measures-2604000.md`. It shifts slightly from 5 letters toward 7–9.

## #536: /k/ written `ch`

Sample: `generateWords(20000, { seed: 20261123, morphology: true, trace: true })`, the issue's own. Measured with `scripts/acceptance.ts` and, for the detail, `scripts/ch536.ts`.

| | Today | Trigram |
| --- | ---: | ---: |
| Words with /k/ written `ch` (at `86e7030d`) | 121 | 285 |
| Words with /k/ written `ch` (now) | **121** | **287** |
| Of them, `ch` at the start of a syllable | 121 | 258 |
| Share of one-sound /k/ sites written `ch` | 2.3% (121 of 5,351) | 5.0% (289 of 5,781) |
| Dictionary roots, same share | 3.5% (237 of 6,747) | 3.5% |

So #612–#617 did not change it. The trigram writes `ch` for /k/ more often than English does, and today less often.

**Does the `ch` read as /k/?** For each site, I took the aligned dictionary's `ch` in the same place (root start, after an `s`, inside, root end) before the same next letter, and counted how often it says /k/. "Yes" means two thirds or more of them say /k/; "mixed" a third to two thirds; "rarely" under a third; "no" none.

| Verdict | Today, sites | Trigram, sites |
| --- | ---: | ---: |
| Yes (`chloride`, `chrome`, `school`, `technical`) | 8 | 69 |
| Mixed (`ch` before `o` or `e` inside a root: `anchor` but `anchovy`) | 35 | 114 |
| Rarely (`ch` before `a`, `e`, `i` at a root's start, or at its end: `chess`, `chip`, `arch`) | 70 | 101 |
| No | 8 | 5 |

So the trigram adds 61 sites where English does read `ch` as /k/, and 79 mixed ones. The sites English would read wrong ("rarely" or "no") grow from 78 to 106, a third more (measured counts; the reading is inferred from the dictionary). The worst trigram contexts are `ch` before `i`, `e` and `a` at a root's start (77 sites) and at a root's end (23).

The first 10 trigram words in draw order, unpicked:

| Draw | Word | Sounds | Where the `ch` is | Dictionary `ch` read /k/ there | Reads as /k/? |
| ---: | --- | --- | --- | ---: | --- |
| 24 | `echielded` | /ˌɪˈkʰi:ld.ɪd/ | inside, before `i` | 25 of 55 | mixed: `archive` yes, `achieve` no |
| 66 | `chloride` | /ˈkʰlɔˌraɪd/ | start, before `l` | 9 of 9 | yes (a real word) |
| 76 | `ischetaled` | /ˈɪ.skɪ.teɪld/ | after `s`, before `e` | 8 of 9 | yes, as in `schedule` |
| 179 | `armparchful` | /ɑrmˈpʰɑrk.fəl/ | root end | 13 of 119 | no: reads as `parch` |
| 185 | `echmortack` | /ɪkˈmɔrˌtʰæk/ | inside, before `m` | 2 of 9 | no |
| 201 | `chis` | /kʰaɪz/ | start, before `i` | 5 of 51 | no: reads as `chiz` |
| 233 | `chrotechs` | /ˈkʰrɑˌtʰɛks/ | start before `r`; end | 14 of 14; 13 of 119 | yes: `chr`, and `tech` (inferred) |
| 251 | `chell` | /kʰɛl/ | start, before `e` | 6 of 52 | no: reads as `chess` |
| 283 | `permocha` | /pʰɚˈmu.kʰə/ | inside, before `a` | 15 of 44 | mixed; yes by analogy with `mocha` (inferred) |
| 397 | `changumed` | /ˈkʰæŋ.əmd/ | start, before `a` | 12 of 87 | no: reads as `change` |

Of these 10: 4 yes, 5 no, 1 mixed. Every site is listed in `raw/ch536/ch536.md`.

## Acceptance cases

Each open spelling issue that #604 lists, rerun on its own sample, today against the trigram (`scripts/acceptance.ts` from `archive/issue-604-w5-rule-inventory`, unchanged except for the commit in its header). Counts are words. Each side picks its own roots, so the two columns are different words drawn the same way. The verdict compares the trigram with today: **gone** (to zero), **reduced**, **unchanged**, or **worse**. Counts under about 20 are noisy; a change smaller than about twice the square root of the two counts added is marked "(noise)" (inferred). The "86e7030d" column is the trigram at the last acceptance run, for reference.

| Issue | What is counted | Today | Trigram | Trigram at `86e7030d` | Verdict |
| --- | --- | ---: | ---: | ---: | --- |
| #486 | `q` not before `u` | 0 | 0 | 0 | unchanged |
| #486 | /kw/ written `kw` | 15 | 21 | 18 | **worse** (noise) |
| #486 | /ʃ/ written `s` at a syllable's start | 85 | 16 | 15 | reduced |
| #486 | `ci`, `ti`, `si` for /ʃ/ at a word's start | 4 | 0 | 0 | gone |
| #486 | /b/ written `pb` | 1 | 5 | 2 | **worse** (noise) |
| #486 | `ew` for /u/ at a word's start | 2 | 0 | 0 | gone |
| #486 | consonant + `re` for a final /ɚ/ | 81 | 3 | 7 | reduced |
| #486 comment | /ʃ/ written `ce` | 4 | 17 | 20 | **worse** |
| #486 comment | /ʃ/ written `ssi` before a consonant | 0 | 0 | 0 | unchanged |
| #486 comment | /ʃ/ written `sc` | 9 | 15 | 17 | **worse** (noise) |
| #486 comment | /ʃ/ written `sch` | 23 | 28 | 22 | **worse** (noise) |
| #488 | /ʃ/ at a syllable's end written `ch` | 25 | 1 | 3 | reduced |
| #489 | a root sound with no letters | 72 | 0 | 0 | gone |
| #489 | a vowel sound with no letters | 9 | 0 | 0 | gone |
| #489 | `eng-to-ing` on an `ee` or `ie` | 0 | 0 | 0 | unchanged |
| #489 | `iw`, `uw`, `iy` deleted a vowel | 0 | 0 | 0 | unchanged |
| #489 | trace selections differ from the root's letters | 5,366 | 0 | 0 | gone |
| #504 | /dʒ/ written `g` before `a`, `o`, `u` | 30 | 9 | 3 | reduced |
| #504 | `ge`/`dge` lost its `e` before a suffix's `a`, `o`, `u` | 0 | 0 | 5 | unchanged (today was 2; #612 fixed both) |
| #504 comment | /ʒ/ written `g` before `a`, `o`, `u` | 0 | 6 | 3 | **worse** |
| #507 | root-final /v/ written `f` or `fe` | 2 | 1 | 1 | reduced (noise) |
| #507 | /v/ written `ph` at a syllable's start | 9 | 0 | 0 | gone |
| #510 | root-final /k s/ written `x` (want more) | 6 of 86 (7.0%) | 35 of 66 (53.0%) | 19 of 71 (26.8%) | reduced (dictionary: 81%) |
| #517 | doubled consonant after a stressed short vowel (want more) | 348 of 2,358 (14.8%) | 859 of 2,229 (38.5%) | 852 of 2,262 (37.7%) | reduced |
| #535 | root ends `ge` for a hard /g/ | 8 | 2 | 3 | reduced |
| #535 | still ends `ge` after the suffix | 5 | 2 | 3 | reduced |
| #536 | /k/ written `ch` | 121 | 287 | 285 | **worse** |
| #547 | `lk` for /k/ after `i` or `u` | 0 | 0 | 1 | unchanged |
| #534 | /dʒ/ before /g/, /d/, /r/, any spelling (100,000 words) | 1 | 2 | 3 | unchanged (noise) |
| #534 | /dʒ/ `ge` before /r/ | 1 | 1 | 1 | unchanged |
| #545 | root-final `ge` lost its `e` before `a`, `o`, `u` | 0 | 0 | 6 | unchanged (today was 7; #612 fixed both) |
| #549 | root-final `re` for /ɚ/ lost its `e` (10,000 words) | 11 | 1 | 1 | reduced |
| #550 | `u` added after `ng` for /ŋ/ (10,000 words) | 39 | 1 | 0 | reduced |
| #514 | `sh`, `ch`, `th`, `ph`, `gh` across a consonant + /h/ | 55 | 37 | 39 | reduced |
| #514 | /h/ lost after such a pair | 8 | 0 | 0 | gone |
| #557 | hyphenated form differs from the plain form (40,000 words) | 918 | 0 | 0 | gone |
| #454 | final /s/ chose `ce`/`se` and the letters differ from the choice | 78 | 0 | 0 | gone |
| #457 | fallback `ee` chosen for /i:/ | 0 | 0 | 0 | unchanged (only `legacy` has a fallback) |

By issue: **gone** #489, #557, #454; **reduced** #486, #488, #504, #507, #510, #517, #535, #549, #550, #514; **unchanged** #547, #534, #545, #457; **worse** #486 comment, #504 comment, #536.

Notes:

- #489, #454 and #557 are about the trace or the hyphenated form disagreeing with the letters. The trigram runs none of `legacy`'s rewrite rules, so they cannot happen there (inferred).
- #510 and #517 count a spelling English *wants*. "Reduced" there means the gap to English shrank. The #517 site's dictionary rate is not in this script; the rule report puts medial doubling at 32.2% in the dictionary, 32.7% for the trigram and 13.3% for `legacy` (measured, different sample).
- #510 is the case #617 moved most: 26.8% → 53.0%.

Trigram examples for the cases marked worse (first five in each sample):

- /ʃ/ `ce`: `taceaged` /ˈtʰeɪ.ʃədʒd/, `caceseba` /ˈkʰeɪ.ʃi:.bə/, `elaceouned` /ɛˈleɪ.ʃɪnd/, `onaceoub`, `baceals` /ˈbeɪ.ʃəlz/. A reader sees `ace` (/eɪs/).
- /ʒ/ `g` before a vowel: `irregama` /ˈɪ.rəʒ.ə.mə/, `legombiking`, `degamaral`, `chagua`, `suegapeciewa`. A reader sees a hard /g/.
- /ʃ/ `sc`: `rescan` /rəˈʃɑn/, `rescur`, `efascitines`, `oresciia`, `pirescubsipa`.
- /ʃ/ `sch`: `esches`, `schisits`, `eschumb`, `schilosses`, `disescheabines`.
- /kw/ `kw`: `beskwhying`, `kwoodmop`, `kwerve`, `kword`, `escruckwicking`.
- /b/ `pb` (5 words): see `raw/acceptance/acceptance.md`.

## Rule report

`npm run report:writer-rules` on 16,000 words from seed 7,604,000, both writers, aligned corpus SHA-256 `0ce2c65f…6090` (the digest the tables were fitted from). Full reports: `raw/rules/writer-rules-fitted-pair-trigram.md` and `raw/rules/writer-rules-legacy.md`.

**Trigram: 8 of 64 measures out of band.** All 8 belong to the 5 rules marked open: `x` for /k s/ (root-final 60.0% against 81.0%; inside a root 54.4% against 80.5%), `x` for /g z/ (69.4% against 98.1%), `iw` (16 roots against a limit of 14.2), `ck` after a vowel that is not one short vowel letter (10 against 6.5), and doubling after a vowel group (57 against 40.3). No retired rule is out of band. No open rule is fully in band.

Inside a root, measured at the contexts where the generator's /k s/ falls, the dictionary's own rate is 57.8% and the trigram's 54.4%, which is in band. Most of the medial gap comes from /k s/ after /ŋ/: 56 of the trigram's 241 sites, 2 written `x`. The dictionary has 3 such sites. Without them the trigram's medial share is 129 of 185 (69.7%), inside the band.

**`legacy`: 9 of 64 out of band.** `x` for /k s/ is far lower (18.7% at the root's end, 23.0% inside). Three retired rules are out of band for it: `u` after `ng` (65 roots against a limit of 6.5), medial onset doubling (13.3% against 32.2%) and medial closure (16.8% against 36.6%). The report reads the letters from the trace's base spelling. It may not see letters that `legacy` adds in later stages (inferred; not checked).

## Other things worth knowing

- **Odd spellings in the 192 rows.** `wogrlem` (/ˈwɑ.grəlm/): `le` for /ə l/ inside a root, before /m/; English uses `le` that way only at a word's end. `reneatal` (/ˌrɛnˈjeɪt.əl/): `e` for /j/. `hicunsha` (/ˈhɪʃ.jən.ʃə/): `c` for /ʃ/ before `u`. `thahed` (/θɑd/): `ah` for /ɑ/ before the `-ed`. `honeighing` (/ˈɑˌneɪ.ɪŋ/): `ho` for /ɑ/. Letters per sound are from `scripts/peek.ts` (measured); the readings are inferred.
- **Seed 2,804,027 is `fucktas` on the trigram side.** Today's root at that seed is different (`yuneshas`). Neither writer filters swear words; `legacy` would also write /fʌk/ as `fuck` (inferred).
- **Determinism.** A second run of seeds 2,604,000–2,604,047 gave a byte-identical table, and the `0bfe02e1` tables match the archived ones byte for byte.
- **Validation seeds** were not used. W6's accept line needs them, and only the maintainer can release them.

## Files

- `packet.md`: this file.
- `scripts/end-to-end.ts`: the word tables. From `archive/issue-604-end-to-end-words`, with the commit written into each output and the rows also written as JSON.
- `scripts/compare.ts`: the trigram at `0bfe02e1` against now.
- `scripts/acceptance.ts`: from `archive/issue-604-w5-rule-inventory`, with the commit written into its header.
- `scripts/ch536.ts`: #536 in detail, with the dictionary's reading of `ch` per context.
- `scripts/measures.ts`: the guide measures.
- `scripts/peek.ts`: letters per sound for chosen seeds.
- `scripts/build-packet.py`: puts this file together from the template and the raw tables.
- `raw/main/`: the four word tables at `f2149f57`, as Markdown and JSON.
- `raw/old-0bfe02e1/`: the same at `0bfe02e1`.
- `raw/trigram-0bfe02e1-vs-main.md`: the 8 changed rows.
- `raw/acceptance/`: `acceptance.md`, `acceptance.json` and the run log.
- `raw/ch536/`: `ch536.md` (every site) and `ch536.json`.
- `raw/rules/`: both rule reports and their logs.
- `raw/measures/`: the guide measures as Markdown and JSON.

To rerun: `REPO=<checkout at f2149f57> SHA=<sha> bun scripts/<script>.ts …`; each script's first lines give its arguments. `CMU` is `cmudict.dict`; `ALIGNED` is the `aligned.jsonl` with the digest above. `bun` runs the TypeScript directly. The `0bfe02e1` tree was taken with `git archive 0bfe02e1 src package.json tsconfig.json`.
