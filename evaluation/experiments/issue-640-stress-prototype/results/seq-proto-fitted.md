# Sound sequence report

- **Generator.** `generateWord({ seed })` at revision `75bdfcd133a06b417177fa62aaef2735247ebb62`, English's default config.
- **Sample.** The lexical roots of 20000 words, seeds 2604000 to 2623999.
- **Dictionary.** The 20848 roots of the aligned corpus, SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090`, one vote each. The fitted writer tables were fitted from the same corpus.
- **Syllables.** Both sides are split again by one parser: a consonant run between two vowels gives the next syllable its longest tail that starts at least 3 dictionary roots. It keeps the corpus's split in 20848 of 20848 dictionary roots and the generator's in 20000 of 20000 sample roots.
- **Sequences.** Two or three symbols in a row, a symbol being a phoneme id or the root's edge `#`. Only sequences that touch the edge or cross a syllable or slot boundary count. `ˈ` marks a vowel with primary or secondary stress; a vowel without it is unstressed. Each side counts the roots that hold a sequence, once per root.
- **Ranking.** Sequences in at least 10 sample roots, by ratio: the sample's share of roots over the dictionary's, each count plus 0.5, so a sequence the dictionary lacks ranks by its own count. Ties go to the larger count, then the sequence.
- **Vowels the dictionary lacks.** `ˈɜ` (15 sample roots), `ɜ` (2 sample roots), `ʌ` (1 sample roots). No dictionary root has these, so a sequence with one ranks on that alone; the table marks it °. Check whether the two sides write one sound two ways before reading those rows.
- **Use.** A guide for review packets, not a gate.

## Top 400 of 3482 sequences

| Rank | Sequence | Generated roots | Dictionary roots | Ratio | Generated examples | Dictionary examples |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | `# ˈɪ k` | 48 (0.24%) | 0 (0.00%) | 101.1 | 2604392 excerging /ˈɪk.sɚdʒ.ɪŋ/; 2606570 eccallay /ˌɪ.kəˈleɪ/; 2607373 extalap /ˈɪk.stəˌlæp/ |  |
| 2 | `ɚ dʒ #` | 36 (0.18%) | 0 (0.00%) | 76.1 | 2604004 epreged /ˈɛ.pɚdʒd/; 2604161 easerracrege /ˌi:ˈzɛ.rə.kʰɚdʒ/; 2604392 excerging /ˈɪk.sɚdʒ.ɪŋ/ |  |
| 3 | `ˈɛ h` | 33 (0.17%) | 0 (0.00%) | 69.8 | 2604024 mahene /ˈmɛˌhi:n/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2605731 sayhen /ˈsɛ.hən/ |  |
| 4 | `t ˈɔ #` | 30 (0.15%) | 0 (0.00%) | 63.6 | 2605012 crelateaw /kʰrɪˈleɪˌtʰɔ/; 2606025 kettaws /ˈkʰɛˌtɔz/; 2606394 steaw /stɔ/ |  |
| 5 | `ŋ ə n` | 30 (0.15%) | 0 (0.00%) | 63.6 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604942 punguns /ˈpʰʌŋ.ənz/; 2605131 synen /ˈsɪŋ.ən/ |  |
| 6 | `p r ˈʌ` | 28 (0.14%) | 0 (0.00%) | 59.4 | 2604233 pespruff /ˈpʰɛˌsprʌf/; 2605586 prustness /ˈpʰrʌst.nəs/; 2605613 prub /pʰrʌb/ |  |
| 7 | `ɚ ʒ` | 28 (0.14%) | 0 (0.00%) | 59.4 | 2604579 mopersiy /ˈmɑ.pɚʒ.i:/; 2604880 ecaversiety /əˈkʰeɪ.vɚʒ.ə.tʰi:/; 2605154 matempregied /ˌmæˈtʰɛm.pʰɚʒ.i:d/ |  |
| 8 | `v ɚ d` | 27 (0.14%) | 0 (0.00%) | 57.3 | 2604095 arvardly /ˈɑr.vɚd.li:/; 2604575 anavard /əˈnæ.vɚd/; 2604648 pulaverdsa /ˌpʰʌˈleɪ.vɚd.sə/ |  |
| 9 | `ˈɚ z #` | 27 (0.14%) | 0 (0.00%) | 57.3 | 2604209 gistars /dʒəˈstɚz/; 2604591 arrs /ɚz/; 2604847 cirsing /ˈsɚz.ɪŋ/ |  |
| 10 | `ʒ m ə` | 26 (0.13%) | 0 (0.00%) | 55.2 | 2604001 etasimal /ɛˈtʰeɪʒ.məl/; 2604183 tursima /ˈtʰɚʒ.mə/; 2604873 trusiman /ˈtʰruʒ.mən/ |  |
| 11 | `b ˈɔ #` | 25 (0.13%) | 0 (0.00%) | 53.2 | 2605409 whinimibawing /ˈwɪ.nə.məˌbɔ.ɪŋ/; 2606338 rhusmabaw /ˈruz.məˌbɔ/; 2606360 weabaws /ˈwi:ˌbɔz/ |  |
| 12 | `ʒ ˈeɪ` | 25 (0.13%) | 0 (0.00%) | 53.2 | 2604369 desierer /ˈdi:ʒˌeɪ.ɚ/; 2605835 dejusielouheave /ˌdɪˌdʒuʒˈeɪ.luˌhi:v/; 2608475 vemosashied /ˌvɛ.məʊʒˈeɪ.ʃi:d/ |  |
| 13 | `ɚ l d` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2604055 jumamberldism /ˈdʒʌ.məm.bɚld.əz.əm/; 2604073 saterled /ˈsæ.tʰɚld/; 2604403 niterled /ˈnɪ.tɚld/ |  |
| 14 | `ɚ v #` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604118 iniferves /ˈɪ.nə.fɚvz/; 2604837 ratirved /ˈræ.tʰɚvd/; 2605146 unsuburves /ˌʌnˈsʌ.bɚvz/ |  |
| 15 | `ˈu ʒ w` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604328 cousuan /ˈkʰuʒ.wən/; 2604411 trousuy /ˈtʰruʒˌwi:/; 2605055 sadusuitikas /ˌsæˈdʒuʒ.wi:.tɪ.kʰəz/ |  |
| 16 | `ʒ m` | 66 (0.33%) | 1 (0.00%) | 46.2 | 2604001 etasimal /ɛˈtʰeɪʒ.məl/; 2604183 tursima /ˈtʰɚʒ.mə/; 2604225 wursima /ˈwɚʒˌmɑ/ | cashmere |
| 17 | `# ˈæ tʃ` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604528 atures /ˈæ.tʃɚz/; 2604830 atch /ætʃ/; 2604857 atuliub /ˌæˈtʃul.jəb/ |  |
| 18 | `h ə n` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604546 pilihin /pʰɪˈli:.hən/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2605731 sayhen /ˈsɛ.hən/ |  |
| 19 | `ˈaɪ h` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604548 heighhes /ˌhaɪˈhi:z/; 2604752 knighhaws /ˈnaɪˌhɔz/; 2605105 overwhihaser /ˈəʊ.vɚˌwaɪ.həs.ɚ/ |  |
| 20 | `ˈɚ h` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2605473 terhee /ˈtʰɚˌhi:/; 2606343 merhivated /ˈmɚ.həˌveɪt.ɪd/; 2606345 borhaing /ˈbɚ.hə.ɪŋ/ |  |
| 21 | `ɚ l #` | 20 (0.10%) | 0 (0.00%) | 42.7 | 2605746 tarklenirel /ˈtʰɑr.kʰlən.jɚl/; 2606444 ufforterel /ˈʌ.fɚ.tʰɚl/; 2608124 pamoverls /ˈpʰæˌməʊ.vɚlz/ |  |
| 22 | `ɚ k #` | 59 (0.29%) | 1 (0.00%) | 41.3 | 2604043 connarks /ˈkʰɑ.nɚks/; 2605178 estarked /ˈɛ.stɚkt/; 2605332 wingarking /ˈwɪŋ.gɚk.ɪŋ/ | bulwark |
| 23 | `ˈi: m p` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604806 ethempetere /ɛˈθi:m.pʰə.tər/; 2605092 advymportanga /ədˌvi:m.pɔrˈtʰæŋ.gə/; 2605452 rempaged /ˈri:m.pʰədʒd/ |  |
| 24 | `ˈu ʒ m` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604873 trusiman /ˈtʰruʒ.mən/; 2606554 flusimen /ˈfluʒ.mən/; 2610272 jusimacking /ˈdʒuʒˌmæk.ɪŋ/ |  |
| 25 | `ˈɛ r ˈæ` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2607959 erratum /ˌɛˈræ.təm/; 2609419 merand /ˈmɛˌrænd/; 2609498 creserat /kʰrəˈzɛˌræt/ |  |
| 26 | `# ɪ z` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604602 esesses /əˈzɛs.ɪz/; 2606215 preisaciered /ˌpʰri:.əˈzeɪ.ʃɚd/; 2606349 izatious /ɪˈzeɪ.ʃəs/ |  |
| 27 | `ʒ i: #` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604124 awrgy /ˈɚʒ.i:/; 2604579 mopersiy /ˈmɑ.pɚʒ.i:/; 2605154 matempregied /ˌmæˈtʰɛm.pʰɚʒ.i:d/ |  |
| 28 | `ˈɛ s ˈaɪ` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604058 cessigher /ˈsɛˌsaɪ.ɚ/; 2605271 pesigher /ˈpʰɛˌsaɪ.ɚ/; 2605776 hecile /ˈhɛˌsaɪl/ |  |
| 29 | `f ˈaɪ z` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605542 iffizes /ɪˈfaɪz.ɪz/; 2606863 fises /ˈfaɪz.ɪz/; 2606904 rainfize /ˈreɪnˌfaɪz/ |  |
| 30 | `i: tʃ` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605615 ballenniches /bəˈlɛ.ni:tʃ.ɪz/; 2606697 affineacheting /əˈfɪ.ni:.tʃət.ɪŋ/; 2610362 whipaceiching /ˌwɪˈpʰeɪ.si:tʃ.ɪŋ/ |  |
| 31 | `l ˈæ l` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2606509 lallanic /ˈlæ.lə.nɪk/; 2611469 lalehas /ˌlæˈlɛ.həz/; 2611621 slallaing /ˈslæ.lə.ɪŋ/ |  |
| 32 | `n d ˈɚ` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604090 dandeuring /dənˈdɚ.ɪŋ/; 2606597 mindeur /mɪnˈdɚ/; 2608193 crulenders /kʰrə.lənˈdɚz/ |  |
| 33 | `p ˈɛ m` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604390 apemaniserbowl /eɪˌpʰɛ.məˈnɪ.zɚˌbaʊl/; 2604944 dispeameles /ˌdɪsˌpɛˌmɛˈli:z/; 2605339 crepempts /kʰrɪˈpʰɛmpts/ |  |
| 34 | `ɚ b ə` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605818 boomurbist /ˈbʊ.mɚ.bəst/; 2606624 seturbate /ˈsi:.tʰɚ.bət/; 2608670 jaterble /ˈdʒæ.tʰɚ.bəl/ |  |
| 35 | `ɚ ʃ ə` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605246 sedershas /ˈsɪ.dɚ.ʃəz/; 2605544 kingercial /ˈkʰɪŋ.ɚ.ʃəl/; 2607452 alanehitertion /ˌɑˌlɑ.ni:ˈhɪ.tɚ.ʃən/ |  |
| 36 | `ʃ ə #` | 155 (0.78%) | 4 (0.02%) | 36.0 | 2604003 pacias /ˈpʰæ.ʃəz/; 2604020 ciplacia /səˈpʰleɪ.ʃə/; 2604114 isluisha /ˈaɪ.lu.ʃə/ | acacia; geisha; inertia |
| 37 | `ˈɚ ʒ m` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604183 tursima /ˈtʰɚʒ.mə/; 2604225 wursima /ˈwɚʒˌmɑ/; 2604887 allersimels /əˈlɚʒ.məlz/ |  |
| 38 | `ˈɪ h` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604202 dehouded /ˈdɪˌhaʊd.əd/; 2604432 dehellest /ˈdɪˌhɛl.ɪst/ |  |
| 39 | `# ˈɪ v` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605827 evences /ˈɪ.vəns.ɪz/; 2606094 everses /ˈɪ.vɚs.əz/; 2611444 ivelinding /ˈɪvˌlaɪnd.ɪŋ/ |  |
| 40 | `f ˈaɪ k` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604827 ephiking /ˈɪˌfaɪk.ɪŋ/; 2610316 baffiking /ˌbæˈfaɪk.ɪŋ/; 2612908 affike /ˈæˌfaɪk/ |  |
| 41 | `i: l d` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605419 lamissaralded /ˌlæ.məˈsɛ.ri:ld.ɪd/; 2606119 prepealdly /ˈpʰrɛ.pi:ld.li:/; 2606965 ovephetild /ˌʌ.vəˈfɛ.tʰi:ld/ |  |
| 42 | `r ˈi: ʒ` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605547 aerizahs /ɛˈri:ʒˌɑz/; 2606763 reasuell /ˈri:ʒˌwɛl/; 2608829 burizinaby /bʊˈri:ʒ.ɪ.nə.bi:/ |  |
| 43 | `r ˈʌ l` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604106 rulpsects /ˈrʌlpˌsɛkts/; 2604267 rullextaing /ˈrʌ.lɛk.stə.ɪŋ/; 2604621 rullen /ˈrʌ.lən/ |  |
| 44 | `z ə s` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604864 gorsememsising /gɑrˈsmɛm.zəs.ɪŋ/; 2606011 seatlippexus /ˈsi:t.ləˌpʰɪg.zəs/; 2606283 shoxised /ˈʃɔg.zəst/ |  |
| 45 | `ə h ə` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605895 sanvahanting /ˈsæn.və.hənt.ɪŋ/; 2606549 etchertehal /ˈɛ.tʃɚ.tə.həl/; 2610875 lehallying /lə.həˈli:.ɪŋ/ |  |
| 46 | `ɪ ʒ` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604242 issiminds /ɪʒˈmaɪndz/; 2604726 easmolts /ɪʒˈməʊlts/; 2605310 lisurse /ləʒˈɚs/ |  |
| 47 | `ˈɛ r ˈu` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604892 rerubes /ˈrɛˌrubz/; 2605673 airunitic /ˌɛˈru.nə.tʰɪk/; 2606421 rerue /ˈrɛˌru/ |  |
| 48 | `ɪ r #` | 44 (0.22%) | 1 (0.00%) | 30.9 | 2604806 ethempetere /ɛˈθi:m.pʰə.tər/; 2605453 phomperes /ˈfəʊm.pərz/; 2605967 clineres /ˈkʰlaɪ.nərz/ | cashmere |
| 49 | `h i: #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2606599 merhie /ˈmɚ.hi:/; 2607386 heisehied /ˈɛ.zə.hi:d/; 2607472 bronmayhi /brənˈmeɪ.hi:/ |  |
| 50 | `ŋ ə l` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605421 critibinguling /ˌkrɪ.tʰi:ˈbɪŋ.əl.ɪŋ/; 2605634 dingles /ˈdɪŋ.əlz/; 2606463 shangiledgiest /ˌʃæŋ.əˈlɛ.dʒi:.ɪst/ |  |
| 51 | `ˈeɪ ʒ w` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604618 malaisuadersest /mɑˈleɪʒ.wə.dɚz.ɪst/; 2606070 aisual /ˈeɪʒ.wəl/; 2606700 latiwip /ˈleɪʒ.wɪp/ |  |
| 52 | `ˈæ n ˈeɪ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605530 lanable /ˈlæˌneɪ.bəl/; 2606210 lanacia /ˌlæˈneɪ.ʃə/; 2606273 scranays /ˈskræˌneɪz/ |  |
| 53 | `ˈɚ k t` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605573 enfurctic /ɛnˈfɚk.tɪk/; 2606744 berctives /ˈbɚk.tʰɪvz/; 2607398 furctorker /ˈfɚk.tʰɚk.ɚ/ |  |
| 54 | `ˈɚ ʒ w` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2609076 furrswernay /ˈfɚʒ.wɚˌneɪ/; 2610253 persiwooed /ˈpʰɚʒˌwud/; 2610308 worsuitmos /ˈwɚʒˌwaɪt.məʊs/ |  |
| 55 | `ŋ k s` | 41 (0.20%) | 1 (0.00%) | 28.8 | 2604199 inksind /ˈɪŋkˌsaɪnd/; 2604747 rebunkspind /ˌrɪ.bəŋkˈspaɪnd/; 2605676 sunkstened /ˈsʌŋk.stənd/ | prankster |
| 56 | `# w ɚ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2609360 wervates /wɚˈveɪts/; 2610670 wurnark /wɚˈnɚk/; 2612456 whirfaw /wɚˈfɔ/ |  |
| 57 | `# ˈɪ dʒ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604220 idgets /ˈɪ.dʒəts/; 2606178 edgehations /ˈɪdʒˌheɪ.ʃənz/; 2606519 ejurst /ˈɪ.dʒɚst/ |  |
| 58 | `b ˈæ m` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2606167 bamps /bæmps/; 2606962 outbammated /ˈaʊtˌbæˌmeɪt.əd/; 2607110 misbamendaling /ˌmɪsˈbæˌmɛn.dəl.ɪŋ/ |  |
| 59 | `k ʃ i:` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607294 vorkshy /ˈvɚk.ʃi:/; 2607759 ackshy /ˈæk.ʃi:/; 2611932 uckshy /ˈʌk.ʃi:/ |  |
| 60 | `w ˈʊ r` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2608402 woors /wʊrz/; 2609506 wooriting /ˈwʊˌraɪt.ɪŋ/; 2612216 unwooring /ənˈwʊr.ɪŋ/ |  |
| 61 | `ˈɑ l ˈaɪ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2606887 knowly /ˈnɑˌlaɪ/; 2608863 molleyed /ˈmɑˌlaɪd/; 2609130 challeyes /ˈʃɑˌlaɪz/ |  |
| 62 | `ˈɑ l ˈeɪ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604160 mollay /ˈmɑˌleɪ/; 2604986 wallay /ˌwɑˈleɪ/; 2606443 alaints /ˌɑˈleɪnts/ |  |
| 63 | `ˈɛ l ˈeɪ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604260 glelakes /ˈglɛˌleɪks/; 2604552 cellacella /ˌsɛˈleɪ.sɪ.lə/; 2610376 lellaging /ˈlɛˌleɪdʒ.ɪŋ/ |  |
| 64 | `ˈɛ r ˈaɪ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2608341 jeride /ˈdʒɛˌraɪd/; 2608381 airizes /ˈɛˌraɪz.ɪz/; 2608679 epilarile /ˌɪ.pəˈlɛˌraɪl/ |  |
| 65 | `dʒ ˈɛ d` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606141 wigedone /ˌwaɪˈdʒɛˌdəʊn/; 2610654 jeadetrage /ˈdʒɛ.dəˌtʰreɪdʒ/; 2612254 jeaderst /ˈdʒɛ.dɚst/ |  |
| 66 | `g z ə` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606011 seatlippexus /ˈsi:t.ləˌpʰɪg.zəs/; 2606113 rexcences /ˈrɛg.zəns.ɪz/; 2606283 shoxised /ˈʃɔg.zəst/ |  |
| 67 | `h ˈəʊ t` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604818 hoated /ˈhəʊt.ɪd/; 2606531 ejerhote /ˌɪ.dʒɚˈhəʊt/; 2607739 remperhoat /ˈrɛm.pʰɚˌhəʊt/ |  |
| 68 | `i: k #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606350 remingrecked /ˌrɪˈmɪn.gri:kt/; 2607791 shanliked /ˈʃæn.li:kt/; 2608139 chiteic /ˈtʃaɪ.tʰi:k/ |  |
| 69 | `i: tʃ #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605615 ballenniches /bəˈlɛ.ni:tʃ.ɪz/; 2610362 whipaceiching /ˌwɪˈpʰeɪ.si:tʃ.ɪŋ/; 2610722 hestaritch /ˌhɛˈstɛ.ri:tʃ/ |  |
| 70 | `m ˈæ b` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606643 mabslised /ˈmæbˌslaɪzd/; 2607858 rexcomammabbed /ˈrɪk.skə.məˌmæbd/; 2607998 mablaces /ˈmæˌbleɪs.ɪz/ |  |
| 71 | `p ˈɚ d` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604699 pardie /ˈpʰɚˌdaɪ/; 2605252 purding /ˈpʰɚd.ɪŋ/; 2607772 pardmas /ˈpʰɚd.məz/ |  |
| 72 | `s ɚ n` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605886 pinserns /ˈpʰɪn.sɚnz/; 2606089 pexcernices /ˈpʰeɪk.sɚˌnaɪs.ɪz/; 2607774 shitusurnda /ʃɪˈtʃu.sɚn.də/ |  |
| 73 | `s ɪ ʃ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605803 abifercish /əˈbɪ.fɚ.sɪʃ/; 2607099 cetulceshivered /səˈtʰʌl.sɪˌʃi:.vɚd/; 2608029 mepordexish /ˈmɛ.pʰɔrˌdɛk.sɪʃ/ |  |
| 74 | `s ˈaɪ v` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605621 impsives /ˈɪmpˌsaɪvz/; 2606925 outsive /ˈaʊtˌsaɪv/; 2607035 spetercival /ˌspɛ.tʰɚˈsaɪ.vəl/ |  |
| 75 | `w ˈɔ #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605963 marwaw /ˈmɑrˌwɔ/; 2612317 overrheavywaw /ˈəʊ.vɚˌrɛ.vi:ˌwɔ/; 2612861 linwaws /lɪnˈwɔz/ |  |
| 76 | `ə p ˈɚ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605404 raperple /rəˈpɚ.pʰəl/; 2605446 scoperes /skəˈpʰɚz/; 2605666 apirthmesses /əˈpʰɚθ.mɪs.ɪz/ |  |
| 77 | `ʒ ɪ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604673 pillusist /pʰəˈluʒ.əst/; 2608829 burizinaby /bʊˈri:ʒ.ɪ.nə.bi:/; 2609018 loontiliziter /ˌlun.təˈli:ʒ.ɪt.ɚ/ |  |
| 78 | `ˈɔ r ˈaɪ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604957 wariceba /ˈwɔˌraɪs.bə/; 2606759 warises /ˈwɔˌraɪz.əz/; 2606764 forively /ˈfɔˌraɪv.li:/ |  |
| 79 | `ˈəʊ ʒ w` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606202 blosuushes /ˈbləʊʒˌwʊʃ.ɪz/; 2607313 hosuers /ˈhəʊʒ.wɚz/; 2611456 noswans /ˈnəʊʒˌwɑnz/ |  |
| 80 | `ˈɜ #` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2607682 rhed /rɜd/; 2608546 estigercee /ɪˈstɪ.dʒɚˌsɜ/; 2608791 dinne /ˈdɪˌnɜ/ |  |
| 81 | `d s ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604241 baterdsuls /ˈbæ.tʰɚd.səlz/; 2604648 pulaverdsa /ˌpʰʌˈleɪ.vɚd.sə/; 2604918 vindsum /ˈvaɪnd.səm/ |  |
| 82 | `d s ɪ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607644 poldsist /ˈpəʊld.sɪst/; 2610174 chandsist /ˈtʃænd.səst/; 2615555 pearldsin /ˈpʰɚld.sən/ |  |
| 83 | `f ˈɪ m` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604720 phymbook /ˈfɪmˌbʊk/; 2606156 femite /ˈfɪˌmaɪt/; 2608339 pophymn /pʰəˈfɪm/ |  |
| 84 | `g ˈeɪ s` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607448 tragase /ˈtʰræˌgeɪs/; 2608820 bangaistable /ˈbæŋˌgeɪst.ə.bəl/; 2613009 bygaicise /ˌbaɪˌgeɪˈsaɪz/ |  |
| 85 | `h ə t` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2605532 hatlaned /hətˈleɪnd/; 2606166 irlhatorvel /ˈɚl.həˌtʰɔr.vəl/ |  |
| 86 | `h ˈɑ n` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604052 afelerhoness /ə.fə.lɚˈhɑ.nəs/; 2607716 hanetement /ˈhɑˌni:t.mənt/; 2610572 senhonpent /ˈsi:nˌhɑn.pənt/ |  |
| 87 | `k ˈaʊ z` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607353 cousin /ˈkʰaʊ.zən/; 2610216 sturkeousal /ˈstɚˌkaʊ.zəl/; 2612840 kexercowsed /ˈkɪg.zɚˌkʰaʊzd/ |  |
| 88 | `l ɪ l` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604766 shanilillaved /ˈʃeɪ.nɪ.lɪˌleɪvd/; 2605712 aglelay /ə.glɪˈleɪ/; 2607316 eselelay /ˌɪˈzɛ.ləˌleɪ/ |  |
| 89 | `n ə h` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606731 figinahine /ˌfɪ.dʒə.nəˈhaɪn/; 2607446 unahyr /ˈʌ.nə.hɚ/; 2610732 augainhaher /ɑˈgɛ.nə.hɚ/ |  |
| 90 | `p ˈi: m` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604155 peammome /ˈpʰi:ˌməʊm/; 2604770 peamaza /ˈpʰi:.mə.zə/; 2606951 peem /pʰi:m/ |  |
| 91 | `p ˈɛ v` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604590 hingapevent /ˌhɪŋ.əˈpʰɛ.vənt/; 2605262 oppevald /ˈɑˌpɛ.vəld/; 2606809 peverve /ˈpʰɛ.vɚv/ |  |
| 92 | `s ˈu l` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605120 soolhoorly /ˈsulˌhʊr.li:/; 2605340 sulgirld /ˈsul.gɚld/; 2606007 tansoul /ˈtʰænˌsul/ |  |
| 93 | `v ˈɚ k` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606427 deverked /di:ˈvɚkt/; 2607294 vorkshy /ˈvɚk.ʃi:/; 2607603 virsity /ˈvɚs.ɪ.ti:/ |  |
| 94 | `ʃ ə d` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2608102 rectiod /ˈrɪk.ʃəd/; 2609004 gonorshids /ˈgɑ.nɚ.ʃədz/; 2609789 colimatied /ˈkʰɑ.ləˌmeɪ.ʃəd/ |  |
| 95 | `ˈʌ t ɪ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2608588 subtittabusa /ˈsʌ.tʰɪ.təˌbʌ.sə/; 2610057 jating /ˈdʒʌ.tɪŋ/; 2610761 futifellevecreds /ˌfʌ.tɪ.fə.ləˈvɪ.kɚdz/ |  |
| 96 | `ŋ ə` | 76 (0.38%) | 3 (0.01%) | 22.8 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604590 hingapevent /ˌhɪŋ.əˈpʰɛ.vənt/; 2604942 punguns /ˈpʰʌŋ.ənz/ | gingham; orangutan; thingamabob |
| 97 | `n ˈeɪ #` | 52 (0.26%) | 2 (0.01%) | 21.9 | 2604600 beneigh /bəˈneɪ/; 2604719 smeneigh /ˌsmɛˈneɪ/; 2605885 neighly /ˈneɪ.li:/ | nay; neigh |
| 98 | `f ˈɔ #` | 31 (0.15%) | 1 (0.00%) | 21.9 | 2605648 alliluffawing /ˈæ.lə.ləˌfɔ.ɪŋ/; 2606369 acuffaw /ə.kʰəˈfɔ/; 2607721 beffawed /bɪˈfɔd/ | guffaw |
| 99 | `# ɪ b` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605325 ebean /ɪˈbi:n/; 2605596 eboarying /əˈbɔ.ri:.ɪŋ/; 2607335 ebseld /ɪbˈsi:ld/ |  |
| 100 | `# ɪ ʃ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604507 issive /əˈʃi:v/; 2607558 issiving /ɪˈʃɪv.ɪŋ/; 2608879 issainedicale /ɪˈʃeɪ.nə.dəˌkʰeɪl/ |  |
| 101 | `# ˈɛ z` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604283 heisony /ˈɛzˌni:/; 2604974 heisas /ˈɛ.zəz/; 2607386 heisehied /ˈɛ.zə.hi:d/ |  |
| 102 | `d ˈɔ l` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604538 dault /dɔlt/; 2609128 dawl /dɔl/; 2612240 dawl /dɔl/ |  |
| 103 | `f ˈɔ t` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605902 fautihirs /ˌfɔ.ti:ˈhɚz/; 2609259 verfotty /vɚˈfɔ.tʰi:/; 2614325 fautenod /ˈfɔ.tʰi:.nəd/ |  |
| 104 | `h ɪ n` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605237 hinchate /hɪnˈtʃeɪt/; 2607691 hinorete /hɪˈnɔˌri:t/; 2611364 hintercceenow /hɪnˈtʰɚk.si:ˌnaʊ/ |  |
| 105 | `i: p #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2607515 dessuthiped /ˌdɛˈʃu.θi:pt/; 2610016 asheldipable /ˈeɪˌʃɛl.di:p.ə.bəl/; 2610922 weedniped /ˈwi:d.ni:pt/ |  |
| 106 | `k ˈi: d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605638 eccuskeed /əˌkʰʌˈski:d/; 2610162 achydie /əˈki:ˌdaɪ/; 2611359 unchedes /ˌʌnˈkʰi:dz/ |  |
| 107 | `l ɪ r` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605944 sulirawed /ˈsʌ.lɪˌrɔd/; 2610137 spolyrineness /ˈspɑ.ləˌri:n.nəs/; 2612885 slirapaybe /slɪˈræ.pʰeɪ.bi:/ |  |
| 108 | `l ˈɚ d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604112 cablurd /kʰəˈblɚd/; 2608454 deplird /dəˈpʰlɚd/; 2612540 illording /ɪˈlɚd.ɪŋ/ |  |
| 109 | `l ˈɚ s` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605482 allursism /əˈlɚs.əz.əm/; 2606227 unclersting /ˌʌnˈkʰlɚst.ɪŋ/; 2607569 allurces /əˈlɚs.əz/ |  |
| 110 | `n ˈu ʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604154 nusobed /ˈnuʒˌəʊbd/; 2605402 nusegianist /ˈnuʒ.i:.dʒə.nəst/; 2611328 nuseway /ˈnuʒˌweɪ/ |  |
| 111 | `s i: d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605184 ranseeded /ˈræn.si:d.ɪd/; 2608232 gisonociding /ˌgɪ.səˈnɑ.si:d.ɪŋ/; 2609662 inseeds /ˈɪn.si:dz/ |  |
| 112 | `s w ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604681 keysuins /ˈkʰi:.swənz/; 2605228 rostswons /ˈrəʊst.swənz/; 2605511 shasua /ˈʃeɪ.swə/ |  |
| 113 | `tʃ ɚ t` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606231 inepurchertel /ˌɪnˌi:.pʰɚ.tʃɚˈtʰɛl/; 2606549 etchertehal /ˈɛ.tʃɚ.tə.həl/; 2612675 meacherting /ˈmɛ.tʃɚt.ɪŋ/ |  |
| 114 | `ŋ ˈeɪ t` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2609627 flingate /ˈflɪŋˌeɪt/; 2609964 pyzinate /ˈpʰɪ.zɪŋˌeɪt/; 2610711 gnangatey /næŋˈeɪ.ti:/ |  |
| 115 | `ɚ f #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604036 slenadorffed /ˌslɛˈnæ.dɚft/; 2605750 uttatirffs /ˈʌ.tʰə.tɚfs/; 2606333 olorefs /ˈɑ.lɚfs/ |  |
| 116 | `ɚ θ #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2608084 radorthity /ˌræˈdɚθ.ɪ.ti:/; 2608956 inadorsireth /ɪˈneɪ.dɚʒ.ɚθ/; 2610223 atherths /ˈæ.ðɚθs/ |  |
| 117 | `ɪ d ˈɚ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606260 ederboist /ɪˈdɚ.bɔɪst/; 2606939 fidirks /fɪˈdɚks/; 2610998 pidertinen /pʰɪˈdɚ.tʰə.nən/ |  |
| 118 | `ʃ ə dʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604978 issage /ˈɪ.ʃədʒ/; 2605508 entiage /ˈɪn.ʃədʒ/; 2605952 hartiages /ˈhɑr.ʃədʒ.əz/ |  |
| 119 | `ʒ w ˈeɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606672 overedorsuange /ˈəʊ.vɚˌeɪ.dɚʒˌweɪndʒ/; 2607608 misuading /mɪʒˈweɪd.ɪŋ/; 2610222 dreasway /ˈdri:ʒˌweɪ/ |  |
| 120 | `ʒ w ˈɛ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606763 reasuell /ˈri:ʒˌwɛl/; 2608709 busuent /ˈbuʒˌwɛnt/; 2614100 coosweb /ˈkʰuʒˌwɛb/ |  |
| 121 | `ˈæ s ˈaɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604008 casind /ˈkʰæˌsaɪnd/; 2608909 sacite /ˈsæˌsaɪt/; 2610720 basize /ˈbæˌsaɪz/ |  |
| 122 | `ˈæ t ˈeɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604172 antaperst /ˌæˈtʰeɪ.pɚst/; 2604387 scatater /ˈskæˌtʰeɪt.ɚ/; 2605501 gattail /ˈgæˌtʰeɪl/ |  |
| 123 | `ˈæ t ˈəʊ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2609465 fateau /ˈfæˌtʰəʊ/; 2611876 cateau /ˈkʰæˌtʰəʊ/; 2613554 statoltic /ˈstæˌtəʊl.tʰɪk/ |  |
| 124 | `ˈɚ n d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604425 dernda /ˈdɚn.də/; 2607340 serndics /ˈsɚn.dɪks/; 2608479 turndye /ˈtʰɚnˌdaɪ/ |  |
| 125 | `ˈɛ l ˈi:` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604168 yelete /ˈjɛˌli:t/; 2604944 dispeameles /ˌdɪsˌpɛˌmɛˈli:z/; 2605513 peletion /ˈpɛˌli:.ʃən/ |  |
| 126 | `ˈɛ s ˈi:` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605798 oeceals /ˈɛˌsi:lz/; 2608525 aeseeve /ˌɛˈsi:v/; 2609248 gueseeds /ˈgɛˌsi:dz/ |  |
| 127 | `w ə #` | 29 (0.14%) | 1 (0.00%) | 20.5 | 2604518 natiqua /næˈtʰɪ.kʰwə/; 2605511 shasua /ˈʃeɪ.swə/; 2606572 wrisuas /ˈrɪʒ.wəz/ | aqua |
| 128 | `n d ˈi:` | 48 (0.24%) | 2 (0.01%) | 20.2 | 2604695 undeard /ənˈdi:rd/; 2604782 rindeer /ˌrɪnˈdi:.ɚ/; 2604834 rendeals /ˌrɛnˈdi:lz/ | attendee; endear |
| 129 | `ŋ ˈeɪ` | 28 (0.14%) | 1 (0.00%) | 19.8 | 2604532 langacial /ˈlæŋˌeɪ.ʃəl/; 2605714 hangay /ˈhæŋˌeɪ/; 2607247 rongeishy /ˌrɑŋˈeɪ.ʃi:/ | martingale |
| 130 | `ə n j` | 28 (0.14%) | 1 (0.00%) | 19.8 | 2604420 endranyath /ˈɑn.drənˌjɑθ/; 2605011 tillainune /ˈtʰɪ.lənˌjun/; 2605403 atranewtest /ˈeɪ.tʰrənˌjut.ɪst/ | unusual |
| 131 | `ˈæ ŋ ə` | 28 (0.14%) | 1 (0.00%) | 19.8 | 2605493 langaist /ˈlæŋ.ə.ɪst/; 2605909 panguned /ˈpʰæŋ.ənd/; 2606463 shangiledgiest /ˌʃæŋ.əˈlɛ.dʒi:.ɪst/ | orangutan |
| 132 | `ˈɚ z` | 27 (0.14%) | 1 (0.00%) | 19.1 | 2604209 gistars /dʒəˈstɚz/; 2604591 arrs /ɚz/; 2604847 cirsing /ˈsɚz.ɪŋ/ | jersey |
| 133 | `s ˈaɪ #` | 45 (0.23%) | 2 (0.01%) | 19.0 | 2604058 cessigher /ˈsɛˌsaɪ.ɚ/; 2604599 jusai /ˈdʒʌˌsaɪ/; 2604619 isigh /aɪˈsaɪ/ | bonsai; sigh |
| 134 | `ʃ ə t` | 44 (0.22%) | 2 (0.01%) | 18.6 | 2604011 aniciet /ˌæˈnɪ.ʃət/; 2604035 utiate /ˈju.ʃət/; 2604347 neulaciates /ˌnuˈleɪ.ʃəts/ | associative; initiative |
| 135 | `t ˈɚ d` | 26 (0.13%) | 1 (0.00%) | 18.4 | 2604096 ceterd /səˈtɚd/; 2604306 rewittorded /ˌrɪ.wɪˈtʰɚd.ɪd/; 2604458 contarded /kʰənˈtʰɚd.ɪd/ | sturdy |
| 136 | `ˈɛ r ˈəʊ` | 25 (0.13%) | 1 (0.00%) | 17.7 | 2604133 harrown /ˌhɛˈrəʊn/; 2604406 ferrostive /ˌfɛˈrəʊst.ɪv/; 2604769 aerone /ˈɛˌrəʊn/ | farrow |
| 137 | `ʒ w` | 89 (0.45%) | 5 (0.02%) | 17.0 | 2604328 cousuan /ˈkʰuʒ.wən/; 2604411 trousuy /ˈtʰruʒˌwi:/; 2604618 malaisuadersest /mɑˈleɪʒ.wə.dɚz.ɪst/ | bourgeois; bourgeoisie; visualization |
| 138 | `ʒ ə l` | 23 (0.12%) | 1 (0.00%) | 16.3 | 2604693 spellisial /ˈspɛˌlɪʒ.əl/; 2605479 seizeling /ˈsi:ʒ.əl.ɪŋ/; 2606626 jahissial /dʒəˈhɪʒ.əl/ | ambrosial |
| 139 | `ɛ t` | 22 (0.11%) | 1 (0.00%) | 15.6 | 2604001 etasimal /ɛˈtʰeɪʒ.məl/; 2604203 untirambates /ənˈtʰaɪˌræm.bɛts/; 2605002 weateems /wɛˈtʰi:mz/ | sextuplet |
| 140 | `d ˈɪ n` | 78 (0.39%) | 5 (0.02%) | 14.9 | 2604099 dentast /ˈdɪn.təst/; 2604150 dinnow /ˌdɪˈnəʊ/; 2604676 dinnergs /ˈdɪ.nɚgz/ | din; dingy; dinnertime |
| 141 | `# ɪ t` | 35 (0.17%) | 2 (0.01%) | 14.8 | 2604473 iticentaracegans /ɪˌtʰɪˌsɛnˌtʰɛ.rəˈsi:.gənz/; 2604645 itwosted /ɪˈtʰust.ɪd/; 2605450 eterm /ɪˈtʰɚm/ | eternal; eternity |
| 142 | `ʃ ə m` | 35 (0.17%) | 2 (0.01%) | 14.8 | 2604034 saptiom /ˈsæp.ʃəm/; 2604580 pensum /ˈpʰɛn.ʃəm/; 2605041 deshemer /ˈdɛ.ʃəm.ɚ/ | chemise; militiamen |
| 143 | `t ˈi: s` | 34 (0.17%) | 2 (0.01%) | 14.4 | 2605094 teast /tʰi:st/; 2605495 steaster /ˈsti:st.ɚ/; 2606085 suntiece /ˈsʌnˌtʰi:s/ | amniocentesis; teaspoon |
| 144 | `b ə m` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604349 verbamerer /ˈvɚ.bə.mɚ.ɚ/; 2605014 tubbomy /ˈtʌ.bəˌmi:/; 2607082 rollbumism /ˈrəʊl.bəm.əz.əm/ | album |
| 145 | `h ˈɛ s` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2605776 hecile /ˈhɛˌsaɪl/; 2607070 hesses /ˈhɛs.ɪz/; 2610561 hesagile /ˌhɛˈsɪ.dʒəl/ | behest |
| 146 | `t ˈɚ s` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604906 tursts /tʰɚsts/; 2605817 dintersted /dɪnˈtʰɚst.ɪd/; 2606528 centerst /sənˈtɚst/ | terse |
| 147 | `w ɚ #` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604454 vautequorer /ˈvɔ.ti:.kwɚ.ɚ/; 2605728 peerenalower /ˌpʰi:.rəˈnæ.lə.wɚ/; 2605905 peakeweral /ˌpʰi:ˈkwɚ.əl/ | thundershower |
| 148 | `ɪ r ˈi:` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604718 perield /pʰɪˈri:ld/; 2606125 erields /əˈri:ldz/; 2608218 crerietible /kʰrɪˈri:.tʰɪ.bəl/ | bacteriology |
| 149 | `ˈɔ r ˈi:` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2606469 forines /ˌfɔˈri:nz/; 2607691 hinorete /hɪˈnɔˌri:t/; 2608043 scorised /ˈskɔˌri:zd/ | gubernatorial |
| 150 | `s ˈɪ ʃ` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2604273 allelysitia /ˌæ.lə.ləˈsɪ.ʃə/; 2604744 dexiciate /dɪkˈsɪ.ʃət/; 2605324 esitionism /ɪˈsɪ.ʃən.əz.əm/ | transitional |
| 151 | `ɪ ʃ ə` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2604377 elitias /ˈɛ.lə.ʃəz/; 2606045 drupitias /ˈdrʌ.pɪ.ʃəz/; 2606782 scartitious /ˈskɑr.tɪ.ʃəs/ | embellishes |
| 152 | `ˈæ l ˈi:` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2610508 taline /ˈtʰæˌli:n/; 2610521 throtallipaned /ˈθrəʊˌtʰæˌli:.pənd/; 2611883 falique /ˈfæˌli:k/ | allegiances |
| 153 | `ˈɔ r ˈeɪ` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2605284 lauree /ˈlɔˌreɪ/; 2605716 wrorame /ˈrɔˌreɪm/; 2606171 torates /ˈtʰɔˌreɪts/ | mores |
| 154 | `# ˈɪ s` | 44 (0.22%) | 3 (0.01%) | 13.3 | 2604424 escrendately /ˈɪ.skrɪnˌdeɪt.li:/; 2605005 estral /ˈɪ.strəl/; 2605488 esplets /ˈɪ.spəlts/ | ischemia; ischemic; isthmus |
| 155 | `ˈɪ ŋ ə` | 31 (0.15%) | 2 (0.01%) | 13.1 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604590 hingapevent /ˌhɪŋ.əˈpʰɛ.vənt/; 2605131 synen /ˈsɪŋ.ən/ | gingham; thingamabob |
| 156 | `l ə l` | 43 (0.21%) | 3 (0.01%) | 13.0 | 2604273 allelysitia /ˌæ.lə.ləˈsɪ.ʃə/; 2604469 overlelastadaken /ˈəʊ.vɚ.ləˌlæ.steɪˌdeɪ.kʰən/; 2604939 renanolily /ˈri:.nə.nə.lə.li:/ | celluloid; hallelujah; milliliter |
| 157 | `# ˈɪ z` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2605661 esurrge /ˈɪ.zɚdʒ/; 2607316 eselelay /ˌɪˈzɛ.ləˌleɪ/; 2608044 easered /ˈɪ.zɚd/ | ism |
| 158 | `p ˈɚ n` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604683 purns /pʰɚnz/; 2607740 pernises /ˈpʰɚ.nəs.əz/; 2609222 jonspurn /ˌdʒɑnˈspɚn/ | spurn |
| 159 | `r ˈaɪ l` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604089 retriles /ˌrɪˈtʰraɪlz/; 2604704 congrild /ˈkʰɑnˌgraɪld/; 2605663 chrile /kʰraɪl/ | rile |
| 160 | `ˈi: n d` | 30 (0.15%) | 2 (0.01%) | 12.7 | 2605528 ecleands /ɪˈkʰli:ndz/; 2607097 holleandee /ˌhɑˈli:nˌdi:/; 2607718 badorsuadendy /ˌbæ.dɚʒ.wəˈdi:n.di:/ | fiend; fiendish |
| 161 | `ˈu s t` | 65 (0.33%) | 5 (0.02%) | 12.4 | 2604041 tournusts /ˈtʰɚnˌjusts/; 2604645 itwosted /ɪˈtʰust.ɪd/; 2604820 outcoosting /ˈaʊtˌkʰust.ɪŋ/ | acoustic; acoustically; boost |
| 162 | `ɛ d` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604206 discomadedive /ˌdɪs.kəˈmeɪ.dɪ.dɪv/; 2604721 pheady /fɪˈdi:/; 2604878 spedosed /spɛˈduzd/ | forehead |
| 163 | `ˈæ l ˈeɪ` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604397 brallate /ˌbræˈleɪt/; 2606274 mallange /ˈmæˌleɪndʒ/; 2610868 disfalate /ˌdɪsˈfæˌleɪt/ | chalet |
| 164 | `ˈəʊ m b` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2605071 senategangomby /sɪˌneɪ.təˈgeɪnˌgəʊm.bi:/; 2605549 rombrons /ˈrəʊm.brənz/; 2606934 rombes /ˈrəʊm.bəz/ | homeboys |
| 165 | `r ˈæ l` | 28 (0.14%) | 2 (0.01%) | 11.9 | 2604397 brallate /ˌbræˈleɪt/; 2604685 pralvard /ˈpʰræl.vɚd/; 2606439 wralpa /ˈræl.pə/ | heraldic; rally |
| 166 | `s ˈi: l` | 49 (0.24%) | 4 (0.02%) | 11.5 | 2604636 sealed /si:ld/; 2605395 treceild /ˈtʰrɪˌsi:ld/; 2605798 oeceals /ˈɛˌsi:lz/ | ceiling; conceal; seal |
| 167 | `d b ə` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2606076 mismidbles /ˌmɪsˈmɪd.bəlz/; 2608776 fencidbet /ˈfɛn.səd.bət/; 2609378 hidebants /ˈhaɪd.bənts/ | bedbug |
| 168 | `n ˈɚ #` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2605759 queneur /kʰəˈnɚ/; 2605790 haneurs /ˌhæˈnɚz/; 2610027 sleeneurize /sləˈnɚ.aɪz/ | entrepreneur |
| 169 | `ə n tʃ` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604716 concurred /kʰənˈtʃɚd/; 2604949 kruntupe /kʰrənˈtʃup/; 2608147 unchooking /ənˈtʃʊk.ɪŋ/ | concerto |
| 170 | `ˈi: n s` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2606013 steavensaly /ˈstɛˌvi:n.sə.li:/; 2606124 fiencize /ˈfi:nˌsaɪz/; 2609934 indeancema /ɪnˈdi:n.sə.mə/ | greenstone |
| 171 | `ˈu n t` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604838 nuntroove /ˈnunˌtʰruv/; 2607788 pertunetied /pʰɚˈtʃun.ti:d/; 2608485 suntautolds /ˈsun.tʰɔˌtʰəʊldz/ | noontime |
| 172 | `ˈɪ g z` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604049 dexilard /ˈdɪg.zə.lɚd/; 2605795 exieldity /ˌɪgˈzi:ld.ə.ti:/; 2606011 seatlippexus /ˈsi:t.ləˌpʰɪg.zəs/ | zigzag |
| 173 | `ˈɛ r ˈeɪ` | 26 (0.13%) | 2 (0.01%) | 11.0 | 2604358 barrateful /ˌbɛˈreɪt.fəl/; 2605172 arrater /ˈɛˌreɪt.ɚ/; 2605265 gerrate /ˈdʒɛˌreɪt/ | narrate; serrate |
| 174 | `b ˈɪ n` | 36 (0.18%) | 3 (0.01%) | 10.9 | 2604549 bints /bɪnts/; 2605598 benspinuex /ˈbɪn.spənˌwɛks/; 2605687 byngist /ˈbɪn.dʒəst/ | bin; binge; rabbinic |
| 175 | `ˈɪ n ʃ` | 36 (0.18%) | 3 (0.01%) | 10.9 | 2604292 inshicked /ˌɪnˈʃɪkt/; 2605119 tinciate /ˈtʰɪn.ʃət/; 2605508 entiage /ˈɪn.ʃədʒ/ | insurance; kinship; provincial |
| 176 | `m ˈɑ p` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604579 mopersiy /ˈmɑ.pɚʒ.i:/; 2605998 mopincialer /ˈmɑ.pʰɪn.ʃəl.ɚ/; 2607568 moposed /ˈmɑ.pəst/ | mop |
| 177 | `p ˈɔ #` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604368 spawing /ˈspɔ.ɪŋ/; 2606465 pawing /ˈpʰɔ.ɪŋ/; 2607787 dimpawness /dɪmˈpʰɔ.nəs/ | paw |
| 178 | `ɚ p t` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605085 fronturpted /ˈfrɑn.tʃɚpt.əd/; 2606109 uncarturpt /ˌʌnˈkʰɑr.tʰɚpt/; 2607995 atterpts /ˈæ.tɚpts/ | excerpt |
| 179 | `ˈi: n t` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604235 codentral /kʰəʊˈdi:n.tʰrəl/; 2606571 rentair /ˈri:n.tɪr/; 2608303 dehentyhyme /dɪˈhi:n.tʰi:ˌhaɪm/ | meantime |
| 180 | `ˈi: r d` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604447 deered /di:rd/; 2604695 undeard /ənˈdi:rd/; 2604735 comeard /ˈkʰəʊˌmi:rd/ | engineered |
| 181 | `ˈɑ ʃ ə` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605290 chanacia /tʃɛˈnɑ.ʃə/; 2606767 surmasha /sɚˈmɑ.ʃə/; 2607610 spaschal /ˈspɑ.ʃəl/ | caution |
| 182 | `h i:` | 25 (0.13%) | 2 (0.01%) | 10.6 | 2606599 merhie /ˈmɚ.hi:/; 2607098 lieverhevoke /li:ˈvɚ.hi:ˌvəʊk/; 2607386 heisehied /ˈɛ.zə.hi:d/ | hegemony; hemophiliac |
| 183 | `m p s` | 34 (0.17%) | 3 (0.01%) | 10.3 | 2604103 tempseem /ˌtʰɛmpˈsi:m/; 2604371 pimpseat /ˈpʰɪmpˌsi:t/; 2604480 sempstant /ˈsɛmp.stənt/ | campsite; dumpster; jumpsuit |
| 184 | `ə n ˈɚ` | 24 (0.12%) | 2 (0.01%) | 10.2 | 2605759 queneur /kʰəˈnɚ/; 2609022 peversinurchin /ˌpʰɛ.vɚ.səˈnɚ.tʃən/; 2609149 reganorliff /rə.gəˈnɚ.ləf/ | entrepreneur; entrepreneurship |
| 185 | `ˈi: l d` | 179 (0.90%) | 18 (0.09%) | 10.1 | 2604006 laireeld /ˌlɛˈri:ld/; 2604027 hadield /ˈhæˌdi:ld/; 2604042 outhelded /ˈaʊtˌhi:ld.əd/ | afield; airfield; backfield |
| 186 | `t ˈeɪ #` | 43 (0.21%) | 4 (0.02%) | 10.1 | 2604409 stays /steɪz/; 2604475 rostaying /ˈrəʊˌsteɪ.ɪŋ/; 2604487 inloftaying /ˌɪnˈlɔfˌtʰeɪ.ɪŋ/ | latte; mainstay; satay |
| 187 | `# ə z` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2606991 azucial /əˈzu.ʃəl/; 2607576 osimen /əˈzɪ.mən/; 2608447 azinnidor /əˈzɪ.nə.dɚ/ | azalea |
| 188 | `r m p` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605668 plarmpen /ˈpʰlɑrm.pən/; 2606055 carmplosting /ˈkʰɑrmˌpʰləʊst.ɪŋ/; 2606562 pharmpock /ˈfɑrmˌpɔk/ | armpit |
| 189 | `t ˈɚ l` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605627 iterlings /ɪˈtʰɚ.lɪŋz/; 2606860 terlocks /ˈtʰɚˌlɑks/; 2606892 acterltanonic /əkˈtʰɚl.tʰə.nəʊ.nɪk/ | sterling |
| 190 | `w ɪ k` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605915 wickunguns /wəˈkʰʌŋ.ənz/; 2607209 quecaying /kʰwɪˈkʰeɪ.ɪŋ/; 2610192 evewics /ˈɑv.wɪks/ | quixotic |
| 191 | `ɚ t ə` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604779 overpederticed /ˈəʊ.vɚˌpʰɛ.dɚ.təst/; 2606062 alimitertle /əˈlɪ.mɪ.tʰɚ.təl/; 2606549 etchertehal /ˈɛ.tʃɚ.tə.həl/ | comfortably |
| 192 | `k t ˈi:` | 23 (0.12%) | 2 (0.01%) | 9.8 | 2606269 bactiltone /ˌbækˈtʰi:lˌtʰəʊn/; 2607553 pectield /ˈpʰɛkˌtʰi:ld/; 2607794 octiquing /ˈɑkˌti:k.ɪŋ/ | abductee; inductee |
| 193 | `ʒ w ə` | 32 (0.16%) | 3 (0.01%) | 9.7 | 2604328 cousuan /ˈkʰuʒ.wən/; 2604618 malaisuadersest /mɑˈleɪʒ.wə.dɚz.ɪst/; 2606070 aisual /ˈeɪʒ.wəl/ | visualization; visualize; visually |
| 194 | `ɚ m #` | 41 (0.20%) | 4 (0.02%) | 9.6 | 2604321 ithermer /ˈɪ.ðɚm.ɚ/; 2605371 pretrandarms /ˈpʰrɛ.trən.dɚmz/; 2605607 lanstorm /ˈlæn.stɚm/ | flatworm; hookworm; roundworm |
| 195 | `n j ˈu` | 31 (0.15%) | 3 (0.01%) | 9.4 | 2604013 sinute /ˈsɪnˌjut/; 2604041 tournusts /ˈtʰɚnˌjusts/; 2604208 conumes /kʰɑnˈjumz/ | minuet; nonunion; unusual |
| 196 | `ʒ i:` | 22 (0.11%) | 2 (0.01%) | 9.4 | 2604124 awrgy /ˈɚʒ.i:/; 2604579 mopersiy /ˈmɑ.pɚʒ.i:/; 2605154 matempregied /ˌmæˈtʰɛm.pʰɚʒ.i:d/ | adagio; nauseating |
| 197 | `h ˈæ t` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2606114 hatty /ˈhæ.ti:/; 2607185 hatige /ˈhæ.tɪdʒ/; 2607638 hatile /ˈhæ.tʰəl/ | hat |
| 198 | `n ɪ r` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605051 merimaniral /ˌmɛ.rəˈmeɪ.nɪ.rəl/; 2605967 clineres /ˈkʰlaɪ.nərz/; 2608150 coneres /ˈkʰəʊ.nərz/ | nirvana |
| 199 | `r m b` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2606695 carmbetted /ˈkʰɑrmˌbɛt.ɪd/; 2606923 parmbaph /ˈpʰɑrmˌbæf/; 2608125 armbalker /ˈɑrmˌbɔk.ɚ/ | armband |
| 200 | `t ˈi: v` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2607875 tateaved /ˈtʰɑˌtʰi:vd/; 2610068 steaves /sti:vz/; 2611350 fentiveroltu /fɛnˈtʰi:v.rəʊlˌtʰu/ | stevedore |
| 201 | `ɪ l ə` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604303 feeptilible /ˈfi:p.tɪ.lə.bəl/; 2605322 imajilitarsop /əˌmeɪ.dʒə.ləˈtʰɚʒ.əp/; 2606010 osiliza /ˈɑ.sɪ.lə.zə/ | philatelic |
| 202 | `ˈi: m b` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604148 keymba /ˈkʰi:m.bə/; 2608109 vembons /ˈvi:m.bənz/; 2608732 treambaing /ˈtʰri:m.bə.ɪŋ/ | steamboat |
| 203 | `ˈɔ r ˈæ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604380 gorabbobood /ˌgɔˈræ.bəˌbʊd/; 2604614 orackeds /ˌɔˈræ.kɪdz/; 2608841 dooracenored /ˈdɔˌræ.snɚd/ | borax |
| 204 | `l j ˈu` | 21 (0.10%) | 2 (0.01%) | 9.0 | 2604616 hullupses /ˈhʌlˌjups.əz/; 2604797 lomolude /ˌlɑ.məʊlˈjud/; 2605349 foliew /ˈfəʊlˌju/ | devalue; devalued |
| 205 | `# ɪ d` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2606260 ederboist /ɪˈdɚ.bɔɪst/; 2606798 idolling /ɪˈdəʊl.ɪŋ/; 2608793 edield /ɪˈdi:ld/ | edema |
| 206 | `# ˈaɪ t` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2606263 itancholymble /ˌaɪ.tʰənˈkʰɑ.lɪm.bəl/; 2610111 itelition /ˈaɪtˌlɪ.ʃən/; 2610514 iting /ˈaɪt.ɪŋ/ | item |
| 207 | `b ˈɚ m` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604885 bermowader /ˈbɚ.məˌweɪd.ɚ/; 2605028 subermed /səˈbɚmd/; 2612917 bermoncal /ˈbɚ.mən.kəl/ | berm |
| 208 | `b ˈɪ ŋ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605421 critibinguling /ˌkrɪ.tʰi:ˈbɪŋ.əl.ɪŋ/; 2607458 binks /bɪŋks/; 2613688 bingle /ˈbɪŋ.əl/ | bingo |
| 209 | `dʒ ˈi: l` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604459 teadygield /ˈtʰɛ.di:ˌdʒi:ld/; 2604843 overescenogiels /ˈəʊ.vɚˌɛ.sə.nəˌdʒi:lz/; 2606116 disjungealing /ˌdɪsˈdʒʌnˌdʒi:l.ɪŋ/ | congeal |
| 210 | `k ˈʌ k` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604910 scuxicking /ˈskʌk.sɪk.ɪŋ/; 2605529 cucalled /ˈkʰʌˌkʰɔld/; 2606032 enicucken /ˌɛ.nɪˈkʰʌ.kən/ | cuckoo |
| 211 | `m ˈi: s` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605783 meased /mi:st/; 2607007 mymieces /məˈmi:s.ɪz/; 2610671 newsmist /ˈnuzˌmi:st/ | paramecium |
| 212 | `n ɚ s` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604064 mutners /ˈmʌt.nɚs/; 2605157 buresenersy /ˌbʊ.rəˈzɛ.nɚ.si:/; 2605308 snersirs /snɚˈsɚz/ | cornerstone |
| 213 | `n ˈɑ #` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604088 flynah /ˈflaɪˌnɑ/; 2605319 scenahs /ˈsɛˌnɑz/; 2608259 mignahing /mɪgˈnɑ.ɪŋ/ | nah |
| 214 | `r ˈæ r` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605823 rarinubvoil /ˌræˌraɪ.nəbˈvɔɪl/; 2605960 rarides /ˈræˌraɪdz/; 2606594 craraced /ˈkʰræˌreɪst/ | curare |
| 215 | `s ˈi: tʃ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604092 hoteseech /ˈhɑ.tʰi:ˌsi:tʃ/; 2606348 bornseeches /bɔrnˈsi:tʃ.əz/; 2610454 conseech /kʰənˈsi:tʃ/ | beseech |
| 216 | `t ɪ tʃ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607902 ititches /ˈɪ.tɪtʃ.ɪz/; 2608247 foctiches /ˈfɑk.tɪtʃ.əz/; 2611017 doddovectitchly /ˌdɑˌdʌˈvɛk.tʰɪtʃ.li:/ | divestiture |
| 217 | `t ˈʌ l` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607099 cetulceshivered /səˈtʰʌl.sɪˌʃi:.vɚd/; 2607406 stulkes /ˈstʌl.kʰəz/; 2607757 stullahly /ˈstʌ.lə.li:/ | stultify |
| 218 | `ˈæ f ˈaɪ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607692 prejaphites /ˌpʰri:ˈdʒæˌfaɪts/; 2609176 naphisity /ˌnæˈfɪz.ə.ti:/; 2610316 baffiking /ˌbæˈfaɪk.ɪŋ/ | graphite |
| 219 | `ˈæ t ˈi:` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604287 impateal /ˌɪmˈpʰæˌtʰi:l/; 2606819 tateld /ˈtæˌtʰi:ld/; 2608314 ratines /ˈræˌtʰi:nz/ | tatty |
| 220 | `ˈəʊ m p` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604700 plompline /ˈpʰləʊm.pʰlən/; 2605453 phomperes /ˈfəʊm.pərz/; 2606776 prompaled /ˈpʰrəʊm.pəld/ | homepage |
| 221 | `# t ɪ` | 20 (0.10%) | 2 (0.01%) | 8.5 | 2605498 ticur /tʰɪˈkʰɚ/; 2605853 untillaciusts /ˌʌn.təˈleɪ.ʃusts/; 2606494 tigeal /tʰɪˈgi:l/ | tympanic; tyrannosaurus |
| 222 | `ˈɪ v #` | 52 (0.26%) | 6 (0.03%) | 8.4 | 2604381 dive /dɪv/; 2604428 reprived /ˌrɪˈpʰrɪvd/; 2605153 tives /tʰɪvz/ | associative; forgive; give |
| 223 | `b ˈeɪ n` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2605013 bange /beɪndʒ/; 2605158 bainifive /ˈbeɪ.nəˌfaɪv/; 2606373 baint /beɪnt/ | bane; urbane |
| 224 | `t ɪ r` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2604806 ethempetere /ɛˈθi:m.pʰə.tər/; 2606571 rentair /ˈri:n.tɪr/; 2608482 setterity /ˌsɛˈtʰɪr.ɪ.ti:/ | bacteriology; tyrannosaurus |
| 225 | `t ˈeɪ d` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2605144 antadric /ænˈtʰeɪ.drɪk/; 2605506 antadify /æˈtʰeɪ.dəˌfaɪ/; 2608335 montaided /ˈmɑnˌtʰeɪd.əd/ | stadium; staid |
| 226 | `ˈɔ #` | 219 (1.09%) | 28 (0.13%) | 8.0 | 2604158 bothaw /ˈbɑˌðɔ/; 2604243 haw /hɔ/; 2604368 spawing /ˈspɔ.ɪŋ/ | bylaw; caw; chainsaw |
| 227 | `f t ə` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606771 hideftains /hɪˈdi:f.tənz/; 2607724 derfetalless /ˈdɚf.təl.ləs/; 2608735 prelftleness /ˈpʰrɛlf.təl.nəs/ | chieftain |
| 228 | `i: n ə` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605784 anvanrena /ənˈvæn.ri:.nə/; 2607524 inosadinent /ˌɪn.əʊˈzeɪ.di:.nənt/; 2610225 deceinent /ˈdɪ.si:.nənt/ | dreariness |
| 229 | `m p ɪ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604556 tomendempage /ˌtʰɑ.mənˈdɛm.pʰɪdʒ/; 2605056 bicamepingal /bɪˌkʰeɪmˈpʰɪŋ.əl/; 2605453 phomperes /ˈfəʊm.pərz/ | impish |
| 230 | `n ˈeɪ n` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604872 unanged /əˈneɪndʒd/; 2609078 chinange /ˈtʃɪˌneɪndʒ/; 2611256 benantermise /ˌbɪˈneɪn.tʰɚˌmi:z/ | inane |
| 231 | `t ˈeɪ v` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605838 coutavorke /ˈkʰaʊˌtʰeɪ.vɚ.kə/; 2609755 darpsontaves /ˈdɑrp.sənˌtʰeɪvz/; 2611745 mestave /ˈmɛˌsteɪv/ | stave |
| 232 | `ə b ˈəʊ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605917 izenabow /aɪˈzi:.nəˌbəʊ/; 2607586 sabbos /səˈbəʊz/; 2608061 pastobope /ˈpʰæ.stəˌbəʊp/ | jeroboam |
| 233 | `ˈaɪ f t` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604433 vifetida /ˈvaɪf.tɪ.də/; 2604435 priftwurb /ˈpʰraɪf.tʰwɚb/; 2609672 diftonield /ˈdaɪf.tʰɑˌni:ld/ | lifetime |
| 234 | `ˈeɪ d ɚ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604749 amaidertic /ˌæˈmeɪ.dɚ.tɪk/; 2605315 ederstritor /ˈeɪ.dɚ.strə.tɚ/; 2606672 overedorsuange /ˈəʊ.vɚˌeɪ.dɚʒˌweɪndʒ/ | nadir |
| 235 | `ˈæ n ˈi:` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605190 kranee /ˈkʰræˌni:/; 2605566 scraneve /ˈskræˌni:v/; 2606714 quanive /ˈkwæˌni:v/ | ranee |
| 236 | `k ˈɪ s` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2605876 chisk /kʰɪsk/; 2606035 chispol /ˈkʰɪˌspɔl/; 2608817 kisting /ˈkʰɪst.ɪŋ/ | anarchist; kiss |
| 237 | `d ˈi: l` | 38 (0.19%) | 5 (0.02%) | 7.3 | 2604027 hadield /ˈhæˌdi:ld/; 2604560 insideal /ˈɪn.sɪˌdi:l/; 2604834 rendeals /ˌrɛnˈdi:lz/ | deal; dealership; delouse |
| 238 | `d ɚ t` | 24 (0.12%) | 3 (0.01%) | 7.3 | 2604344 bivindert /ˈbaɪ.vɪn.dɚt/; 2604749 amaidertic /ˌæˈmeɪ.dɚ.tɪk/; 2604779 overpederticed /ˈəʊ.vɚˌpʰɛ.dɚ.təst/ | undertake; undertone; undertow |
| 239 | `d ˈɪ m` | 24 (0.12%) | 3 (0.01%) | 7.3 | 2605379 demelet /ˈdɪ.mə.lət/; 2605580 demateaw /ˈdɪ.mə.tɑ/; 2605637 demorts /ˈdɪ.mɚts/ | dim; diminution; dimple |
| 240 | `dʒ ə #` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604814 jeonodas /ˈdʒɛˌnɑ.dʒəz/; 2606866 vivarcizagia /vɪˈvɛr.səˌzeɪ.dʒə/; 2606890 spopronfenja /spə.prənˈfɛn.dʒə/ | ninja; nostalgia |
| 241 | `f ˈaɪ d` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2605128 cophyde /kʰəˈfaɪd/; 2606758 bemphided /ˈbɛmˌfaɪd.əd/; 2609557 inifide /ˈɪ.nəˌfaɪd/ | confide; sulfide |
| 242 | `k ə f` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604773 scafflint /skəˈflɪnt/; 2605128 cophyde /kʰəˈfaɪd/; 2606289 cophoe /kʰəˈfu/ | francophone; sycophantic |
| 243 | `t ˈeɪ m` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604717 stamble /ˈsteɪm.bəl/; 2605489 stames /steɪmz/; 2607709 bectamed /ˈbɛkˌtʰeɪmd/ | aspartame; tame |
| 244 | `t ˈɚ k` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2605525 cocatercon /kʰə.kəˈtʰɚ.kən/; 2606730 histaurks /hɪˈstɚks/; 2607006 adstork /ədˈstɚk/ | turkey; turquoise |
| 245 | `ˈəʊ l j` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604536 olyatz /ˈəʊlˌjɑts/; 2605349 foliew /ˈfəʊlˌju/; 2605977 oliamare /ˈəʊl.jəˌmɛr/ | imbroglio; magnolia |
| 246 | `h ə #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604529 deverha /ˈdɛ.vɚ.hə/; 2605115 psyha /ˈsaɪ.hə/; 2606345 borhaing /ˈbɚ.hə.ɪŋ/ | piranha |
| 247 | `k ˈɑ ʃ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2608903 tacash /ˈtʰæˌkʰɑʃ/; 2609063 orcosh /ˈɔrˌkʰɑʃ/; 2609780 cautialing /ˈkʰɑ.ʃəl.ɪŋ/ | caution |
| 248 | `k ˈɚ m` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606632 curmiding /ˈkʰɚ.məd.ɪŋ/; 2607295 curmoebus /ˈkʰɚ.mi:.bəs/; 2610411 acurminap /əˈkʰɚ.məˌnɑp/ | skirmish |
| 249 | `l i: n` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604017 ampallenth /əmˈpʰæ.li:nθ/; 2605054 esohazophelenth /ɪ.səˌheɪ.zəˈfɛ.li:nθ/; 2607871 subpalenteva /səˈpʰɑ.li:nˌtʰɛ.və/ | cleanliness |
| 250 | `l ˈaɪ r` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604441 flyricking /ˈflaɪ.rɪk.ɪŋ/; 2607421 plirtainvy /ˈpʰlaɪrˌteɪn.vi:/; 2611130 surplyred /ˈsɚˌpʰlaɪrd/ | lyre |
| 251 | `m b ˈi:` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2607177 overumbealtins /ˈəʊ.vɚˌʌmˌbi:l.tʰənz/; 2608428 bembeasmicking /bɛmˈbi:z.mɪk.ɪŋ/; 2608769 pambeaned /pʰæmˈbi:nd/ | drumbeat |
| 252 | `n ˈaʊ #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606374 brinow /brəˈnaʊ/; 2611364 hintercceenow /hɪnˈtʰɚk.si:ˌnaʊ/; 2613636 snenowing /snəˈnaʊ.ɪŋ/ | now |
| 253 | `p ˈaɪ d` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604500 lopided /ˈlɑˌpaɪd.ɪd/; 2608049 spidely /ˈspaɪd.li:/; 2615584 dearpides /ˈdɪrˌpʰaɪdz/ | spider |
| 254 | `s b ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604957 wariceba /ˈwɔˌraɪs.bə/; 2605819 wrossba /ˈrɔs.bə/; 2607011 bransble /ˈbræns.bəl/ | misbegotten |
| 255 | `s n ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604414 rebelsnessing /ˌrɪˈbɛl.snəs.ɪŋ/; 2608844 cisneterer /ˈsɪ.snə.tʰɚ.ɚ/; 2612157 snabhabs /snəbˈhæbz/ | rebelliousness |
| 256 | `s ˈɚ d` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604991 surd /sɚd/; 2606315 surder /ˈsɚd.ɚ/; 2609068 surrdoler /ˈsɚ.dəl.ɚ/ | absurd |
| 257 | `ə b ɚ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2607288 illiberster /ˈɪ.lə.bɚst.ɚ/; 2609313 stachabyrf /ˈstæ.ʃə.bɚf/; 2609896 inuburb /ˈɪ.nə.bɚb/ | caliber |
| 258 | `ˈi: l t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606269 bactiltone /ˌbækˈtʰi:lˌtʰəʊn/; 2607177 overumbealtins /ˈəʊ.vɚˌʌmˌbi:l.tʰənz/; 2609446 suneltz /ˌsʌˈni:lts/ | mealtime |
| 259 | `ˈu n z` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605706 conwoons /kʰənˈwunz/; 2608747 wounzink /ˈwun.zɪŋk/; 2609154 toonsing /ˈtʰunz.ɪŋ/ | pantaloons |
| 260 | `ˈæ k ˈeɪ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2611286 khakay /ˈkʰæˌkʰeɪ/; 2615771 draccate /ˈdræˌkʰeɪt/; 2617442 prackaded /ˈpʰræˌkʰeɪd.ɪd/ | backache |
| 261 | `ˈæ s ˈɛ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2608224 clased /ˈkʰlæˌsɛd/; 2609260 racesediz /ˌræˈsɛ.dɪz/; 2609310 rasseruit /ˌræˌsɛˈrut/ | asset |
| 262 | `ˈɛ n f` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604457 allenften /əˈlɛn.fən/; 2604521 enfique /ˈɛn.fəˌkʰeɪ/; 2605890 fenfecayed /ˈfɛn.fəˌkʰeɪd/ | tenfold |
| 263 | `r ˈi: l` | 79 (0.40%) | 11 (0.05%) | 7.2 | 2604006 laireeld /ˌlɛˈri:ld/; 2604718 perield /pʰɪˈri:ld/; 2605095 clarield /kʰlɛˈri:ld/ | creel; freelance; freeloader |
| 264 | `h ə` | 85 (0.42%) | 12 (0.06%) | 7.1 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604318 wannalyhic /ˈwɑ.nə.lɪ.hək/; 2604529 deverha /ˈdɛ.vɚ.hə/ | exhalation; habitual; hallucinate |
| 265 | `k ˈɑ s` | 30 (0.15%) | 4 (0.02%) | 7.1 | 2604057 syncosicker /sɪnˈkʰɑ.sə.kɚ/; 2604965 cosintacow /ˌkʰɑˈsɪnˌtʰɑˌkʰaʊ/; 2605338 cospered /ˈkʰɑ.spɚd/ | caustic; cosset; cost |
| 266 | `ʃ i: #` | 104 (0.52%) | 15 (0.07%) | 7.0 | 2604074 quashy /ˈkʰweɪ.ʃi:/; 2604484 trashy /ˈtʰreɪ.ʃi:/; 2604936 miscautacey /ˌmɪsˌkɔˈtʰeɪ.ʃi:/ | ashy; bushy; cushy |
| 267 | `i: t #` | 23 (0.12%) | 3 (0.01%) | 7.0 | 2604545 curasete /ˈkʰʊˌræ.zi:t/; 2605062 wacclete /ˈwɑ.kʰli:t/; 2605353 chuckets /ˈtʃʌ.kʰi:ts/ | aesthete; decathlete; gamete |
| 268 | `ɪ tʃ #` | 23 (0.12%) | 3 (0.01%) | 7.0 | 2604836 hostricher /ˈhɑ.strɪtʃ.ɚ/; 2605270 oricommicher /ˌɔ.ri:ˈkʰɑ.mɪtʃ.ɚ/; 2607902 ititches /ˈɪ.tɪtʃ.ɪz/ | eldritch; ostrich; sandwich |
| 269 | `# p ɪ` | 36 (0.18%) | 5 (0.02%) | 6.9 | 2604212 pepwayed /pʰəpˈweɪd/; 2604546 pilihin /pʰɪˈli:.hən/; 2604633 pititias /pʰəˈtʰɪ.ʃəz/ | peculiarity; penumbra; peyote |
| 270 | `m b ˈɔ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2604317 emboar /əmˈbɔr/; 2605132 drembold /ˈdrɛmˌbɔld/; 2605635 mamboring /məmˈbɔr.ɪŋ/ | discombobulate; emboss |
| 271 | `n t ˈəʊ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2604661 tranteauing /ˈtrænˌtʰəʊ.ɪŋ/; 2604981 sountoped /ˈsaʊnˌtʰəʊpt/; 2607905 dentone /ˈdɛnˌtʰəʊn/ | pinto; portmanteau |
| 272 | `ɚ θ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2608084 radorthity /ˌræˈdɚθ.ɪ.ti:/; 2608956 inadorsireth /ɪˈneɪ.dɚʒ.ɚθ/; 2610223 atherths /ˈæ.ðɚθs/ | afterthought; neanderthal |
| 273 | `ɛ r ˈi:` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605095 clarield /kʰlɛˈri:ld/; 2605396 aireteless /ɪˈri:t.ləs/; 2605547 aerizahs /ɛˈri:ʒˌɑz/ | library; margaritas |
| 274 | `ɚ s #` | 42 (0.21%) | 6 (0.03%) | 6.8 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604064 mutners /ˈmʌt.nɚs/; 2604728 rexcersed /ˈrɛk.sɚst/ | commerce; converse; gamekeepers |
| 275 | `ˈɛ r ˈi:` | 35 (0.17%) | 5 (0.02%) | 6.7 | 2604006 laireeld /ˌlɛˈri:ld/; 2604177 flairetes /ˈflɛˌri:ts/; 2604995 aerening /ˌɛˈri:n.ɪŋ/ | actuary; libertarian; librarian |
| 276 | `# ˈɛ t` | 22 (0.11%) | 3 (0.01%) | 6.7 | 2605645 etibe /ˈɛˌtʰaɪb/; 2606500 etroke /ˈɛˌtʰrəʊk/; 2607264 ettors /ˈɛ.tɚz/ | etiquette; etymological; etymology |
| 277 | `t ˈi: l` | 66 (0.33%) | 10 (0.05%) | 6.6 | 2604287 impateal /ˌɪmˈpʰæˌtʰi:l/; 2604563 inhornteel /ˌɪnˈhɔrnˌtʰi:l/; 2604651 teelchub /ˈtʰi:l.tʃəb/ | genteel; steal; steel |
| 278 | `ɪ t ˈi:` | 28 (0.14%) | 4 (0.02%) | 6.6 | 2605877 yttines /ɪˈtʰi:nz/; 2606381 ditiguing /dɪˈtʰi:g.ɪŋ/; 2608296 stitteem /stɪˈtʰi:m/ | comparability; identity; inferiority |
| 279 | `ɪ n d` | 53 (0.27%) | 8 (0.04%) | 6.6 | 2604344 bivindert /ˈbaɪ.vɪn.dɚt/; 2604824 dendound /dənˈdaʊnd/; 2605376 indueld /ɪnˈduld/ | appendectomy; endearment; endeavor |
| 280 | `# ˈɪ f` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604827 ephiking /ˈɪˌfaɪk.ɪŋ/; 2605255 iffine /ˈɪˌfaɪn/; 2606577 effeting /ˈɪˌfi:t.ɪŋ/ | if; iffy |
| 281 | `ˈæ p ʃ` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604034 saptiom /ˈsæp.ʃəm/; 2606689 thaption /ˈθæp.ʃən/; 2609219 lapshas /ˈlæp.ʃəz/ | contraption; snapshot |
| 282 | `k ə k` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2604729 cocripiqular /kʰəˈkʰrɪ.pi:.kʰlɚ/; 2605525 cocatercon /kʰə.kəˈtʰɚ.kən/; 2607880 kaxpoo /kʰəkˈspu/ | cacao; cocoon; hierarchical |
| 283 | `l b ə` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2605017 ankrulbans /ˈæŋ.kʰrəl.bənz/; 2606973 albalind /ˈæl.bəˌlaɪnd/; 2607082 rollbumism /ˈrəʊl.bəm.əz.əm/ | albacore; albatross; album |
| 284 | `l d s` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2605600 nildsic /ˈnaɪldˌsɪk/; 2606151 eldsted /ˈɛld.stəd/; 2607644 poldsist /ˈpəʊld.sɪst/ | feldspar; goldsmith; oldster |
| 285 | `r ˈi: p` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2604326 reeps /ri:ps/; 2604760 repshaying /ˈri:pˌʃeɪ.ɪŋ/; 2606521 tereprexics /ˌtʰɛˈri:.prəg.zaɪks/ | creep; creepy; reap |
| 286 | `# ˈɪ ʃ` | 33 (0.17%) | 5 (0.02%) | 6.3 | 2604978 issage /ˈɪ.ʃədʒ/; 2605205 issonment /ˈɪ.ʃən.mənt/; 2605503 issy /ˈɪ.ʃi:/ | issuance; issue; issued |
| 287 | `d ˈɪ ŋ` | 39 (0.20%) | 6 (0.03%) | 6.3 | 2605069 dingon /ˈdɪŋ.gən/; 2605491 dingicking /ˈdɪŋ.gɪk.ɪŋ/; 2605504 dinconres /ˌdɪŋ.kənˈreɪz/ | ding; dinghy; dingle |
| 288 | `ˈɚ ʒ` | 75 (0.38%) | 12 (0.06%) | 6.3 | 2604124 awrgy /ˈɚʒ.i:/; 2604183 tursima /ˈtʰɚʒ.mə/; 2604225 wursima /ˈwɚʒˌmɑ/ | aspersion; aversion; conversion |
| 289 | `b ə #` | 44 (0.22%) | 7 (0.03%) | 6.2 | 2604148 keymba /ˈkʰi:m.bə/; 2604211 lurturpambas /lɚˈtʃu.pʰæm.bəz/; 2604285 contimuba /kənˈtʰɪ.mə.bə/ | amoeba; jojoba; mamba |
| 290 | `ˈeɪ h` | 20 (0.10%) | 3 (0.01%) | 6.1 | 2607117 rechahate /ˌrɪˈtʃeɪ.hət/; 2607145 jayhegs /ˈdʒeɪˌhɛgz/; 2607472 bronmayhi /brənˈmeɪ.hi:/ | greyhound; mayhem; playhouse |
| 291 | `d ˈaʊ #` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2604275 stidowing /staɪˈdaʊ.ɪŋ/; 2606281 attrilledows /əˈtʰrɪ.lɛˌdaʊz/; 2606568 oedows /ˈɛˌdaʊz/ | endow; landau |
| 292 | `g r ɪ` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2608370 sangrip /ˈsæn.grɪp/; 2612293 prengriged /ˈpʰrɪn.grɪgd/; 2613470 grization /grɪˈzeɪ.ʃən/ | agriculture; ambergris |
| 293 | `d ˈi: t` | 25 (0.13%) | 4 (0.02%) | 5.9 | 2604259 edietas /ˌɪˈdi:.tʰəs/; 2604557 redetize /ˌrɪˌdi:ˈtʰaɪz/; 2606540 renditing /rənˈdi:t.ɪŋ/ | detainee; detoured; detox |
| 294 | `d ˈi: s` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2604062 adesturmeti /ˌæˌdi:s.tʃɚˈmɛ.ti:/; 2606766 rendease /rənˈdi:s/; 2607704 endeasting /ɛnˈdi:st.ɪŋ/ | decency; decent; diesel |
| 295 | `n ˈi: l` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2609054 anneal /ˈæˌni:l/; 2609446 suneltz /ˌsʌˈni:lts/; 2609672 diftonield /ˈdaɪf.tʰɑˌni:ld/ | anneal; corneal; kneel |
| 296 | `t ɚ dʒ` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2604166 macturgip /ˈmæk.tʰɚ.dʒɪp/; 2604767 atergem /ˈæ.tʰɚˌdʒɛm/; 2605639 patordged /ˈpʰeɪ.tʰɚdʒd/ | interject; interjection; liturgy |
| 297 | `ɚ b #` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2604435 priftwurb /ˈpʰraɪf.tʰwɚb/; 2605956 barewerb /ˈbɑr.wɚb/; 2608233 benterb /ˈbɛn.tɚb/ | adverb; proverb; suburb |
| 298 | `ɚ t #` | 79 (0.40%) | 14 (0.07%) | 5.7 | 2604032 garbert /ˈgɑr.bɚt/; 2604067 bedumperts /ˌbɪˈdʌm.pʰɚts/; 2604188 deptalert /ˈdɛp.tə.lɚt/ | advert; comfort; concert |
| 299 | `ˈɚ s t` | 68 (0.34%) | 12 (0.06%) | 5.7 | 2604630 accursed /əˈkɚst/; 2604670 merstsmacs /ˈmɚst.sməks/; 2604906 tursts /tʰɚsts/ | accursed; bloodthirsty; burst |
| 300 | `r ˈɑ #` | 24 (0.12%) | 4 (0.02%) | 5.7 | 2605568 crah /kʰrɑ/; 2606460 drahs /drɑz/; 2606676 praw /pʰrɑ/ | bra; hurrah; rah |
| 301 | `# ˈɑ t` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605139 autictly /ˈɑˌtʰɪkt.li:/; 2605292 autanogic /ˌɑˈtʰeɪ.nə.dʒɪk/; 2606830 ottavoy /ˈɑ.təˌvɔɪ/ | otter; ottoman |
| 302 | `d ˈaɪ #` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604038 undies /ənˈdaɪz/; 2604699 pardie /ˈpʰɚˌdaɪ/; 2604738 streadieing /ˈstrɛˌdaɪ.ɪŋ/ | die; dye |
| 303 | `g ˈeɪ #` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605443 zirgays /ˈzɚˌgeɪz/; 2605640 scraggaed /ˈskræˌgeɪd/; 2608170 illicogay /ˈɪ.lə.kəˌgeɪ/ | gay; reggae |
| 304 | `t ɪ p` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604886 slovetip /ˈslʌ.və.tɪp/; 2607451 coftips /ˈkʰɔf.tɪps/; 2610678 typenaisserning /tʰəˈpʰɛ.nə.sɚn.ɪŋ/ | antipodes; centipede |
| 305 | `t ˈu s` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604645 itwosted /ɪˈtʰust.ɪd/; 2607804 twosai /ˈtʰuˌsaɪ/; 2608080 attuse /ˈæˌtʰus/ | obtuse; twosome |
| 306 | `t ˈəʊ k` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2606165 latatoke /ˈlæ.tʰəˌtʰəʊk/; 2606596 cotokays /kʰəˈtʰəʊ.keɪz/; 2610144 antokfaphers /ənˈtʰəʊk.fə.fəz/ | stoke; token |
| 307 | `t ˈɪ v` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605153 tives /tʰɪvz/; 2605807 remitiver /ˌrɪ.məˈtʰɪ.vɚ/; 2607570 rinstives /rənˈstɪvz/ | associative; insectivorous |
| 308 | `ə k ˈɚ` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604258 occur /əˈkʰɚ/; 2604630 accursed /əˈkɚst/; 2606033 securn /səˈkʰɚn/ | occur; occurrence |
| 309 | `ɪ g #` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604644 jabrig /ˈdʒæ.brɪg/; 2605526 laurig /ˈlɔ.rɪg/; 2609096 fendigment /ˈfɛn.dɪg.mənt/ | pfennig; shindig |
| 310 | `k ˈæ k` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2604417 scacles /ˈskæ.kəlz/; 2604687 renocacal /ˌri:.nəʊˈkʰæ.kəl/; 2605485 cacton /ˈkʰæk.tən/ | cackle; cactus; khakis |
| 311 | `ˈʌ ʃ ə` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2605848 bushaing /ˈbʌ.ʃə.ɪŋ/; 2606665 scussiols /ˈskʌ.ʃəlz/; 2607747 butial /ˈbʌ.ʃəl/ | concussion; discussion; percussion |
| 312 | `p ə #` | 23 (0.12%) | 4 (0.02%) | 5.4 | 2606335 puppas /ˈpʌ.pəz/; 2606439 wralpa /ˈræl.pə/; 2607672 poppa /ˈpʰɑ.pə/ | dopa; kappa; poppa |
| 313 | `ˈeɪ ʃ i:` | 32 (0.16%) | 6 (0.03%) | 5.2 | 2604074 quashy /ˈkʰweɪ.ʃi:/; 2604484 trashy /ˈtʰreɪ.ʃi:/; 2604758 pestodaciesive /ˌpʰɛ.stəˈdeɪ.ʃi:.sɪv/ | emaciate; fellatio; glaciate |
| 314 | `t ɪ ʃ` | 27 (0.14%) | 5 (0.02%) | 5.2 | 2604513 fettish /ˈfɛ.tʰɪʃ/; 2604825 unsittish /ənˈsɪ.tʰɪʃ/; 2606782 scartitious /ˈskɑr.tɪ.ʃəs/ | brutish; fetish; flattish |
| 315 | `t ˈəʊ l` | 27 (0.14%) | 5 (0.02%) | 5.2 | 2605151 tollsinding /ˈtʰəʊlˌsaɪnd.ɪŋ/; 2605273 extoling /ˈɛkˌstəʊl.ɪŋ/; 2605560 aftoles /ˈæfˌtʰəʊlz/ | ayatollah; extol; tole |
| 316 | `t ˈaɪ #` | 22 (0.11%) | 4 (0.02%) | 5.2 | 2604108 naughtily /ˈnɔˌtʰaɪ.li:/; 2605099 hogranties /ˌhɑ.grənˈtʰaɪz/; 2605883 persty /ˈpʰɚˌstaɪ/ | necktie; pigsty; sty |
| 317 | `b ˈʊ r` | 17 (0.09%) | 3 (0.01%) | 5.2 | 2604164 burompy /ˈbʊ.rəm.pi:/; 2605157 buresenersy /ˌbʊ.rəˈzɛ.nɚ.si:/; 2606587 bureld /ˈbʊˌri:ld/ | boor; boorish; bourgeoisie |
| 318 | `k ˈu s` | 17 (0.09%) | 3 (0.01%) | 5.2 | 2604588 undelcoosed /ənˈdɛlˌkʰust/; 2604820 outcoosting /ˈaʊtˌkʰust.ɪŋ/; 2607401 coos /kʰus/ | acoustic; acoustically; coos |
| 319 | `tʃ ə #` | 17 (0.09%) | 3 (0.01%) | 5.2 | 2604606 smatcha /ˈsmæ.tʃə/; 2608189 catchaing /ˈkʰæ.tʃə.ɪŋ/; 2610412 setcha /ˈsɛ.tʃə/ | betcha; dacha; gotcha |
| 320 | `l ɪ p` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2605047 lyptords /lɪpˈtʰɚdz/; 2605227 ovenantiplypt /ˌʌ.və.nənˈtʰɪ.plɪpt/; 2605900 sallipist /ˈsæ.lɪ.pəst/ | cowslip; polyp |
| 321 | `n ˈaɪ l` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2605309 coniles /ˈkʰɑˌnaɪlz/; 2605600 nildsic /ˈnaɪldˌsɪk/; 2606682 nylind /ˈnaɪˌlɪnd/ | nylon; senile |
| 322 | `n ˈi: s` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2607136 ibenisochy /ˌaɪ.bəˈni:.sə.ki:/; 2611352 neschinegoke /ˈni:s.tʃɪ.nɪˌgəʊk/; 2613616 niecely /ˈni:s.li:/ | niece; psychokinesis |
| 323 | `ɪ m #` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604069 bastrym /ˈbɑ.strəm/; 2604551 drenym /ˈdrɛ.nɪm/; 2606895 amagnymize /ˈæˌmæg.nɪm.aɪz/ | acronym; homonym |
| 324 | `ˈæ n f` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604596 ranfringer /ˈrænˌfrɪŋ.ɚ/; 2605326 lanforded /ˈlæn.fɚd.ɪd/; 2605715 glanfin /ˈglæn.fən/ | fanfare; manfully |
| 325 | `ˈeɪ n dʒ` | 110 (0.55%) | 22 (0.11%) | 5.1 | 2604214 entranges /ˈɑnˌtʰreɪndʒ.ɪz/; 2604872 unanged /əˈneɪndʒd/; 2604896 vageahange /ˈvæ.dʒəˌheɪndʒ/ | angel; angelfish; archangel |
| 326 | `ˈɪ k l` | 21 (0.10%) | 4 (0.02%) | 5.0 | 2607851 dicklal /ˈdɪ.kləl/; 2608386 vickla /ˈvɪ.klə/; 2608597 declide /ˈdɪˌkʰlaɪd/ | acyclovir; bicyclist; bricklayer |
| 327 | `ˈaɪ n d` | 137 (0.69%) | 29 (0.14%) | 4.9 | 2604008 casind /ˈkʰæˌsaɪnd/; 2604173 undinded /ˌʌnˈdaɪnd.ɪd/; 2604193 infirind /ˌɪnˈfaɪˌraɪnd/ | behind; bind; blind |
| 328 | `ɪ tʃ` | 39 (0.20%) | 8 (0.04%) | 4.8 | 2604836 hostricher /ˈhɑ.strɪtʃ.ɚ/; 2605270 oricommicher /ˌɔ.ri:ˈkʰɑ.mɪtʃ.ɚ/; 2605769 itcheelist /ɪˈtʃi:l.əst/ | divestiture; eldritch; furniture |
| 329 | `d ˈi: n` | 34 (0.17%) | 7 (0.03%) | 4.8 | 2604051 roldines /ˌrəʊlˈdi:nz/; 2604122 dean /di:n/; 2604235 codentral /kʰəʊˈdi:n.tʰrəl/ | clonidine; dean; denationalization |
| 330 | `# k ɪ` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2604960 kissembic /kʰɪˈsɛm.bɪk/; 2607525 kintreeds /kʰɪnˈtʰri:dz/; 2608212 quexethern /kʰɪgˈzɛ.ðɚn/ | chimerical; kibbutz |
| 331 | `k ə z` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2605055 sadusuitikas /ˌsæˈdʒuʒ.wi:.tɪ.kʰəz/; 2605920 straperkas /ˈstræ.pʰɚ.kəz/; 2606314 skazinic /skəˈzɪ.nɪk/ | kazoo; mazurkas |
| 332 | `p ˈɚ ʒ` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2610253 persiwooed /ˈpʰɚʒˌwud/; 2610645 persiol /ˈpʰɚʒ.əl/; 2611261 persia /ˈpʰɚʒ.ə/ | aspersion; dispersion |
| 333 | `r d s` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2609069 ardscode /ˈɑrdˌskəʊd/; 2609283 gardsander /ˈgɑrd.sənd.ɚ/; 2611827 stordslagits /ˌstɔrdˈslæ.gi:ts/ | hardscrabble; yardstick |
| 334 | `t ˈæ d` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2605626 intadoscalitan /ənˌtʰæ.də.skəˈli:.tʰən/; 2610664 tadatches /ˈtʰæˌdætʃ.ɪz/; 2611123 tentad /tʰɪnˈtʰæd/ | tad; tadpole |
| 335 | `v ə m` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2604384 overdevimencing /ˈəʊ.vɚˌdi:.və.məns.ɪŋ/; 2605851 binvamed /ˈbaɪn.vəmd/; 2607509 eserievamic /ˌɪˈsɛ.ri:.və.mɪk/ | gravimeter; ovum |
| 336 | `ɪ n ˈi:` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2606272 theneaker /θɪˈni:.kɚ/; 2608330 rinee /rɪˈni:/; 2611309 scineats /səˈni:ts/ | beneath; heterogeneity |
| 337 | `ˈɔ r əʊ` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2608421 orominas /ˈɔ.rəʊˌmɪ.nəz/; 2608811 saureauing /ˈsɔ.rəʊ.ɪŋ/; 2613734 coreojo /ˌkʰɔ.rəʊˈdʒəʊ/ | chlorofluorocarbon; saguaro |
| 338 | `k ˈeɪ #` | 43 (0.21%) | 9 (0.04%) | 4.8 | 2604521 enfique /ˈɛn.fəˌkʰeɪ/; 2605890 fenfecayed /ˈfɛn.fəˌkʰeɪd/; 2606189 afecay /ˈæ.fɪˌkʰeɪ/ | bouquet; cay; communique |
| 339 | `ˈi: ʒ` | 38 (0.19%) | 8 (0.04%) | 4.7 | 2604018 kizoon /ˈkʰi:ʒˌun/; 2604369 desierer /ˈdi:ʒˌeɪ.ɚ/; 2605479 seizeling /ˈsi:ʒ.əl.ɪŋ/ | adhesion; amnesia; anesthesia |
| 340 | `ˈeɪ n d` | 24 (0.12%) | 5 (0.02%) | 4.6 | 2604086 veinda /ˈveɪn.də/; 2604265 slandates /ˈsleɪnˌdeɪts/; 2605558 raindily /ˈreɪn.də.li:/ | attainder; harebrained; raindrop |
| 341 | `b ˈi: n` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2605325 ebean /ɪˈbi:n/; 2607126 goceibines /ˈgəʊ.ʃi:ˌbi:nz/; 2608445 bendart /ˈbi:nˌdɑrt/ | bean; soybean; verbena |
| 342 | `k ə g` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2604276 cogeen /kʰəˈgi:n/; 2604703 acogursa /ˈeɪ.kə.gɚ.sə/; 2605812 schagons /skəˈgɑnz/ | recognition; recognizably; recognize |
| 343 | `k ˈi: l` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2605633 kielding /ˈkʰi:ld.ɪŋ/; 2606476 brikildful /brɪˈkʰi:ld.fəl/; 2608420 kields /kʰi:ldz/ | keel; kilos; tequila |
| 344 | `n ˈi: t` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2606653 kineted /kʰəˈni:t.ɪd/; 2607463 neats /ni:ts/; 2607716 hanetement /ˈhɑˌni:t.mənt/ | bonito; incognito; neat |
| 345 | `p ˈɚ b` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2607676 perbas /ˈpʰɚ.bəz/; 2608531 perba /ˈpʰɚ.bə/; 2608688 perble /ˈpʰɚ.bəl/ | hyperbola; hyperbole; superb |
| 346 | `ə f ˈɚ` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2607702 lephork /ləˈfɚk/; 2609654 incuffeured /ˌɪn.kəˈfɚd/; 2610696 referrable /rəˈfɚ.ə.bəl/ | affirm; affirmative; prefer |
| 347 | `ə k ˈi:` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2608020 achenes /əˈkʰi:nz/; 2608048 psychesuls /səˈkʰi:.səlz/; 2609336 disimikeeba /ˌdɪsˌɪ.məˈkʰi:.bə/ | achene; parakeet; tequila |
| 348 | `ɪ f t` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2605543 molsift /ˈməʊl.sɪft/; 2606662 danift /ˈdæ.nəft/; 2609041 echnifting /ˈɪk.nɪft.ɪŋ/ | fifteen; fifteenth; uplift |
| 349 | `ɪ ŋ k` | 28 (0.14%) | 6 (0.03%) | 4.6 | 2604505 mainuflink /ˈmeɪn.jə.flɪŋk/; 2604517 elemmincation /ɪˌlɛ.mɪŋˈkʰeɪ.ʃən/; 2605285 orinking /ˈɔ.rɪŋk.ɪŋ/ | hyperlink; instinct; larynx |
| 350 | `d ˈəʊ l` | 19 (0.10%) | 4 (0.02%) | 4.5 | 2606798 idolling /ɪˈdəʊl.ɪŋ/; 2607898 dolts /dəʊlts/; 2608254 chidole /ˈtʃɪˌdəʊl/ | condolence; doldrums; dole |
| 351 | `l d #` | 358 (1.79%) | 83 (0.40%) | 4.5 | 2604006 laireeld /ˌlɛˈri:ld/; 2604027 hadield /ˈhæˌdi:ld/; 2604042 outhelded /ˈaʊtˌhi:ld.əd/ | afield; airfield; backfield |
| 352 | `# w ɪ` | 31 (0.15%) | 7 (0.03%) | 4.4 | 2604306 rewittorded /ˌrɪ.wɪˈtʰɚd.ɪd/; 2605915 wickunguns /wəˈkʰʌŋ.ənz/; 2606966 wittent /wɪˈtʰɛnt/ | whichever; withdraw; withdrawing |
| 353 | `b ɚ b` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2608111 bourbaster /bɚˈbæ.stɚ/; 2608913 disbareburble /ˌdɪsˈbɛr.bɚ.bəl/; 2609896 inuburb /ˈɪ.nə.bɚb/ | fiberboard; suburb |
| 354 | `l ɚ t` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604188 deptalert /ˈdɛp.tə.lɚt/; 2607197 lamplurt /ˈlæm.plɚt/; 2607554 besclerting /ˈbɛs.klɚt.ɪŋ/ | flirtation; flirtatious |
| 355 | `l ˈɛ l` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604260 glelakes /ˈglɛˌleɪks/; 2605016 chilellied /kʰaɪˈlɛ.li:d/; 2607171 lealoo /ˈlɛ.lu/ | allele; parallel |
| 356 | `m ˈɚ #` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604793 comyrrhed /kʰəˈmɚd/; 2608276 myrrhly /ˈmɚ.li:/; 2608617 ermyrrh /ɚˈmɚ/ | demur; myrrh |
| 357 | `p ˈɪ m` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604175 repimal /rəˈpʰɪ.məl/; 2604371 pimpseat /ˈpʰɪmpˌsi:t/; 2607994 pymber /ˈpʰɪm.bɚ/ | pimp; pimple |
| 358 | `r ɛ n` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604424 escrendately /ˈɪ.skrɪnˌdeɪt.li:/; 2610617 renseers /rɪnˈsi:rz/; 2611131 renwist /rɪnˈwɪst/ | adrenergic; rendition |
| 359 | `w ˈaɪ #` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604339 pasewhy /ˈpʰæˌswaɪ/; 2605125 denwhying /ˈdɪnˌwaɪ.ɪŋ/; 2608940 sewhier /ˈswaɪ.ɚ/ | why; y |
| 360 | `ɪ z ˈi:` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604234 eperisine /ˌɛˈpʰɛ.rɪˌzi:n/; 2605212 nolysip /ˈnɑ.lɪˌzi:p/; 2608839 wiseanses /wɪˈzi:nz.əz/ | cuisine; disease |
| 361 | `ʃ ˈɑ #` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604421 pashahs /ˈpʰeɪˌʃɑz/; 2609908 prishah /pʰrəˈʃɑ/; 2612829 shahing /ˈʃɑ.ɪŋ/ | pasha; shah |
| 362 | `ˈaɪ n s` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2607611 finsuff /ˈfaɪn.səf/; 2608895 dynsty /ˈdaɪn.sti:/; 2610148 dynsels /ˈdaɪn.səlz/ | minesweeper; rhinestone |
| 363 | `ˈɚ d ɚ` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2605433 paramarderlash /ˌpʰɛ.rəˈmɚ.dɚˌlæʃ/; 2610518 turders /ˈtʰɚ.dɚz/; 2614256 pardering /ˈpʰɚ.dɚ.ɪŋ/ | herders; murder |
| 364 | `ˈʌ l j` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604613 bulliosser /ˈbʌlˌjɑs.ɚ/; 2604616 hullupses /ˈhʌlˌjups.əz/; 2605434 bullion /ˈbʌl.jən/ | ebullient; scullion |
| 365 | `ˈi: n θ` | 35 (0.17%) | 8 (0.04%) | 4.4 | 2604224 aleenthed /əˈli:nθt/; 2605761 peenthed /pʰi:nθt/; 2606654 mandithenth /ˌmæn.dəˈθi:nθ/ | eighteenth; fifteenth; fourteenth |
| 366 | `p r ˈæ` | 68 (0.34%) | 16 (0.08%) | 4.3 | 2604474 pradents /ˈpʰræ.dənts/; 2604685 pralvard /ˈpʰræl.vɚd/; 2604868 prantindug /ˈpʰræn.tənˌdʌg/ | chiropractic; chiropractor; depravity |
| 367 | `# ˈɛ ʃ` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2604281 essions /ˈɛ.ʃənz/; 2604527 ession /ˈɛ.ʃən/; 2604951 heishas /ˈɛ.ʃəz/ | echelon; eschewed; eschewing |
| 368 | `n ˈaɪ #` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2605177 banai /ˈbæˌnaɪ/; 2605471 signai /ˈsaɪˌnaɪ/; 2606912 bornigh /ˈbɔrˌnaɪ/ | deny; lanai; nigh |
| 369 | `p ˈɚ l` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2606705 peperlcral /pʰɛˈpʰɚl.kʰrəl/; 2608013 perlepothawory /pʰɚ.lə.pʰɔˈtʰɔ.ɔr.i:/; 2608857 vasupperlueding /ˌveɪ.səˈpʰɚl.jud.ɪŋ/ | pearl; pearly; superlative |
| 370 | `ə ŋ k` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2604747 rebunkspind /ˌrɪ.bəŋkˈspaɪnd/; 2606518 brinsunkstited /ˈbrɪn.səŋk.stət.əd/; 2607501 jigzuncts /ˈdʒɪg.zəŋkts/ | chipmunk; conjunctiva; punctilious |
| 371 | `ʃ ˈi: #` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2605801 ansheeing /ənˈʃi:.ɪŋ/; 2606651 prisheal /ˌpʰrɪˈʃi:.əl/; 2609005 unshees /ənˈʃi:z/ | banshee; she; xi |
| 372 | `h ˈæ k` | 18 (0.09%) | 4 (0.02%) | 4.3 | 2604741 hacker /ˈhæk.ɚ/; 2605906 hacking /ˈhæk.ɪŋ/; 2607094 hacking /ˈhæk.ɪŋ/ | hack; hackle; hackney |
| 373 | `l ˈi: m` | 18 (0.09%) | 4 (0.02%) | 4.3 | 2609066 cleam /kʰli:m/; 2609817 kableam /kʰəˈbli:m/; 2612466 dempleamed /ˈdɪmˌpʰli:md/ | agleam; gleam; lemur |
| 374 | `ə ŋ` | 18 (0.09%) | 4 (0.02%) | 4.3 | 2604747 rebunkspind /ˌrɪ.bəŋkˈspaɪnd/; 2606518 brinsunkstited /ˈbrɪn.səŋk.stət.əd/; 2607501 jigzuncts /ˈdʒɪg.zəŋkts/ | aqualung; chipmunk; conjunctiva |
| 375 | `i: d #` | 22 (0.11%) | 5 (0.02%) | 4.3 | 2605184 ranseeded /ˈræn.si:d.ɪd/; 2606235 reteed /ˈrɪ.ti:d/; 2608152 fuhrieded /ˈfʊ.ri:d.əd/ | birdied; breastfeed; godspeed |
| 376 | `t ˈi: d` | 22 (0.11%) | 5 (0.02%) | 4.3 | 2604544 rounteed /raʊnˈti:d/; 2607504 perteed /pʰɚˈtʰi:d/; 2607601 boisteeds /ˈbɔɪˌsti:dz/ | guaranteed; steed; tedious |
| 377 | `t ɪ l` | 26 (0.13%) | 6 (0.03%) | 4.2 | 2604303 feeptilible /ˈfi:p.tɪ.lə.bəl/; 2604632 mangitilable /ˈmɑn.dʒə.təl.ə.bəl/; 2605100 dirtiled /ˈdaɪr.tʰɪld/ | dactyl; infantile; multilateral |
| 378 | `ˈeɪ n t` | 91 (0.46%) | 22 (0.11%) | 4.2 | 2604355 avaint /əˈveɪnt/; 2605780 faintive /ˈfeɪnt.ɪv/; 2605924 overstaintness /ˈəʊ.vɚˌsteɪnt.nəs/ | acquaint; acquaintance; acquaintanceship |
| 379 | `# ˈɪ t` | 30 (0.15%) | 7 (0.03%) | 4.2 | 2604221 etound /ˈɪˌtʰaʊnd/; 2606221 itist /ˈɪ.tɪst/; 2606739 inadorm /ˈɪ.tʰə.dɚm/ | interpolate; interpolation; it |
| 380 | `s ˈi: t` | 30 (0.15%) | 7 (0.03%) | 4.2 | 2604371 pimpseat /ˈpʰɪmpˌsi:t/; 2604931 seated /ˈsi:t.ɪd/; 2605391 seated /ˈsi:t.ɪd/ | acetaminophen; backseat; conceit |
| 381 | `ɛ l` | 30 (0.15%) | 7 (0.03%) | 4.2 | 2604153 lollelidifens /ˌlɑ.lɪˈlɪ.də.fənz/; 2604552 cellacella /ˌsɛˈleɪ.sɪ.lə/; 2605012 crelateaw /kʰrɪˈleɪˌtʰɔ/ | alleluia; marveled; prequel |
| 382 | `n s ˈi:` | 46 (0.23%) | 11 (0.05%) | 4.2 | 2604210 ancine /ənˈsi:n/; 2604526 hostences /ˈhɑ.stənˌsi:z/; 2605424 incese /ɪnˈsi:z/ | conceal; concede; conceit |
| 383 | `ˈi: tʃ #` | 66 (0.33%) | 16 (0.08%) | 4.2 | 2604092 hoteseech /ˈhɑ.tʰi:ˌsi:tʃ/; 2604401 treaches /ˈtri:tʃ.əz/; 2604413 keech /kʰi:tʃ/ | beach; beech; beseech |
| 384 | `ɚ s t` | 77 (0.39%) | 19 (0.09%) | 4.1 | 2604142 cojoursts /ˈkʰəʊ.dʒɚsts/; 2604172 antaperst /ˌæˈtʰeɪ.pɚst/; 2604192 honderst /ˈhʌn.dɚst/ | bratwurst; cornerstone; firsthand |
| 385 | `p r ˈeɪ` | 49 (0.24%) | 12 (0.06%) | 4.1 | 2604574 mesprayly /ˈmɛˌspreɪ.li:/; 2604740 praking /ˈpʰreɪk.ɪŋ/; 2605141 unprate /ˌʌnˈpʰreɪt/ | appraise; deprave; hairspray |
| 386 | `ˈu ʒ` | 88 (0.44%) | 22 (0.11%) | 4.1 | 2604154 nusobed /ˈnuʒˌəʊbd/; 2604328 cousuan /ˈkʰuʒ.wən/; 2604411 trousuy /ˈtʰruʒˌwi:/ | allusion; collusion; conclusion |
| 387 | `n t s` | 21 (0.10%) | 5 (0.02%) | 4.1 | 2604994 centsmink /səntˈsmɪŋk/; 2608297 sentsmeek /səntˈsmi:k/; 2611445 contsmear /kʰəntˈsmɪr/ | antsy; chintzy; huntsman |
| 388 | `p ˈi: n` | 21 (0.10%) | 5 (0.02%) | 4.1 | 2605199 gypenes /ˌgaɪˈpʰi:nz/; 2605761 peenthed /pʰi:nθt/; 2606066 pimpine /pəmˈpʰi:n/ | peanut; penalizing; penile |
| 389 | `i: d` | 60 (0.30%) | 15 (0.07%) | 4.1 | 2604587 anedicate /ˈæ.ni:.di:ˌʃeɪt/; 2605184 ranseeded /ˈræn.si:d.ɪd/; 2605313 pladidemied /ˈpʰlæ.di:.də.mi:d/ | antidepressant; bandleader; birdied |
| 390 | `ə m b` | 52 (0.26%) | 13 (0.06%) | 4.1 | 2604055 jumamberldism /ˈdʒʌ.məm.bɚld.əz.əm/; 2605152 jaromble /ˈdʒæ.rəm.bəl/; 2605260 cemberim /səmˈbɛ.rəm/ | columbine; combatant; combating |
| 391 | `n d ˈəʊ` | 17 (0.09%) | 4 (0.02%) | 4.1 | 2605007 smandoed /smənˈdəʊd/; 2605843 indoke /ɪnˈdəʊk/; 2609043 dindole /dɪnˈdəʊl/ | commando; condolence; condone |
| 392 | `b ɛ` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2604203 untirambates /ənˈtʰaɪˌræm.bɛts/; 2605587 bearimble /bɪˈrɪm.bəl/; 2606218 besksizing /bɪskˈsaɪz.ɪŋ/ | benzene; ibex; quantifiable |
| 393 | `f ɛ` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2604721 pheady /fɪˈdi:/; 2606282 femphell /fɪmˈfɛl/; 2606392 grurefemasis /ˈgrʊ.rə.fɛˌmæ.zəs/ | affectation; defect; manifestation |
| 394 | `v ˈeɪ n` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2604086 veinda /ˈveɪn.də/; 2604355 avaint /əˈveɪnt/; 2607767 evainvards /əˈveɪn.vɚdz/ | vain; vane; vein |
| 395 | `ɪ d ˈi:` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2604560 insideal /ˈɪn.sɪˌdi:l/; 2606771 hideftains /hɪˈdi:f.tənz/; 2608615 stideldness /stɪˈdi:ld.nəs/ | clonidine; edema; medieval |
| 396 | `# ɪ s` | 36 (0.18%) | 9 (0.04%) | 4.0 | 2604801 esilodorses /ə.səˈlɑˌdɔrs.ɪz/; 2604805 esticircays /əˈstɪ.sɚˌkʰi:z/; 2605054 esohazophelenth /ɪ.səˌheɪ.zəˈfɛ.li:nθ/ | escape; escapee; escapism |
| 397 | `r ˈɛ r` | 36 (0.18%) | 9 (0.04%) | 4.0 | 2604151 creric /ˈkʰrɛ.rɪk/; 2604892 rerubes /ˈrɛˌrubz/; 2605562 trerocees /ˈtʰrɛ.rəʊˌsi:z/ | agrarian; arbitrary; contrarian |
| 398 | `d r ˈi:` | 32 (0.16%) | 8 (0.04%) | 4.0 | 2604408 redreams /ˌrɛˈdri:mz/; 2604444 dries /dri:z/; 2604603 dreer /ˈdri:.ɚ/ | adrenal; daydream; dream |
| 399 | `ˈɪ dʒ #` | 24 (0.12%) | 6 (0.03%) | 3.9 | 2605202 refidged /ˌrɪˈfɪdʒd/; 2605654 dantidge /ˈdænˌtʰɪdʒ/; 2606112 sublidging /səˈblɪdʒ.ɪŋ/ | abridge; bridge; drawbridge |
| 400 | `r ˈaɪ z` | 38 (0.19%) | 10 (0.05%) | 3.8 | 2605197 brised /braɪzd/; 2606027 conchrise /ˈkʰɑŋˌkraɪz/; 2606523 crises /ˈkʰraɪz.ɪz/ | apprise; comprise; enterprise |
