# Sound sequence report

- **Generator.** `generateWord({ seed })` at revision `75bdfcd133a06b417177fa62aaef2735247ebb62`, English's default config.
- **Sample.** The lexical roots of 20000 words, seeds 2604000 to 2623999.
- **Dictionary.** The 20848 roots of the aligned corpus, SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090`, one vote each. The fitted writer tables were fitted from the same corpus.
- **Syllables.** Both sides are split again by one parser: a consonant run between two vowels gives the next syllable its longest tail that starts at least 3 dictionary roots. It keeps the corpus's split in 20848 of 20848 dictionary roots and the generator's in 20000 of 20000 sample roots.
- **Sequences.** Two or three symbols in a row, a symbol being a phoneme id or the root's edge `#`. Only sequences that touch the edge or cross a syllable or slot boundary count. `ˈ` marks a vowel with primary or secondary stress; a vowel without it is unstressed. Each side counts the roots that hold a sequence, once per root.
- **Ranking.** Sequences in at least 10 sample roots, by ratio: the sample's share of roots over the dictionary's, each count plus 0.5, so a sequence the dictionary lacks ranks by its own count. Ties go to the larger count, then the sequence.
- **Vowels the dictionary lacks.** `ʌ` (256 sample roots), `ˈɜ` (54 sample roots), `ɜ` (7 sample roots). No dictionary root has these, so a sequence with one ranks on that alone; the table marks it °. Check whether the two sides write one sound two ways before reading those rows.
- **Use.** A guide for review packets, not a gate.

## Top 400 of 3537 sequences

| Rank | Sequence | Generated roots | Dictionary roots | Ratio | Generated examples | Dictionary examples |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | `# ˈɪ k` | 63 (0.32%) | 0 (0.00%) | 132.4 | 2604056 ectaics /ˈɪk.tʰeɪks/; 2604104 overecode /ˈəʊ.vɚˌɪˌkʰəʊd/; 2604392 excerging /ˈɪk.sɚdʒ.ɪŋ/ |  |
| 2 | `eɪ ʃ` | 57 (0.28%) | 0 (0.00%) | 119.9 | 2604074 quasha /kʰweɪˈʃɑ/; 2604341 acacials /ˈeɪ.keɪ.ʃəlz/; 2604517 elemmincation /ɪ.lɛˈmɪŋ.kʰeɪ.ʃən/ |  |
| 3 | `ɔ #` | 51 (0.26%) | 0 (0.00%) | 107.4 | 2605409 whinomebawing /wɪ.nəˈmɛ.bɔ.ɪŋ/; 2605648 alliluffawing /ˈæ.lə.lə.fɔ.ɪŋ/; 2605747 leathebraws /ˈlɛ.ðə.brəz/ |  |
| 4 | `i: l d` | 46 (0.23%) | 0 (0.00%) | 96.9 | 2605419 lamissaralded /læ.məˈsɛ.ri:ld.ɪd/; 2605781 edealds /ˈɛ.di:ldz/; 2606119 prepealdly /ˈpʰrɛ.pi:ld.li:/ |  |
| 5 | `eɪ ʃ ə` | 39 (0.20%) | 0 (0.00%) | 82.3 | 2604341 acacials /ˈeɪ.keɪ.ʃəlz/; 2604517 elemmincation /ɪ.lɛˈmɪŋ.kʰeɪ.ʃən/; 2604727 cunatiates /ˈkʰʌ.neɪ.ʃəts/ |  |
| 6 | `ʌ n` ° | 39 (0.20%) | 0 (0.00%) | 82.3 | 2605178 unbiled /ʌnˈbaɪld/; 2605657 parcononspy /ˈpʰɑr.kʰə.nən.spi:/; 2605730 sunnaven /səˈneɪ.vən/ |  |
| 7 | `i: k #` | 37 (0.18%) | 0 (0.00%) | 78.2 | 2606350 remingrecked /ˌrɪˈmɪn.gri:kt/; 2607077 hardstiking /ˈhɑrd.sti:k.ɪŋ/; 2607186 axpliked /ˈæk.spli:kt/ |  |
| 8 | `ˈɪ h` | 37 (0.18%) | 0 (0.00%) | 78.2 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604202 dehouded /ˈdɪ.haʊd.əd/; 2604432 dehellest /ˌdɪˈhɛl.ɪst/ |  |
| 9 | `k ʌ` ° | 36 (0.18%) | 0 (0.00%) | 76.1 | 2604238 cockuffule /ˈkʰɑ.kə.fʊl/; 2604877 incovaporohect /ˌɪn.kəˈveɪˌpʰɔ.rɑ.hɛkt/; 2605657 parcononspy /ˈpʰɑr.kʰə.nən.spi:/ |  |
| 10 | `ɚ dʒ #` | 36 (0.18%) | 0 (0.00%) | 76.1 | 2604004 epreged /ˈɛ.pɚdʒd/; 2604161 easerracrege /ˈi:.zɪ.rə.kʰɚdʒ/; 2604392 excerging /ˈɪk.sɚdʒ.ɪŋ/ |  |
| 11 | `r ʌ` ° | 34 (0.17%) | 0 (0.00%) | 71.9 | 2604128 hoberuddess /hɑˈbɪ.rə.dəs/; 2605531 effrushing /ˈɪ.frəʃ.ɪŋ/; 2605919 esturgruff /ˌɪsˈtʃɚ.grəf/ |  |
| 12 | `aɪ n d` | 32 (0.16%) | 0 (0.00%) | 67.8 | 2605719 outphontinded /ˈaʊtˌfəʊn.taɪnd.ɪd/; 2605748 pinbinds /ˈpʰɪn.baɪndz/; 2606973 albalind /ˈæl.bə.laɪnd/ |  |
| 13 | `ɚ ʒ` | 32 (0.16%) | 0 (0.00%) | 67.8 | 2604183 tursimo /tʰɚʒˈməʊ/; 2604225 wursima /wɚʒˈmɑ/; 2604734 barrshaw /bɚʒˈɔ/ |  |
| 14 | `ɚ v #` | 31 (0.15%) | 0 (0.00%) | 65.7 | 2604118 iniferves /ˈɪ.nə.fɚvz/; 2604837 ratirved /ˈræ.tʰɚvd/; 2605146 unsuburves /ˌʌnˈsʌ.bɚvz/ |  |
| 15 | `v ɚ d` | 30 (0.15%) | 0 (0.00%) | 63.6 | 2604575 anavard /əˈnæ.vɚd/; 2604648 pulaverdsa /ˈpʰʌ.leɪ.vɚd.sə/; 2604685 pralvard /ˈpʰræl.vɚd/ |  |
| 16 | `ˈɛ h` | 30 (0.15%) | 0 (0.00%) | 63.6 | 2604533 heihist /ˈhɛ.həst/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2605731 sayhen /ˈsɛ.hən/ |  |
| 17 | `ɚ l d` | 28 (0.14%) | 0 (0.00%) | 59.4 | 2604055 jumimberldism /dʒəˈmɪm.bɚld.ɪz.əm/; 2604073 saterled /ˈsæ.tʰɚld/; 2604403 niterled /ˈnɪ.tɚld/ |  |
| 18 | `# ɪ ʃ` | 27 (0.14%) | 0 (0.00%) | 57.3 | 2604978 issurge /ɪˈʃɚdʒ/; 2607855 eashamewel /əˈʃeɪm.wəl/; 2608020 issurls /ɪˈʃɚlz/ |  |
| 19 | `ʌ m` ° | 27 (0.14%) | 0 (0.00%) | 57.3 | 2604055 jumimberldism /dʒəˈmɪm.bɚld.ɪz.əm/; 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2606801 tondrum /ˈtʰɑn.drəm/ |  |
| 20 | `aʊ #` | 26 (0.13%) | 0 (0.00%) | 55.2 | 2604407 tychecow /tʰaɪˈkʰɛ.kʰaʊ/; 2604669 reroutows /ˌrɪˈru.taʊz/; 2605805 pautoboughed /ˈpʰɔ.tʰə.baʊd/ |  |
| 21 | `p r ˈʌ` | 26 (0.13%) | 0 (0.00%) | 55.2 | 2604233 pespruff /ˈpʰɛˌsprʌf/; 2605586 prustness /ˈpʰrʌst.nəs/; 2605613 prub /pʰrʌb/ |  |
| 22 | `ŋ ə n` | 25 (0.13%) | 0 (0.00%) | 53.2 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604942 punguns /ˈpʰʌŋ.ənz/; 2605131 synen /ˈsɪŋ.ən/ |  |
| 23 | `ˈaɪ h` | 25 (0.13%) | 0 (0.00%) | 53.2 | 2604548 heighhes /ˈhaɪˌhi:z/; 2604752 knighhaws /ˈnaɪˌhɔz/; 2605115 psyha /ˈsaɪ.hə/ |  |
| 24 | `ɚ k #` | 75 (0.38%) | 1 (0.00%) | 52.5 | 2604043 connarks /ˈkʰɑ.nɚks/; 2605332 wingarking /ˈwɪŋ.gɚk.ɪŋ/; 2605880 oumunrolotark /ˈaʊ.mənˌrɑ.lə.tɚk/ | bulwark |
| 25 | `# ˈɪ v` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2605827 evences /ˈɪ.vəns.ɪz/; 2606094 everses /ˈɪ.vɚs.əz/; 2607767 evainvards /ˈɪ.veɪn.vɚdz/ |  |
| 26 | `s ʌ` ° | 24 (0.12%) | 0 (0.00%) | 51.1 | 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2605730 sunnaven /səˈneɪ.vən/; 2606468 sublats /sʌˈblæts/ |  |
| 27 | `t ˈɔ #` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2605012 crelateaw /kʰrɪˈleɪˌtʰɔ/; 2606025 kettaws /ˈkʰɛˌtɔz/; 2606394 steaw /stɔ/ |  |
| 28 | `ʌ b` ° | 24 (0.12%) | 0 (0.00%) | 51.1 | 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2606241 baffubate /ˈbæ.fə.bət/; 2606268 binduborn /ˈbɪn.dəˌbɔrn/ |  |
| 29 | `ʌ t` ° | 24 (0.12%) | 0 (0.00%) | 51.1 | 2604124 uttoo /əˈtʰu/; 2606878 assute /ˈæ.sət/; 2607080 champrout /ˈtʃæm.pʰrət/ |  |
| 30 | `# ʌ` ° | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604124 uttoo /əˈtʰu/; 2605178 unbiled /ʌnˈbaɪld/; 2606473 ulkembined /ʌlˈkʰi:m.bənd/ |  |
| 31 | `ɚ l #` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604697 aderel /ˈæ.dɚl/; 2605746 tarklenirel /ˈtʰɑr.kʰlən.jɚl/; 2606444 ufforterel /ˈʌ.fɚ.tʰɚl/ |  |
| 32 | `ʒ m ə` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604001 etasimal /ˌɛˈtʰeɪʒ.məl/; 2604873 trusiman /ˈtʰruʒ.mən/; 2604887 allersimels /ˈæ.lɚʒ.məlz/ |  |
| 33 | `ɚ b ə` | 22 (0.11%) | 0 (0.00%) | 46.9 | 2604390 apemaniserble /ˈeɪ.pɛ.mə.nə.zɚ.bəl/; 2605818 boomurbist /ˈbʊ.mɚ.bəst/; 2606624 seturbate /ˈsi:.tʰɚ.bət/ |  |
| 34 | `ˈu ʒ w` | 22 (0.11%) | 0 (0.00%) | 46.9 | 2604328 cousuan /ˈkʰuʒ.wən/; 2604411 trousuy /ˈtʰruʒ.wi:/; 2605055 sadusuitikas /sæˈdʒuʒ.wi:.tɪ.kʰəz/ |  |
| 35 | `ʒ m` | 64 (0.32%) | 1 (0.00%) | 44.8 | 2604001 etasimal /ˌɛˈtʰeɪʒ.məl/; 2604183 tursimo /tʰɚʒˈməʊ/; 2604225 wursima /wɚʒˈmɑ/ | cashmere |
| 36 | `d ʌ` ° | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604868 prantindug /ˈpʰræn.tən.dəg/; 2606268 binduborn /ˈbɪn.dəˌbɔrn/; 2606785 monduge /ˈməʊn.dədʒ/ |  |
| 37 | `i: l #` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604843 overescenogiels /ˈəʊ.vɚˌɛ.sə.nə.dʒi:lz/; 2605524 plomerielous /ˌpləʊ.mɪˈri:l.əs/; 2605651 poxenel /ˈpʰɑk.sə.ni:l/ |  |
| 38 | `ʌ l` ° | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604113 mulwoltercaling /məl.wʊlˈtʰɚ.kəl.ɪŋ/; 2606473 ulkembined /ʌlˈkʰi:m.bənd/; 2606657 prelullin /ˈpʰrɪ.lə.lən/ |  |
| 39 | `i: n θ` | 20 (0.10%) | 0 (0.00%) | 42.7 | 2604017 impallenth /ˈaɪmˌpʰæ.li:nθ/; 2604224 alenthed /ˈɑ.li:nθt/; 2604849 flynenenthed /ˈflaɪ.nɪ.ni:nθt/ |  |
| 40 | `i: tʃ` | 20 (0.10%) | 0 (0.00%) | 42.7 | 2605130 kiefich /ˈkʰi:.fi:tʃ/; 2606363 disduffeiched /ˌdɪsˈdʌ.fi:tʃt/; 2606484 reampiched /ˈri:m.pʰi:tʃt/ |  |
| 41 | `i: tʃ #` | 20 (0.10%) | 0 (0.00%) | 42.7 | 2605130 kiefich /ˈkʰi:.fi:tʃ/; 2606363 disduffeiched /ˌdɪsˈdʌ.fi:tʃt/; 2606484 reampiched /ˈri:m.pʰi:tʃt/ |  |
| 42 | `ɛ ʃ` | 20 (0.10%) | 0 (0.00%) | 42.7 | 2604527 echain /ɛˈʃɛn/; 2604951 oeshahs /ɪˈʃɑz/; 2605341 rangeshas /ˈræn.dʒɪ.ʃəz/ |  |
| 43 | `ɛ t` | 59 (0.29%) | 1 (0.00%) | 41.3 | 2604203 entirambates /ˈɛn.taɪ.ræm.bɛts/; 2604876 horelet /ˈhɔ.ri:.lɪt/; 2605108 povetano /ˈpʰəʊ.vɪ.tə.nəʊ/ | sextuplet |
| 44 | `ɛ d` | 58 (0.29%) | 1 (0.00%) | 40.7 | 2604093 edontopromerconamose /ɪˈdəʊn.tʰə.prəʊ.mɚ.kəˌnæ.məʊz/; 2604206 discumadedive /ˌdɪsˈkʌˌmeɪ.dɪ.dɪv/; 2604400 fedecine /fɛˈdɛ.si:n/ | forehead |
| 45 | `eɪ k #` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604056 ectaics /ˈɪk.tʰeɪks/; 2604260 glelaics /ˈglɛ.leɪks/; 2605169 fratmaraics /frətˈmɑ.reɪks/ |  |
| 46 | `eɪ n dʒ` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604872 unanged /ˈʌ.neɪndʒd/; 2604908 buroldanged /ˌbʊˈrəʊl.deɪndʒd/ |  |
| 47 | `h ə t` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2606166 irlhatorvel /ˈɚl.həˌtʰɔr.vəl/; 2606531 ejorhate /əˈdʒɚ.hət/ |  |
| 48 | `l eɪ n` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2605532 hotlaned /ˈhɑt.leɪnd/; 2606853 collandeed /kʰə.leɪnˈdi:d/ |  |
| 49 | `# ˈɪ dʒ` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604220 idgets /ˈɪ.dʒəts/; 2605626 ejalervastrutip /ˈɪ.dʒə.lɚˌvæ.stru.tɪp/; 2606028 ejeafs /ˈɪˌdʒi:fs/ |  |
| 50 | `h ə n` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604546 pilihin /ˌpʰɪˈli:.hən/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2604859 anerhan /ˌeɪˈnɚ.hən/ |  |
| 51 | `r ˈʌ l` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604106 rulpsects /ˈrʌlp.sɛkts/; 2604267 rullextaing /ˈrʌ.lɛk.stə.ɪŋ/; 2604621 rullen /ˈrʌ.lən/ |  |
| 52 | `u s t` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604041 tournusts /ˈtʰɚn.justs/; 2604645 itwosted /ˈɪ.tust.ɪd/; 2605853 untillaciusts /ˌʌnˈtʰɪ.leɪ.ʃusts/ |  |
| 53 | `æ r` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604488 elarillas /ɪ.læˈrɪ.ləz/; 2605152 jarramble /dʒəˈreɪm.bəl/; 2605823 rarinobvoyel /ræˌraɪˈnɑb.vɔɪl/ |  |
| 54 | `æ v` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604987 scavah /skæˈvɑ/; 2605329 savvomulshid /sæˈvəʊ.məl.ʃəd/; 2606589 misavidgeal /ˌmɪs.æˈvɪdʒ.əl/ |  |
| 55 | `ɚ ʃ ə` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2605544 kingercial /ˈkʰɪŋ.ɚ.ʃəl/; 2607362 esassertion /ˌɪˈseɪ.sɚ.ʃən/; 2607452 alanehitertion /ˈɑ.lɑˌni:.hə.tɚ.ʃən/ |  |
| 56 | `ʌ s` ° | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604852 stuscroled /stəˈskrəʊld/; 2606081 mustondal /məˈstɑn.dəl/; 2606277 hanalegiouses /ˈhæ.nəˌli:.dʒəs.əz/ |  |
| 57 | `ˈɚ ʒ w` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604242 ersiwists /ˈɚʒˌwɪsts/; 2606672 overedorsuange /ˈəʊ.vɚ.eɪ.dɚʒˌweɪndʒ/; 2607718 bedersuadendy /bɪˈdɚʒ.wə.di:n.di:/ |  |
| 58 | `# s ʌ` ° | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2605730 sunnaven /səˈneɪ.vən/; 2606468 sublats /sʌˈblæts/ |  |
| 59 | `# ˈɪ p` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604248 eplass /ˈɪ.pʰləs/; 2605388 eplakeant /ˌɪˈpʰleɪ.kənt/; 2607172 eprich /ˈɪ.prətʃ/ |  |
| 60 | `eɪ s t` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605200 hokulast /ˈhəʊ.kʰə.leɪst/; 2607609 redilastness /ˈrɛ.də.leɪst.nəs/; 2607918 tanenimastment /ˌtʰæˈnɛ.nə.meɪst.mənt/ |  |
| 61 | `k eɪ #` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604521 enfakhay /ˈɛn.fə.keɪ/; 2605890 fenfixayed /ˈfɛn.fə.keɪd/; 2606596 cotokays /kʰəˈtʰəʊ.keɪz/ |  |
| 62 | `l ɪ l` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604617 elilopic /ˈɪ.lə.lə.pɪk/; 2606509 lillonic /ləˈlɑ.nɪk/; 2607904 blilexias /blɪˈlɛk.ʃəz/ |  |
| 63 | `s ɔ` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605642 pharmissorer /ˈfɑr.mə.sɔr.ɚ/; 2605727 lusous /ˈlʌ.sɔs/; 2606447 saucepenned /sɔˈspɛnd/ |  |
| 64 | `s ɪ ʃ` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604273 allelysitia /ˈæ.lə.lə.sɪ.ʃə/; 2605324 esitionism /ˈɪ.sɪ.ʃən.əz.əm/; 2605803 abifercish /ˈʌ.bɪ.fɚ.sɪʃ/ |  |
| 65 | `ˈi: m p` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604806 ethempetere /ˌɛˈθi:m.pʰə.tɪr/; 2606484 reampiched /ˈri:m.pʰi:tʃt/; 2608788 bemplam /ˈbi:m.pʰləm/ |  |
| 66 | `ʃ ə #` | 149 (0.74%) | 4 (0.02%) | 34.6 | 2604003 pacias /ˈpʰæ.ʃəz/; 2604114 isluisha /ˈaɪ.lu.ʃə/; 2604245 epacia /əˈpʰeɪ.ʃə/ | acacia; geisha; inertia |
| 67 | `eɪ d #` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2606945 rastraided /ˈræ.streɪd.əd/; 2607359 inionads /ˈɪt.jə.neɪdz/; 2607608 misueding /ˈmɪʒ.weɪd.ɪŋ/ |  |
| 68 | `t ʌ` ° | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604852 stuscroled /stəˈskrəʊld/; 2606541 uniportousher /ə.nɪˈpʰɚ.təʃ.ɚ/; 2607336 elderedutoups /ˈɪl.dɪˌri:.dʌ.tʰəps/ |  |
| 69 | `ʒ ɪ` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604673 pellusist /ˈpʰɛˌluʒ.əst/; 2608829 burizinaby /bʊˈri:ʒ.ɪ.nə.bi:/; 2609018 loontiliziter /ˈlun.tə.li:ʒ.ɪt.ɚ/ |  |
| 70 | `ˈɚ h` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604479 flerhuhity /flɚˈhʌ.ɪ.tʰi:/; 2604859 anerhan /ˌeɪˈnɚ.hən/; 2606345 borhaing /ˈbɚ.hə.ɪŋ/ |  |
| 71 | `ˈɚ w` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604504 cerweaped /ˈsɚ.wɛpt/; 2606255 herwist /ˈhɚ.wɪst/; 2606734 erwead /ˈɚ.wɛd/ |  |
| 72 | `b ʌ` ° | 15 (0.07%) | 0 (0.00%) | 32.3 | 2608588 subtittabusa /ˈsʌ.tʰɪ.tə.bʌ.sə/; 2611033 bushom /bʌˈʃɑm/; 2613369 buckwive /bəˈkʰwɪv/ |  |
| 73 | `p ʌ` ° | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605796 depunal /ˈdɪ.pə.nəl/; 2606250 punderow /pʰʌnˈdɛˌrəʊ/; 2607425 puddiction /pʰəˈdɪk.ʃən/ |  |
| 74 | `s i: d` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605184 ranseeded /ˈræn.si:d.ɪd/; 2606446 aeseeds /ˈɛ.si:dz/; 2606612 sempexider /sɛmˈpʰɛk.si:d.ɚ/ |  |
| 75 | `z ə s` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604864 gorsememsising /ˈgɑrˌsmɛm.zəs.ɪŋ/; 2606331 bluzzist /ˈblʌ.zəst/; 2606392 grurefemasis /ˈgrʊ.rə.fɛ.mæ.zəs/ |  |
| 76 | `ɔɪ l` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604412 puffoils /ˈpʰʌ.fɔɪlz/; 2605823 rarinobvoyel /ræˌraɪˈnɑb.vɔɪl/; 2606722 jeasidenoil /ˈdʒi:ʒˌɪ.də.nɔɪl/ |  |
| 77 | `əʊ k #` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605756 layglocker /ˈleɪ.gləʊk.ɚ/; 2605843 indock /ˈɪn.dəʊk/; 2606165 latatock /ˈlæ.tʰə.təʊk/ |  |
| 78 | `əʊ p #` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604436 creetop /ˈkʰri:.təʊp/; 2605435 shifops /ˈʃɪ.fəʊps/; 2608453 unbalmangetops /ˌʌnˈbɑ.mæn.dʒə.təʊps/ |  |
| 79 | `ʌ k` ° | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604702 mucksixton /məkˈsɪk.stən/; 2605167 yuccoutsher /jəˈkʰaʊ.tʃɚ/; 2607268 suctick /sʌkˈʃɪk/ |  |
| 80 | `ʌ v` ° | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604877 incovaporohect /ˌɪn.kəˈveɪˌpʰɔ.rɑ.hɛkt/; 2605342 nigovick /nə.gəˈvɪk/; 2607671 sovajoggy /sʌ.væˈdʒɔ.gi:/ |  |
| 81 | `ˈu ʒ m` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604873 trusiman /ˈtʰruʒ.mən/; 2610272 jusimacking /ˈdʒuʒˌmæk.ɪŋ/; 2611035 busimate /ˈbuʒˌmeɪt/ |  |
| 82 | `ˈɪ l ɛ` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604969 delexiol /ˈdɪ.lɪk.ʃəl/; 2605615 bileneaches /ˈbɪ.lɛˌni:tʃ.əz/; 2607750 pilleterly /ˈpʰɪ.lɛ.tɚ.li:/ |  |
| 83 | `# k ʌ` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604877 incovaporohect /ˌɪn.kəˈveɪˌpʰɔ.rɑ.hɛkt/; 2607003 custowing /kʰəˈstəʊ.ɪŋ/; 2610420 comaff /kʰəˈmæf/ |  |
| 84 | `i: p #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2610016 asheldipable /ˈeɪ.ʃɪl.di:p.ə.bəl/; 2612846 alabyhips /ˌɑ.ləˈbaɪ.hi:ps/; 2613032 moomentairyp /ˈmu.mənˌtʰeɪ.ri:p/ |  |
| 85 | `i: r #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604671 fellir /ˈfɛ.li:r/; 2605421 stameppikiring /ˈstæ.mɪ.pə.ki:r.ɪŋ/; 2607120 keptemawbear /ˈkʰɛp.tʰɪ.mɔ.bi:r/ |  |
| 86 | `r ˈi: ʒ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2606763 reasuell /ˈri:ʒˌwɛl/; 2608829 burizinaby /bʊˈri:ʒ.ɪ.nə.bi:/; 2610017 chresials /ˈkʰri:ʒ.əlz/ |  |
| 87 | `æ t ˈɪ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605713 blaticiff /blæˈtɪ.si:f/; 2605932 nolpatilted /ˈnəʊl.pʰəˌtʰɪlt.ɪd/; 2606545 antimbie /æˈtʰɪm.bi:/ |  |
| 88 | `ɔɪ l #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604412 puffoils /ˈpʰʌ.fɔɪlz/; 2605823 rarinobvoyel /ræˌraɪˈnɑb.vɔɪl/; 2606722 jeasidenoil /ˈdʒi:ʒˌɪ.də.nɔɪl/ |  |
| 89 | `ʌ p` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604427 hupersy /həˈpʰɚ.si:/; 2606045 drupitias /drʌˈpʰɪ.ʃəz/; 2607336 elderedutoups /ˈɪl.dɪˌri:.dʌ.tʰəps/ |  |
| 90 | `ʒ ˈeɪ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604369 desierer /ˈdi:ʒˌeɪ.ɚ/; 2605835 dejusieluhive /dəˌdʒuʒˈeɪ.lu.hɪv/; 2608475 vemosashied /vɛ.məʊʒˈeɪ.ʃi:d/ |  |
| 91 | `ˈɚ ʒ m` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2607598 ursimy /ˈjɚʒˌmi:/; 2611520 dersimet /ˈdɚʒˌmɛt/; 2613254 dispursimans /ˌdɪsˈpɚʒ.mənz/ |  |
| 92 | `ˈɜ n` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604102 misteening /mɪˈstɜn.ɪŋ/; 2608444 enuledly /ˈɜn.juld.li:/; 2613185 quendaued /ˈkʰɜnˌdaʊd/ |  |
| 93 | `ŋ k s` | 40 (0.20%) | 1 (0.00%) | 28.1 | 2604199 inksind /ˌɪŋkˈsaɪnd/; 2604747 rebunkspind /ˌrɪˈbɛŋkˌspaɪnd/; 2605676 sunkstened /ˈsʌŋk.stənd/ | prankster |
| 94 | `# w ɚ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604225 wursima /wɚʒˈmɑ/; 2606824 wurverba /wɚˈvɚ.bə/; 2615016 wursavoy /wɚˈsɑ.vɔɪ/ |  |
| 95 | `# ˈæ tʃ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604528 atures /ˈæ.tʃɚz/; 2604830 atch /ætʃ/; 2604857 atuliub /ˈæ.tʃul.jəb/ |  |
| 96 | `# ˈɛ z` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604974 heisas /ˈɛ.zəz/; 2606991 esucial /ˈɛˌzu.ʃəl/; 2607386 heiseheed /ˈɛ.zəˌhi:d/ |  |
| 97 | `b ˈɔ #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2605473 gaubaw /ˈgeɪˌbɔ/; 2606360 weabaws /ˈwi:ˌbɔz/; 2608087 kendambaws /ˈkʰɛn.dəmˌbɔz/ |  |
| 98 | `i: f #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2605713 blaticiff /blæˈtɪ.si:f/; 2606702 diswhoppiefs /ˌdɪsˈwɑ.pʰi:fs/; 2609464 inreviff /ˌɪnˈrɪ.vi:f/ |  |
| 99 | `i: v #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607299 rantriving /ˈræn.tri:v.ɪŋ/; 2607875 tatived /ˈtʰɑ.tʰi:vd/; 2610553 collives /ˈkʰɑ.li:vz/ |  |
| 100 | `i: ʃ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604336 escidging /i:ˈʃɪdʒ.ɪŋ/; 2606133 vessish /ˈvɛ.si:ʃ/; 2606606 remenishing /rɪˈmɛ.ni:ʃ.ɪŋ/ |  |
| 101 | `k ʃ i:` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607294 vorkshy /ˈvɚk.ʃi:/; 2607759 ackshy /ˈæk.ʃi:/; 2611932 uckshy /ˈʌk.ʃi:/ |  |
| 102 | `l ɪ v` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607174 fecklive /ˈfɛ.kʰlɪv/; 2607347 solive /ˈsɑ.lɪv/; 2612607 groplivas /ˈgrəʊ.plɪ.vəz/ |  |
| 103 | `l ʌ` ° | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2606657 prelullin /ˈpʰrɪ.lə.lən/; 2606993 relunchy /ˈrɛ.lʌn.tʃaɪ/ |  |
| 104 | `m ʌ` ° | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604113 mulwoltercaling /məl.wʊlˈtʰɚ.kəl.ɪŋ/; 2604702 mucksixton /məkˈsɪk.stən/; 2606081 mustondal /məˈstɑn.dəl/ |  |
| 105 | `s aɪ #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604038 inseyes /ˈɪn.saɪz/; 2605271 pesseyer /ˈpʰɛ.saɪ.ɚ/; 2605988 deseyes /ˈdɛ.saɪz/ |  |
| 106 | `u ʃ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604078 inivideushed /əˌnɪˈvaɪ.duʃt/; 2604114 isluisha /ˈaɪ.lu.ʃə/; 2605182 unilluchsia /ˌʌnˈɪ.lu.ʃə/ |  |
| 107 | `ʃ ˈɪ k` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607211 seschick /sɛˈʃɪk/; 2607268 suctick /sʌkˈʃɪk/; 2609105 chictee /ˈʃɪkˌtʰi:/ |  |
| 108 | `ʊ r #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2605120 soolhoorly /ˈsul.hʊr.li:/; 2606711 hunehurs /ˌhʌˈnɪ.hʊrz/; 2607023 umamaundurly /əˌmɑˈmɔn.dʊr.li:/ |  |
| 109 | `ʌ g` ° | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604868 prantindug /ˈpʰræn.tən.dəg/; 2607215 echanorgug /ˈɪ.kʰə.nɚ.gəg/; 2607317 ruggir /rəˈgɚ/ |  |
| 110 | `ʒ i: #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604699 furgy /ˈfɚʒ.i:/; 2605154 matempregied /ˈmæ.tʰɛm.pʰɚʒ.i:d/; 2606217 blusiy /ˈbluʒ.i:/ |  |
| 111 | `ˈɜ #` ° | 13 (0.07%) | 0 (0.00%) | 28.1 | 2606550 edgercappelle /ɛ.dʒɚ.kæ.pɛˈlɜ/; 2607682 rhed /rɜd/; 2611611 perbement /pʰɚˈbɜ.mənt/ |  |
| 112 | `w ə #` | 39 (0.20%) | 1 (0.00%) | 27.4 | 2604518 natiqua /ˈnæ.tə.kʰwə/; 2604666 easua /ˈɪz.wə/; 2605511 shasua /ˈʃeɪ.swə/ | aqua |
| 113 | `# b ʌ` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2611033 bushom /bʌˈʃɑm/; 2613369 buckwive /bəˈkʰwɪv/; 2614902 buthaxanannays /bəˈðæk.sə.næ.neɪz/ |  |
| 114 | `# ɪ z` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606779 ysalynd /əˈzæ.lənd/; 2609230 essert /əˈzɚt/; 2609542 ysincag /əˈzɪn.kəg/ |  |
| 115 | `b z ə` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2607495 bentifibesining /bɪnˌtʰɪˈfaɪb.zən.ɪŋ/; 2614383 murbsom /ˈmɚb.zəm/; 2614637 drobsa /ˈdrɑb.zə/ |  |
| 116 | `h ˈɑ n` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604052 afelerhoness /ə.fə.lɚˈhɑ.nəs/; 2607716 hanetement /ˌhɑˈni:t.mənt/; 2608398 honsit /ˈhɑn.sɪt/ |  |
| 117 | `n s aɪ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604038 inseyes /ˈɪn.saɪz/; 2607894 echnilanseyes /ˈɪk.nə.lən.saɪz/; 2612171 ounciled /ˈaʊn.saɪld/ |  |
| 118 | `p ˈɛ m` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605339 crepempts /ˌkʰrɪˈpʰɛmpts/; 2605929 spembilkism /ˈspɛmˌbɪlk.ɪz.əm/; 2607435 pemilis /ˈpʰɛ.mə.laɪs/ |  |
| 119 | `s i: t` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604910 princeting /ˈpʰrɪn.si:t.ɪŋ/; 2606234 pinceits /ˈpʰɪn.si:ts/; 2606666 pannersetards /ˈpʰæ.nɚ.si:.tɚdz/ |  |
| 120 | `s w ə` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604681 keysuins /ˈkʰi:.swənz/; 2605228 rostswons /ˈrəʊst.swənz/; 2605511 shasua /ˈʃeɪ.swə/ |  |
| 121 | `æ dʒ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604896 vadgahange /væˈdʒæ.həndʒ/; 2605052 canvaggegics /ˈkʰæn.væˌdʒɛ.gɪks/; 2605055 sadusuitikas /sæˈdʒuʒ.wi:.tɪ.kʰəz/ |  |
| 122 | `əʊ l d` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604712 ventenolds /ˈvɛn.tə.nəʊldz/; 2607626 aftolding /ˈæf.tʰəʊld.ɪŋ/; 2608340 eyeboldable /ˈaɪ.bəʊld.ə.bəl/ |  |
| 123 | `ɚ θ #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2608084 radorthity /ˌræˈdɚθ.ɪ.ti:/; 2608956 inadorsireth /ɪˌneɪˈdɚʒ.ɚθ/; 2610223 atherths /ˈæ.ðɚθs/ |  |
| 124 | `ɛ dʒ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604189 drejusimel /drɪˈdʒʌ.sə.məl/; 2606463 shingeledgiest /ʃɪŋˈɛ.lɪ.dʒi:.əst/; 2606550 edgercappelle /ɛ.dʒɚ.kæ.pɛˈlɜ/ |  |
| 125 | `ʌ f` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604238 cockuffule /ˈkʰɑ.kə.fʊl/; 2605919 esturgruff /ˌɪsˈtʃɚ.grəf/; 2607913 bontovirduffic /ˈbɑn.tʰəˌvaɪr.də.fɪk/ |  |
| 126 | `ˈeɪ ʒ w` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606070 aisual /ˈeɪʒ.wəl/; 2606700 latiwep /ˈleɪʒˌwɛp/; 2608267 reisuan /ˈreɪʒ.wən/ |  |
| 127 | `ˈɚ k t` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605573 enfurctic /ɛnˈfɚkˌtʰɪk/; 2607398 furctorker /ˈfɚk.tʰɚk.ɚ/; 2609102 unnercten /ˌʌnˈnɚk.tən/ |  |
| 128 | `ˈɛ r ˈɪ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604995 arricking /ˈɛˌrɪk.ɪŋ/; 2605954 remerinants /rəˈmɛˌrɪ.nənts/; 2606095 aerick /ˈɛˌrɪk/ |  |
| 129 | `ɪ r #` | 36 (0.18%) | 1 (0.00%) | 25.4 | 2604806 ethempetere /ˌɛˈθi:m.pʰə.tɪr/; 2605967 clineres /ˈkʰlaɪ.nərz/; 2606115 cagerity /ˌkʰɛˈdʒɪr.ə.ti:/ | cashmere |
| 130 | `b ˈæ m` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606167 bamps /bæmps/; 2606962 outbamated /ˈaʊtˌbæ.meɪt.əd/; 2611082 bamablurpt /ˈbæ.mə.blɚpt/ |  |
| 131 | `d ˈɔ l` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604538 dault /dɔlt/; 2609128 dawl /dɔl/; 2609729 breadoligle /bri:ˈdɔ.lə.gəl/ |  |
| 132 | `dʒ ˈɛ d` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604861 reounged /ˌrɪˈunˌdʒɛd/; 2607491 accarged /əˈkʰɑrˌdʒɛd/; 2612254 jeaderst /ˈdʒɛ.dɚst/ |  |
| 133 | `h i: #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606599 merhie /ˈmɚ.hi:/; 2607472 bronmayhi /brənˈmeɪ.hi:/; 2607599 carinticahy /kʰəˈrɪn.taɪˌkʰeɪ.hi:/ |  |
| 134 | `h ɚ #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607446 unahyr /ˈʌ.nə.hɚ/; 2608359 inaihers /əˈnɛ.hɚz/; 2609592 oeher /ˈɛ.hɚ/ |  |
| 135 | `k ˈaʊ z` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607353 cousin /ˈkʰaʊ.zən/; 2610216 sturkeousal /stɚˈkaʊ.zəl/; 2612099 couseeless /ˈkʰaʊˌzi:.ləs/ |  |
| 136 | `l ˈæ l` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2610916 lalis /ˈlæ.ləs/; 2611621 slallaing /ˈslæ.lə.ɪŋ/; 2611698 slalined /ˈslæ.lənd/ |  |
| 137 | `m p ɛ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605243 showbimpeded /ˈʃəʊ.bɪm.pɛd.ɪd/; 2606543 prepouncampeli /ˌpʰri:ˈpaʊn.kʰeɪm.pʰɪ.li:/; 2607037 lumpellad /ˈlʌm.pɛ.ləd/ |  |
| 138 | `n l ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605214 mommenlage /mɑˈmɛn.lədʒ/; 2608929 mownlaing /ˈmaʊn.lə.ɪŋ/; 2609574 iginluming /ˈɪ.dʒən.ləm.ɪŋ/ |  |
| 139 | `s ɚ d` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606618 jeossarded /ˈdʒɛ.sɚd.ɪd/; 2607414 tovessiserden /ˈtʰəʊˌvɛ.sə.sɚ.dən/; 2608000 messordeach /ˈmɛ.sɚ.di:tʃ/ |  |
| 140 | `s ɚ n` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605886 pinserns /ˈpʰɪn.sɚnz/; 2606089 pexcernaces /ˈpʰeɪk.sɚ.naɪs.ɪz/; 2608435 igiserns /ˈɪ.dʒə.sɚnz/ |  |
| 141 | `s ˈeɪ s` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604828 desace /dəˈseɪs/; 2606358 saces /ˈseɪs.ɪz/; 2607362 esassertion /ˌɪˈseɪ.sɚ.ʃən/ |  |
| 142 | `z eɪ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605734 rejisazeterce /ˌrɪ.dʒə.zeɪˈzeɪ.tʰɚs/; 2606349 izatious /ˈɪ.zeɪ.ʃəs/; 2607524 inosadinent /ˌɪnˈəʊ.zeɪˌdi:.nənt/ |  |
| 143 | `ə h ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605895 sanvahanting /ˈsæn.və.hənt.ɪŋ/; 2606549 etchertehal /ˌɛˈtʃɚ.tʰə.həl/; 2611774 ahitaren /ə.həˈtʰɛ.rən/ |  |
| 144 | `ɚ f #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604036 slenadorffed /ˈslɛ.nə.dɚft/; 2605750 uttatirffs /ˈʌ.tʰə.tɚfs/; 2606333 olorefs /ˈɑ.lɚfs/ |  |
| 145 | `ɚ tʃ #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607064 everched /ˈɛ.vɚtʃt/; 2610324 verforch /ˈvɚ.fɚtʃ/; 2610588 mevertch /ˈmɛ.vɚtʃ/ |  |
| 146 | `ˈəʊ n d` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604048 pondive /ˈpʰəʊnˌdaɪv/; 2605548 mondive /ˈməʊn.dɪv/; 2606785 monduge /ˈməʊn.dədʒ/ |  |
| 147 | `ˈɚ z #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604209 gistars /dʒəˈstɚz/; 2604591 arrs /ɚz/; 2604847 cirsing /ˈsɚz.ɪŋ/ |  |
| 148 | `ˈɛ h ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604533 heihist /ˈhɛ.həst/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2605731 sayhen /ˈsɛ.hən/ |  |
| 149 | `ˈɛ s ˈi:` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604870 chesseeing /ˈtʃɛˌsi:.ɪŋ/; 2608264 geseek /ˈdʒɛˌsi:k/; 2608525 aeseeve /ˌɛˈsi:v/ |  |
| 150 | `# ˈɪ z` | 32 (0.16%) | 1 (0.00%) | 22.6 | 2604258 eseye /ˈɪ.zaɪ/; 2604666 easua /ˈɪz.wə/; 2605661 esurrge /ˈɪ.zɚdʒ/ | ism |
| 151 | `ɛ v` | 32 (0.16%) | 1 (0.00%) | 22.6 | 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2605215 devrofog /dɛvˈrəʊ.fəg/; 2605262 oppevald /ˈɑ.pɛ.vəld/ | counterrevolution |
| 152 | `ŋ ə` | 74 (0.37%) | 3 (0.01%) | 22.2 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604590 hingapevent /ˈhɪŋ.əˌpʰɛ.vənt/; 2604942 punguns /ˈpʰʌŋ.ənz/ | gingham; orangutan; thingamabob |
| 153 | `# m ʌ` ° | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604113 mulwoltercaling /məl.wʊlˈtʰɚ.kəl.ɪŋ/; 2604702 mucksixton /məkˈsɪk.stən/; 2606081 mustondal /məˈstɑn.dəl/ |  |
| 154 | `aɪ k #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606521 tereprexics /tʰɛ.ri:ˈpʰrɛg.zaɪks/; 2607159 fisciked /ˈfɪ.saɪkt/; 2607806 pildsiked /ˈpʰaɪld.saɪkt/ |  |
| 155 | `d s ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604241 baterdsuls /ˈbæ.tʰɚd.səlz/; 2604648 pulaverdsa /ˈpʰʌ.leɪ.vɚd.sə/; 2604918 vindsum /ˈvaɪnd.səm/ |  |
| 156 | `d ɛ r` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2607336 elderedutoups /ˈɪl.dɪˌri:.dʌ.tʰəps/; 2610357 derile /dɪˈraɪl/; 2610849 tundebrainly /tʰʌn.dɛˈreɪn.li:/ |  |
| 157 | `d ˈɚ ʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606672 overedorsuange /ˈəʊ.vɚ.eɪ.dɚʒˌweɪndʒ/; 2607718 bedersuadendy /bɪˈdɚʒ.wə.di:n.di:/; 2608956 inadorsireth /ɪˌneɪˈdɚʒ.ɚθ/ |  |
| 158 | `eɪ s #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606340 dicassful /ˈdɪ.kʰeɪs.fəl/; 2608574 kohlairessed /ˈkʰɔ.lɪ.reɪst/; 2613468 salaising /ˈsæ.leɪs.ɪŋ/ |  |
| 159 | `eɪ ʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604618 malaisuadersest /ˈmɑ.leɪʒ.wə.dɚz.ɪst/; 2606496 tasiuccaintopa /tʰeɪʒˈʌ.kʰeɪnˌtəʊ.pʰə/; 2610646 holazioing /ˈhɑ.leɪʒˌəʊ.ɪŋ/ |  |
| 160 | `f ɔ #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605648 alliluffawing /ˈæ.lə.lə.fɔ.ɪŋ/; 2606369 echaffaw /ˈɛ.kʰə.fə/; 2607721 beffawed /ˈbɪ.fɔd/ |  |
| 161 | `g z ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606113 rexcences /ˈrɛg.zəns.ɪz/; 2607501 jigzuncts /ˈdʒɪg.zəŋkts/; 2607669 segugzens /ˈsɛg.jəg.zənz/ |  |
| 162 | `k ɚ s` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604630 ecorst /ˈɛ.kɚst/; 2605171 cursize /kʰɚˈsaɪz/; 2606557 choscursisunta /kʰə.skɚ.səˈsʌn.tə/ |  |
| 163 | `l ɚ s` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604807 mallursted /ˈmæ.lɚst.əd/; 2610569 declersts /ˈdɪ.klɚsts/; 2611385 spocolerce /spɑˈkʰɑ.lɚs/ |  |
| 164 | `l ɪ r` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605944 sulirawed /ˈsʌ.lɪ.rɔd/; 2608144 flireed /flɪˈri:d/; 2610203 releeraying /ˌrɪ.ləˈreɪ.ɪŋ/ |  |
| 165 | `m ˈæ b` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606643 mabslized /ˈmæb.slaɪzd/; 2607998 mablaces /ˈmæˌbleɪs.ɪz/; 2610946 mabboned /ˈmæ.bənd/ |  |
| 166 | `n ə h` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606731 figinahine /ˈfɪ.dʒə.nə.haɪn/; 2607446 unahyr /ˈʌ.nə.hɚ/; 2610732 augainhaher /ˈɑˌgɛ.nə.hɚ/ |  |
| 167 | `p ɛ l` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604693 spellisial /spɪˈlɪʒ.əl/; 2605513 peletion /pɛˈli:.ʃən/; 2606543 prepouncampeli /ˌpʰri:ˈpaʊn.kʰeɪm.pʰɪ.li:/ |  |
| 168 | `r aʊ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2607946 snarowing /ˈsnɛ.raʊ.ɪŋ/; 2609864 paprowsing /ˈpʰeɪ.praʊz.ɪŋ/; 2614257 cotroules /ˈkʰəʊ.tʰraʊlz/ |  |
| 169 | `s ˈu l` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605120 soolhoorly /ˈsul.hʊr.li:/; 2605340 sulgirld /ˈsul.gɚld/; 2606007 tansoul /ˈtʰænˌsul/ |  |
| 170 | `t w ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605570 bistewel /ˈbaɪs.twəl/; 2608565 hepetwe /ˈhɛ.pɪ.twə/; 2609666 toutwan /ˈtʰaʊ.twən/ |  |
| 171 | `w ˈʊ r` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2608402 woors /wʊrz/; 2609506 wooriting /ˈwʊˌraɪt.ɪŋ/; 2613949 wooraraoh /ˈwʊˌrɛ.rəʊ/ |  |
| 172 | `æ m ˈɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605334 ramilief /ræˈmɪˌli:f/; 2608302 bysamisks /ˈbɪ.zæˌmɪsks/; 2609209 tamiseapop /tʰæˈmɪˌzi:.pʰəp/ |  |
| 173 | `æ tʃ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2611882 anchicker /əˈtʃɪk.ɚ/; 2615909 atcherprelal /æ.tʃɚˈpʰɚl.əl/; 2620063 atedisation /æ.tʃi:ˈdɪ.seɪ.ʃən/ |  |
| 174 | `ŋ ə #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606726 fongas /ˈfɔŋ.əz/; 2606884 blagnias /ˈblæŋ.əz/; 2611588 flagnia /ˈflæŋ.ə/ |  |
| 175 | `ŋ ə l` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2609351 hangle /ˈhæŋ.əl/; 2610792 dingle /ˈdɪŋ.əl/; 2613688 bingle /ˈbɪŋ.əl/ |  |
| 176 | `ɑ m ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604126 restinomaled /ˌrɪˈstɪ.nɑ.məld/; 2604635 inomised /ˈɪ.nɑ.məst/; 2604742 endemomen /ˈɛnˌdi:.mɑ.mən/ |  |
| 177 | `əʊ l t` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604726 easmolets /ˈɪʒ.məʊlts/; 2606552 noltolon /nəʊlˈtʰɑ.lən/; 2611350 fentiveroltu /fɛnˈtʰi:v.rəʊl.tʰu/ |  |
| 178 | `ɪ ʃ ˈɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605680 fishin /fɪˈʃɪn/; 2607631 lishilsions /lɪˈʃɪl.ʃənz/; 2607657 fishill /fəˈʃɪl/ |  |
| 179 | `ʃ ə d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2608102 rectiod /ˈrɪk.ʃəd/; 2609004 gonorshids /ˈgɑ.nɚ.ʃədz/; 2609789 colimatied /ˈkʰɑ.lə.meɪ.ʃəd/ |  |
| 180 | `ˈɑ l eɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604618 malaisuadersest /ˈmɑ.leɪʒ.wə.dɚz.ɪst/; 2606075 alagral /ˈɑ.leɪ.grəl/; 2610646 holazioing /ˈhɑ.leɪʒˌəʊ.ɪŋ/ |  |
| 181 | `ˈɑ l ɛ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604153 lollelidifens /ˈlɑ.lɪˌlɪ.də.fənz/; 2607370 holleshit /ˈhɑ.lɛˌʃɪt/; 2607846 alecacreding /ˌɑ.lɪˈkʰeɪ.kɚd.ɪŋ/ |  |
| 182 | `ˈəʊ ʒ w` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606202 blosuushes /ˈbləʊʒ.wʊʃ.ɪz/; 2607313 hosuers /ˈhəʊʒ.wɚz/; 2610094 glosuadas /ˈgləʊʒ.wə.dəz/ |  |
| 183 | `ˈɪ f ˈaɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605255 iffine /ˈɪˌfaɪn/; 2607058 deficetion /ˌdɪˈfaɪs.ʃən/; 2607495 bentifibesining /bɪnˌtʰɪˈfaɪb.zən.ɪŋ/ |  |
| 184 | `eɪ d` | 30 (0.15%) | 1 (0.00%) | 21.2 | 2606031 didoomaidimitier /ˈdaɪˌdu.meɪ.dɪ.mə.tʰi:.ɚ/; 2606672 overedorsuange /ˈəʊ.vɚ.eɪ.dɚʒˌweɪndʒ/; 2606945 rastraided /ˈræ.streɪd.əd/ | gradation |
| 185 | `i: t #` | 68 (0.34%) | 3 (0.01%) | 20.4 | 2604255 roscrete /ˈrəʊ.skri:t/; 2604545 curasete /kʰʊˈræ.zi:t/; 2604910 princeting /ˈpʰrɪn.si:t.ɪŋ/ | aesthete; decathlete; gamete |
| 186 | `ɛ r #` | 27 (0.14%) | 1 (0.00%) | 19.1 | 2604327 epyperjair /ˈɛˌpʰaɪ.pɚ.dʒɛr/; 2605186 elsair /ˈɛl.sɛr/; 2605977 oliamere /ˈəʊl.jə.mɛr/ | corsair |
| 187 | `eɪ s` | 44 (0.22%) | 2 (0.01%) | 18.6 | 2604331 ritchautasy /rəˈtʃaʊ.teɪ.si:/; 2604552 cellacella /ˈsɛ.leɪ.sɪ.lə/; 2604559 sentasentias /ˈsɛn.tʰeɪˌsɛn.ʃəz/ | asexual; casein |
| 188 | `ʃ ə t` | 44 (0.22%) | 2 (0.01%) | 18.6 | 2604011 aniciet /æˈnɪ.ʃət/; 2604035 utiate /ˈju.ʃət/; 2604059 paciate /ˈpʰeɪ.ʃət/ | associative; initiative |
| 189 | `# ˈɪ s` | 60 (0.30%) | 3 (0.01%) | 18.0 | 2604424 escrendately /ˈɪ.skrɪn.deɪt.li:/; 2604801 esilodoresses /ˈɪ.sə.lɑ.dərs.ɪz/; 2604805 esticerkes /ˌɪ.stəˈsɚ.kʰəz/ | ischemia; ischemic; isthmus |
| 190 | `l i: n` | 25 (0.13%) | 1 (0.00%) | 17.7 | 2604017 impallenth /ˈaɪmˌpʰæ.li:nθ/; 2604224 alenthed /ˈɑ.li:nθt/; 2605054 esohazophelenth /ˌɪ.səˈheɪ.zə.fɪ.li:nθ/ | cleanliness |
| 191 | `ˈæ ŋ ə` | 25 (0.13%) | 1 (0.00%) | 17.7 | 2606787 vangants /ˈvæŋ.ənts/; 2606884 blagnias /ˈblæŋ.əz/; 2607503 grangun /ˈgræŋ.ən/ | orangutan |
| 192 | `d ˈɪ n` | 92 (0.46%) | 5 (0.02%) | 17.5 | 2604099 dentast /ˈdɪn.təst/; 2604676 dinnergs /ˈdɪ.nɚgz/; 2604824 dendand /ˈdɪn.dənd/ | din; dingy; dinnertime |
| 193 | `w ɚ #` | 24 (0.12%) | 1 (0.00%) | 17.0 | 2604454 vautequorer /vɔˈtʰi:.kwɚ.ɚ/; 2605728 peerinalower /ˌpʰi:ˈrɪ.næ.lə.wɚ/; 2605905 peakeweral /ˌpʰi:ˈkwɚ.əl/ | thundershower |
| 194 | `ɪ l ə` | 24 (0.12%) | 1 (0.00%) | 17.0 | 2604070 delocoffunfib /də.lə.kɔˈfʌn.faɪb/; 2604370 anilachmas /ˈæ.nɪ.lək.məz/; 2604617 elilopic /ˈɪ.lə.lə.pɪk/ | philatelic |
| 195 | `ʒ w` | 89 (0.45%) | 5 (0.02%) | 17.0 | 2604242 ersiwists /ˈɚʒˌwɪsts/; 2604328 cousuan /ˈkʰuʒ.wən/; 2604411 trousuy /ˈtʰruʒ.wi:/ | bourgeois; bourgeoisie; visualization |
| 196 | `eɪ n` | 84 (0.42%) | 5 (0.02%) | 16.0 | 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2604872 unanged /ˈʌ.neɪndʒd/ | boatswain; detainee; maintain |
| 197 | `ɪ ʃ ə` | 22 (0.11%) | 1 (0.00%) | 15.6 | 2604065 ocisicient /ˌɑˈsɪ.zɪ.ʃənt/; 2604273 allelysitia /ˈæ.lə.lə.sɪ.ʃə/; 2604633 pititias /ˈpʰɪ.tə.ʃəz/ | embellishes |
| 198 | `ɚ t ə` | 21 (0.10%) | 1 (0.00%) | 14.9 | 2604779 overpederticed /ˈəʊ.vɚˌpʰɛ.dɚ.təst/; 2606062 alimitertle /ˈɑ.lɪ.mə.tʰɚ.təl/; 2607057 lonoperten /ˈlɑ.nə.pɚ.tʰən/ | comfortably |
| 199 | `ʒ ə l` | 21 (0.10%) | 1 (0.00%) | 14.9 | 2604693 spellisial /spɪˈlɪʒ.əl/; 2606626 jahissial /dʒəˈhɪʒ.əl/; 2606846 recursially /ˈri:.kʰɚʒ.əl.li:/ | ambrosial |
| 200 | `ˈəʊ m b` | 21 (0.10%) | 1 (0.00%) | 14.9 | 2605071 senategangomby /sɪ.neɪ.tə.geɪnˈgəʊm.bi:/; 2605549 rombrons /ˈrəʊm.brənz/; 2606934 rombes /ˈrəʊm.bəz/ | homeboys |
| 201 | `# ˈɪ f` | 34 (0.17%) | 2 (0.01%) | 14.4 | 2605255 iffine /ˈɪˌfaɪn/; 2605531 effrushing /ˈɪ.frəʃ.ɪŋ/; 2605743 ephange /ˈɪ.fəndʒ/ | if; iffy |
| 202 | `t ˈɚ s` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604906 tursts /tʰɚsts/; 2605384 whetercy /ˌwɛˈtʰɚ.si:/; 2607673 baterst /ˌbɔˈtʰɚst/ | terse |
| 203 | `w ɔ` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604756 quarixtiing /kʰwɔˈrɪkˌsti:.ɪŋ/; 2604957 waricebe /wɔˈraɪs.bi:/; 2607341 warspogged /wɔrˈspɔgd/ | quartet |
| 204 | `ˈu n t` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604838 nuntruve /ˈnun.truv/; 2607701 coontors /ˈkʰun.tɚz/; 2607788 pertunetied /pʰɚˈtʃun.ti:d/ | noontime |
| 205 | `eɪ l` | 33 (0.17%) | 2 (0.01%) | 14.0 | 2604120 sondraled /ˈsɑn.dreɪld/; 2605738 ultalionta /ˈʌl.tʰeɪl.jən.tə/; 2605957 humpalstic /ˈhʌm.pʰeɪl.stɪk/ | elitist; nightingale |
| 206 | `ɛ r ə` | 32 (0.16%) | 2 (0.01%) | 13.6 | 2604161 easerracrege /ˈi:.zɪ.rə.kʰɚdʒ/; 2604473 iticentaracegans /ɪ.tʰəˈsɛn.tɪ.rə.si:.gənz/; 2605219 alecerald /əˈli:.sɛ.rəld/ | generalissimo; paranormal |
| 207 | `f ˈɔ #` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2607890 pluffaws /ˈpʰlʌˌfɔz/; 2609433 phawing /ˈfɔ.ɪŋ/; 2609656 phaw /fɔ/ | guffaw |
| 208 | `p eɪ` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2605134 bopanes /ˈbɑ.peɪnz/; 2605656 oympaciast /ˈɔɪm.pʰeɪ.ʃəst/; 2605957 humpalstic /ˈhʌm.pʰeɪl.stɪk/ | exculpate |
| 209 | `r eɪ #` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2605504 dinkenrays /dɪŋˈkʰɛn.reɪz/; 2606493 coray /ˈkʰɔ.reɪ/; 2610589 derays /ˈdɛ.reɪz/ | foray |
| 210 | `t r eɪ` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604510 hectatrate /ˈhɛk.tʰə.treɪt/; 2606142 pentramer /ˈpɛn.tʰreɪm.ɚ/ | prostrate |
| 211 | `ɚ p t` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2605085 fronturpted /ˈfrɑn.tʃɚpt.əd/; 2606109 uncarturpt /ˌʌnˈkʰɑr.tʰɚpt/; 2608360 chiterpted /ˈtʃaɪ.tʰɚpt.ɪd/ | excerpt |
| 212 | `ˈɪ g z` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2605758 bixerd /ˈbɪg.zɚd/; 2605795 exieldity /ˌɪgˈzi:ld.ə.ti:/; 2607501 jigzuncts /ˈdʒɪg.zəŋkts/ | zigzag |
| 213 | `ʃ ə m` | 31 (0.15%) | 2 (0.01%) | 13.1 | 2604034 saptiom /ˈsæp.ʃəm/; 2604580 pensum /ˈpʰɛn.ʃəm/; 2605518 paschamest /ˈpʰæ.ʃəm.ɪst/ | chemise; militiamen |
| 214 | `ə tʃ #` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604171 movach /ˈmʌ.vətʃ/; 2606181 winthach /ˈwɪn.θətʃ/; 2607172 eprich /ˈɪ.prətʃ/ | spinach |
| 215 | `ɛ d #` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604790 oodipleadest /ˈu.də.plɛd.ɪst/; 2605243 showbimpeded /ˈʃəʊ.bɪm.pɛd.ɪd/; 2605346 thesmeading /ˈθi:z.mɛd.ɪŋ/ | forehead |
| 216 | `ɪ r ˈi:` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2605510 eriches /əˈri:tʃ.əz/; 2607860 laderycatived /ˈlæ.dɪˌri:.kʰə.tʰɪvd/; 2608144 flireed /flɪˈri:d/ | bacteriology |
| 217 | `ˈɔ r ˈi:` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2605270 oricommicher /ˌɔˈri:.kʰɑ.mɪtʃ.ɚ/; 2606335 couries /ˌkɔˈri:z/; 2607691 hinorete /hɪˈnɔˌri:t/ | gubernatorial |
| 218 | `ˈɛ n f` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604457 allenften /əˈlɛn.fən/; 2604521 enfakhay /ˈɛn.fə.keɪ/; 2605696 daydenfoinable /ˌdeɪˈdɛn.fɔɪn.ə.bəl/ | tenfold |
| 219 | `aɪ #` | 90 (0.45%) | 7 (0.03%) | 12.6 | 2604026 loilefies /ˈlɔɪ.lə.faɪz/; 2604038 inseyes /ˈɪn.saɪz/; 2604097 botty /ˈbɑ.taɪ/ | ally; bullseye; dehumidify |
| 220 | `ˈɪ ŋ ə` | 29 (0.14%) | 2 (0.01%) | 12.3 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604590 hingapevent /ˈhɪŋ.əˌpʰɛ.vənt/; 2605131 synen /ˈsɪŋ.ən/ | gingham; thingamabob |
| 221 | `p ˈɚ n` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604683 purns /pʰɚnz/; 2605166 pernate /ˈpʰɚ.nət/; 2605695 pernaming /ˈpʰɚˌneɪm.ɪŋ/ | spurn |
| 222 | `r ˈaɪ l` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604089 retriles /ˌrɪˈtʰraɪlz/; 2604704 congrild /ˌkʰɑnˈgraɪld/; 2605017 ancrilbans /ˌæŋˈkʰraɪl.bənz/ | rile |
| 223 | `ˈi: n s` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2606013 steavensaly /stɪˈvi:n.sə.li:/; 2606072 encences /ˈi:nˌsɛns.ɪz/; 2606581 beerecinseral /bə.rɪˈsi:n.sɪ.rəl/ | greenstone |
| 224 | `ˈi: n t` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2606571 rentair /ˈri:n.tɪr/; 2609844 vaginted /væˈgi:nt.əd/; 2614570 dislententinisere /ˌdɪsˈli:nˌtʰɪn.tʰəˌnɪ.sɪr/ | meantime |
| 225 | `s ˈaɪ #` | 28 (0.14%) | 2 (0.01%) | 11.9 | 2604058 cessigher /ˈsɛˌsaɪ.ɚ/; 2604599 vesigh /ˌvɛˈsaɪ/; 2604642 awesigher /ˈɑˌsaɪ.ɚ/ | bonsai; sigh |
| 226 | `ˈɪ n ʃ` | 39 (0.20%) | 3 (0.01%) | 11.8 | 2604292 inshicked /ˈɪn.ʃɪkt/; 2605119 tinciate /ˈtʰɪn.ʃət/; 2605508 entiage /ˈɪn.ʃədʒ/ | insurance; kinship; provincial |
| 227 | `i: d #` | 60 (0.30%) | 5 (0.02%) | 11.5 | 2605147 hagnaneed /ˈhæg.nə.ni:d/; 2605184 ranseeded /ˈræn.si:d.ɪd/; 2605362 olgried /ˈəʊl.gri:d/ | birdied; breastfeed; godspeed |
| 228 | `b ˈɪ n` | 38 (0.19%) | 3 (0.01%) | 11.5 | 2604549 bints /bɪnts/; 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2605598 benspinuex /ˈbɪn.spənˌwɛks/ | bin; binge; rabbinic |
| 229 | `# t ɪ` | 27 (0.14%) | 2 (0.01%) | 11.5 | 2604641 tinholded /tʰɪnˈhəʊld.əd/; 2605011 tillenion /tʰɪˈlɛn.jən/; 2605122 tillanfying /tʰɪˈleɪnˌfaɪ.ɪŋ/ | tympanic; tyrannosaurus |
| 230 | `b ə m` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604349 verbamerer /ˈvɚ.bə.mɚ.ɚ/; 2605014 tubbummy /ˈtʌ.bə.mi:/; 2605028 sabbumed /ˈsæ.bəmd/ | album |
| 231 | `d b ə` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2606076 mismidbles /ˌmɪsˈmɪd.bəlz/; 2606689 reedble /ˈri:d.bəl/; 2608776 fencidbet /ˈfɛn.səd.bət/ | bedbug |
| 232 | `s ˈɪ ʃ` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604744 dexiciate /dɪkˈsɪ.ʃət/; 2607577 sissellive /ˌsɪˈʃɜl.ɪv/; 2610167 seashane /ˌsɪˈʃeɪn/ | transitional |
| 233 | `ˈi: m b` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604148 keymba /ˈkʰi:m.bə/; 2606473 ulkembined /ʌlˈkʰi:m.bənd/; 2608109 vembowns /ˌvi:mˈbaʊnz/ | steamboat |
| 234 | `ˈɛ r ˈəʊ` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2605562 trerocies /ˈtʰrɛˌrəʊ.si:z/; 2606250 punderow /pʰʌnˈdɛˌrəʊ/; 2606760 arrowed /ˈɛˌrəʊd/ | farrow |
| 235 | `n ˈeɪ #` | 26 (0.13%) | 2 (0.01%) | 11.0 | 2604719 smeneigh /smɛˈneɪ/; 2605790 uneighs /ˌjuˈneɪz/; 2605885 neighly /ˈneɪ.li:/ | nay; neigh |
| 236 | `ˈɪ v #` | 68 (0.34%) | 6 (0.03%) | 11.0 | 2604381 dive /dɪv/; 2604428 reprived /ˌrɪˈpʰrɪvd/; 2605153 tives /tʰɪvz/ | associative; forgive; give |
| 237 | `ɛ l` | 78 (0.39%) | 7 (0.03%) | 10.9 | 2604153 lollelidifens /ˈlɑ.lɪˌlɪ.də.fənz/; 2604207 delilee /dɛˈlɪˌli:/; 2604552 cellacella /ˈsɛ.leɪ.sɪ.lə/ | alleluia; marveled; prequel |
| 238 | `eɪ dʒ` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605322 imajilitarsop /ˈɪ.meɪ.dʒə.lə.tɚʒ.əp/; 2605348 overdelftaged /ˈəʊ.vɚˌdɛlf.teɪdʒd/; 2606368 kiplagely /ˈkʰaɪ.pʰleɪdʒ.li:/ | birdcage |
| 239 | `eɪ l #` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604120 sondraled /ˈsɑn.dreɪld/; 2607066 dinuals /ˈdɪn.weɪlz/; 2608348 eumsdrals /ˈjumz.dreɪlz/ | nightingale |
| 240 | `eɪ n t` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2606496 tasiuccaintopa /tʰeɪʒˈʌ.kʰeɪnˌtəʊ.pʰə/; 2611872 scalbantous /ˌskælˈbeɪnt.əs/; 2612421 byphemaints /ˈbaɪ.fə.meɪnts/ | maintain |
| 241 | `h ˈɛ s` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605776 hesil /ˈhɛ.saɪl/; 2606730 hestarks /ˈhɛ.stɚks/; 2607070 hesses /ˈhɛs.ɪz/ | behest |
| 242 | `n dʒ ɪ` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605114 tringid /ˈtʰraɪn.dʒɪd/; 2606507 blonjit /ˈblɑn.dʒət/; 2608715 grungids /ˈgrʌn.dʒədz/ | fungible |
| 243 | `ŋ ˈeɪ` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604532 langacial /læŋˈeɪ.ʃəl/; 2607247 rongeishy /ˈrɑŋˌeɪ.ʃi:/; 2613737 pungalary /ˌpʰʌŋˈeɪl.ɪr.i:/ | martingale |
| 244 | `ˈəʊ m p` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604290 compents /ˈkʰəʊm.pʰɪnts/; 2604700 plompline /ˈpʰləʊm.pʰlən/; 2606776 prompaled /ˈpʰrəʊm.pəld/ | homepage |
| 245 | `h i:` | 25 (0.13%) | 2 (0.01%) | 10.6 | 2606599 merhie /ˈmɚ.hi:/; 2607472 bronmayhi /brənˈmeɪ.hi:/; 2607599 carinticahy /kʰəˈrɪn.taɪˌkʰeɪ.hi:/ | hegemony; hemophiliac |
| 246 | `r ˈæ l` | 25 (0.13%) | 2 (0.01%) | 10.6 | 2604397 brallate /ˌbræˈleɪt/; 2604685 pralvard /ˈpʰræl.vɚd/; 2606439 wralpa /ˈræl.pə/ | heraldic; rally |
| 247 | `əʊ t #` | 25 (0.13%) | 2 (0.01%) | 10.6 | 2604344 masheprote /ˈmæ.ʃə.pʰrəʊt/; 2604494 plispote /ˈpʰlɪ.spəʊt/; 2605238 infoting /ˈɪn.fəʊt.ɪŋ/ | compote; zygote |
| 248 | `ɚ m #` | 45 (0.23%) | 4 (0.02%) | 10.5 | 2604321 ithermer /ˈɪ.ðɚm.ɚ/; 2605371 pretrandarms /ˈpʰrɛ.trən.dɚmz/; 2605607 lanstorm /ˈlæn.stɚm/ | flatworm; hookworm; roundworm |
| 249 | `l eɪ` | 95 (0.47%) | 9 (0.04%) | 10.5 | 2604260 glelaics /ˈglɛ.leɪks/; 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2604552 cellacella /ˈsɛ.leɪ.sɪ.lə/ | deregulate; discombobulate; laypeople |
| 250 | `m eɪ` | 54 (0.27%) | 5 (0.02%) | 10.3 | 2604627 homasify /ˈɑ.meɪ.sə.faɪ/; 2604842 roatmation /ˈrəʊt.meɪ.ʃən/; 2605051 merimaniral /ˈmɛ.rə.meɪˌnɪ.rəl/ | bookmaker; cremate; lovemaking |
| 251 | `n eɪ` | 54 (0.27%) | 5 (0.02%) | 10.3 | 2604727 cunatiates /ˈkʰʌ.neɪ.ʃəts/; 2604872 unanged /ˈʌ.neɪndʒd/; 2605071 senategangomby /sɪ.neɪ.tə.geɪnˈgəʊm.bi:/ | chardonnay; coordinated; hallucinate |
| 252 | `ʒ w ə` | 34 (0.17%) | 3 (0.01%) | 10.3 | 2604328 cousuan /ˈkʰuʒ.wən/; 2604618 malaisuadersest /ˈmɑ.leɪʒ.wə.dɚz.ɪst/; 2606070 aisual /ˈeɪʒ.wəl/ | visualization; visualize; visually |
| 253 | `# ˈi: n` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605936 oenerds /ˈi:.nɚdz/; 2606072 encences /ˈi:nˌsɛns.ɪz/; 2608600 ening /ˈi:n.ɪŋ/ | oenophile |
| 254 | `m eɪ t` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605436 kadmatement /ˈkʰɑd.meɪt.mənt/; 2606962 outbamated /ˈaʊtˌbæ.meɪt.əd/; 2608850 symatfoted /ˈsɪ.meɪt.fəʊt.əd/ | cremate |
| 255 | `n ɪ r` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605967 clineres /ˈkʰlaɪ.nərz/; 2609678 thronirds /ˈθrɔ.nɪrdz/; 2610457 copercutanered /ˈkʰɑ.pʰɚˌkʰʌ.tə.nɪrd/ | nirvana |
| 256 | `z ɛ` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604161 easerracrege /ˈi:.zɪ.rə.kʰɚdʒ/; 2605157 buresenersy /bʊ.rə.zɪˈnɚ.si:/; 2605469 wazesintapeaman /ˈwɑ.zɪˌsɪn.teɪ.pi:.mən/ | representation |
| 257 | `ɑ l ə` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604593 counsoloning /ˈkʰʌn.sɑ.lən.ɪŋ/; 2604706 nolonsent /nɑ.lənˈsɑnt/; 2607616 holidade /hɑ.ləˈdeɪd/ | collocation |
| 258 | `ɑ p #` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2606405 catwop /ˈkʰæ.tʰwəp/; 2606434 cuncoping /ˈkʰʌŋ.əp.ɪŋ/; 2607263 wadalesoping /ˈweɪ.dəˌli:.sɑp.ɪŋ/ | airdrop |
| 259 | `ɛ t #` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604203 entirambates /ˈɛn.taɪ.ræm.bɛts/; 2604876 horelet /ˈhɔ.ri:.lɪt/; 2606695 carmbeted /ˈkʰɑrm.bɛt.əd/ | sextuplet |
| 260 | `ˈɑ ʃ ə` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605458 serocia /sɪˈrɑ.ʃə/; 2606767 surmasha /sɚˈmɑ.ʃə/; 2607610 spaschal /ˈspɑ.ʃəl/ | caution |
| 261 | `ˈəʊ n t` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604093 edontopromerconamose /ɪˈdəʊn.tʰə.prəʊ.mɚ.kəˌnæ.məʊz/; 2605719 outphontinded /ˈaʊtˌfəʊn.taɪnd.ɪd/; 2606696 slonting /ˈsləʊnt.ɪŋ/ | wont |
| 262 | `n d ˈi:` | 23 (0.12%) | 2 (0.01%) | 9.8 | 2604742 endemomen /ˈɛnˌdi:.mɑ.mən/; 2606236 handine /ˈhænˌdi:n/; 2606540 renditing /rənˈdi:t.ɪŋ/ | attendee; endear |
| 263 | `ˈi: n d` | 23 (0.12%) | 2 (0.01%) | 9.8 | 2605528 ecleands /ˈɪˌkʰli:ndz/; 2607097 hallendy /həˈli:n.di:/; 2607985 rendous /ˈri:n.dəs/ | fiend; fiendish |
| 264 | `m p s` | 32 (0.16%) | 3 (0.01%) | 9.7 | 2604103 tempseem /ˈtʰɛmpˌsi:m/; 2604480 sempstant /ˈsɛmp.stənt/; 2605621 impsives /ˈɪmp.saɪvz/ | campsite; dumpster; jumpsuit |
| 265 | `ˈu s t` | 50 (0.25%) | 5 (0.02%) | 9.6 | 2604820 outcoosting /ˈaʊtˌkʰust.ɪŋ/; 2605211 loosted /ˈlust.ɪd/; 2605233 smoosts /smusts/ | acoustic; acoustically; boost |
| 266 | `eɪ k` | 40 (0.20%) | 4 (0.02%) | 9.4 | 2604056 ectaics /ˈɪk.tʰeɪks/; 2604260 glelaics /ˈglɛ.leɪks/; 2604469 overleilastadaken /ˈəʊ.vɚˌlɛ.læˌsteɪ.deɪ.kʰən/ | bookmaker; draconian; lovemaking |
| 267 | `f ɛ` | 31 (0.15%) | 3 (0.01%) | 9.4 | 2604400 fedecine /fɛˈdɛ.si:n/; 2604550 federst /fɛˈdɚst/; 2605054 esohazophelenth /ˌɪ.səˈheɪ.zə.fɪ.li:nθ/ | affectation; defect; manifestation |
| 268 | `eɪ m #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605830 chimflames /ˈkʰaɪm.fleɪmz/; 2606142 pentramer /ˈpɛn.tʰreɪm.ɚ/; 2608246 fonames /ˈfɔ.neɪmz/ | endgame |
| 269 | `h ə #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604529 deverha /ˈdɛ.vɚ.hə/; 2604770 hoadeha /ˈhəʊ.dɪ.hə/; 2605115 psyha /ˈsaɪ.hə/ | piranha |
| 270 | `k t i:` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2608914 sictids /ˈsɪk.ti:dz/; 2611234 scycty /ˈsɪk.tʰi:/; 2611866 groksectilest /grəʊkˈsɛk.ti:l.ɪst/ | benedictine |
| 271 | `l aɪ #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604775 percourlies /pʰɚˈkʰɔr.laɪz/; 2606551 smaglying /ˈsmeɪ.glaɪ.ɪŋ/; 2609367 trollies /ˈtʰrɑ.laɪz/ | ally |
| 272 | `n eɪ #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2608487 dinghannay /ˈdɪŋ.ə.neɪ/; 2609153 llanandinnaying /ˈlɑ.nən.di:.neɪ.ɪŋ/; 2609532 misfonnaying /ˌmɪsˈfɑ.neɪ.ɪŋ/ | chardonnay |
| 273 | `r m b` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2606695 carmbeted /ˈkʰɑrm.bɛt.əd/; 2606923 parmbaf /ˈpʰɑrm.bəf/; 2608125 armbalker /ˈɑrmˌbɔk.ɚ/ | armband |
| 274 | `s ˈʊ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604405 surely /ˈsʊr.li:/; 2605136 sure /sʊr/; 2607004 morsemasushy /mɑr.smeɪˈsʊ.ʃi:/ | soot |
| 275 | `t r ɛ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604239 alantrecondy /ˈɔ.lən.trɛ.kən.di:/; 2604958 feistrend /ˈfaɪ.strɛnd/; 2607911 dislaustreting /ˌdɪsˈlɔ.strɪt.ɪŋ/ | contrary |
| 276 | `ɔ l #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604643 refauling /ˈrɪ.fəl.ɪŋ/; 2607240 gerebauls /ˈdʒɛ.rə.bɔlz/; 2607369 lopholed /ˈləʊ.fɔld/ | menthol |
| 277 | `ɪ v ə` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605311 foadivable /ˈfəʊ.dɪ.və.bəl/; 2605623 resherrediva /ˌrɪ.ʃɛˈrɪ.də.və/; 2608301 ardivil /ˈɚ.dɪ.vəl/ | equivocation |
| 278 | `ˈɚ n t` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605863 burntrashed /ˈbɚn.trɑʃt/; 2608516 turnten /ˈtʰɚn.tən/; 2609745 merntees /ˈmɚnˌti:z/ | turntable |
| 279 | `r eɪ` | 75 (0.38%) | 8 (0.04%) | 9.3 | 2604120 sondraled /ˈsɑn.dreɪld/; 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604510 hectatrate /ˈhɛk.tʰə.treɪt/ | dehydrate; draconian; foray |
| 280 | `ə v #` | 21 (0.10%) | 2 (0.01%) | 9.0 | 2605001 ilgave /ˈaɪl.gəv/; 2609507 tunolive /ˈtʰu.nɑ.ləv/; 2610116 frimpive /ˈfrɪm.pʰəv/ | olive; percussive |
| 281 | `ɪ tʃ #` | 29 (0.14%) | 3 (0.01%) | 8.8 | 2604092 hoticich /ˈhɑ.tʰi:.sɪtʃ/; 2604836 hostricher /ˈhɑ.strɪtʃ.ɚ/; 2605270 oricommicher /ˌɔˈri:.kʰɑ.mɪtʃ.ɚ/ | eldritch; ostrich; sandwich |
| 282 | `h ə` | 104 (0.52%) | 12 (0.06%) | 8.7 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604061 hadideacar /həˈdaɪˌdi:.kɑr/; 2604300 hablants /həˈblænts/ | exhalation; habitual; hallucinate |
| 283 | `# ˈɚ s` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604283 erscay /ˈɚˌskeɪ/; 2605797 ersing /ˈɚs.ɪŋ/; 2607152 ursoring /ˈɚ.sɚ.ɪŋ/ | erstwhile |
| 284 | `d i: n` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604235 codentral /ˈkʰəʊ.di:n.tʰrəl/; 2607718 bedersuadendy /bɪˈdɚʒ.wə.di:n.di:/; 2609083 exildienth /ˈɪg.zɪl.di:nθ/ | widener |
| 285 | `k ˈɛ s` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605947 wankesses /wəŋˈkʰɛs.ɪz/; 2606609 chesda /ˈkʰɛs.də/; 2607792 chesteep /ˈkʰɛˌsti:p/ | orchestral |
| 286 | `l i: t` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604786 dilitude /ˈdaɪ.li:.tud/; 2605062 wacclete /ˈwɑ.kʰli:t/; 2606858 toplete /ˈtʰəʊ.pʰli:t/ | decathlete |
| 287 | `p ˈɔ #` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604368 spawing /ˈspɔ.ɪŋ/; 2606465 pawing /ˈpʰɔ.ɪŋ/; 2607672 popaw /ˈpʰɑˌpɔ/ | paw |
| 288 | `r æ t` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605373 beggratit /ˈbɛ.græ.tɪt/; 2607959 erratum /ˈɛ.rə.təm/; 2609197 hecratal /ˈhɛ.kʰrə.tʰəl/ | rattan |
| 289 | `s b ə` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605819 wrossba /ˈrɔs.bə/; 2607011 bransble /ˈbræns.bəl/; 2608283 liceble /ˈlaɪs.bəl/ | misbegotten |
| 290 | `t ɪ tʃ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607902 ititches /ˈɪ.tɪtʃ.ɪz/; 2608247 foctiches /ˈfɑk.tɪtʃ.əz/; 2611017 doduvectitchly /də.dəˈvɛk.tʰɪtʃ.li:/ | divestiture |
| 291 | `ŋ ə t` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607465 dinghate /ˈdɪŋ.ət/; 2609627 flingate /ˈflɪŋ.ət/; 2609964 pyzinate /ˈpʰɪ.zɪŋ.ət/ | orangutan |
| 292 | `ɔ r ə` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604462 mitorodoming /ˈmɪ.tʰɔ.rə.dəm.ɪŋ/; 2609897 etoramarves /ˈɛ.tɔ.rə.mɚvz/; 2611885 courecopathout /kʰɔ.rə.kʰɑ.pʰəˈðaʊt/ | reforestation |
| 293 | `ə t eɪ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604652 pagitaves /ˈpʰæ.dʒə.tʰeɪvz/; 2606555 kainote /ˈkʰaɪ.nə.teɪ/; 2608849 tilititad /ˈtʰɪ.lə.tə.teɪd/ | palpitate |
| 294 | `ʃ ˈɑ n` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605010 channer /ˈʃɑn.ɚ/; 2607127 reorshon /ˌrɪ.ɚˈʃɑn/; 2608450 lacional /ˌleɪˈʃɑn.əl/ | chanson |
| 295 | `ˈɚ z` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604209 gistars /dʒəˈstɚz/; 2604591 arrs /ɚz/; 2604847 cirsing /ˈsɚz.ɪŋ/ | jersey |
| 296 | `t eɪ` | 78 (0.39%) | 9 (0.04%) | 8.6 | 2604056 ectaics /ˈɪk.tʰeɪks/; 2604331 ritchautasy /rəˈtʃaʊ.teɪ.si:/; 2604559 sentasentias /ˈsɛn.tʰeɪˌsɛn.ʃəz/ | andante; apostate; detainee |
| 297 | `dʒ ə #` | 20 (0.10%) | 2 (0.01%) | 8.5 | 2604814 jeonodas /ˈdʒɛ.nɑ.dʒəz/; 2605540 oujah /ˈu.dʒə/; 2608869 palgias /ˈpʰɑ.dʒəz/ | ninja; nostalgia |
| 298 | `t i: l` | 20 (0.10%) | 2 (0.01%) | 8.5 | 2606965 ovephetild /ˈʌ.və.fɛ.tʰi:ld/; 2609623 utealds /ˈʌ.ti:ldz/; 2611342 thasuatelding /ˈθeɪʒ.wə.ti:ld.ɪŋ/ | multilayered; multilingual |
| 299 | `ɚ θ` | 20 (0.10%) | 2 (0.01%) | 8.5 | 2605666 aporthmesses /ˈeɪ.pʰɚθˌmɛs.əz/; 2608084 radorthity /ˌræˈdɚθ.ɪ.ti:/; 2608956 inadorsireth /ɪˌneɪˈdɚʒ.ɚθ/ | afterthought; neanderthal |
| 300 | `b ɛ` | 28 (0.14%) | 3 (0.01%) | 8.5 | 2604203 entirambates /ˈɛn.taɪ.ræm.bɛts/; 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2605235 berrovon /bɛˈrəʊ.vən/ | benzene; ibex; quantifiable |
| 301 | `əʊ n #` | 36 (0.18%) | 4 (0.02%) | 8.5 | 2604252 sleroning /ˈslɛ.rəʊn.ɪŋ/; 2604577 bantronly /ˈbæn.trəʊn.li:/; 2605684 clismons /ˈkʰlaɪz.məʊnz/ | brimstone; cellphone; ketone |
| 302 | `eɪ n #` | 27 (0.14%) | 3 (0.01%) | 8.2 | 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2605134 bopanes /ˈbɑ.peɪnz/; 2605532 hotlaned /ˈhɑt.leɪnd/ | boatswain; octane; ptomaine |
| 303 | `l ə l` | 27 (0.14%) | 3 (0.01%) | 8.2 | 2604273 allelysitia /ˈæ.lə.lə.sɪ.ʃə/; 2605648 alliluffawing /ˈæ.lə.lə.fɔ.ɪŋ/; 2606567 pololats /ˌpʰɑ.ləˈlæts/ | celluloid; hallelujah; milliliter |
| 304 | `f aɪ` | 74 (0.37%) | 9 (0.04%) | 8.2 | 2604025 nophiling /ˈnɑ.faɪl.ɪŋ/; 2604026 loilefies /ˈlɔɪ.lə.faɪz/; 2604070 delocoffunfib /də.lə.kɔˈfʌn.faɪb/ | crossfire; dehumidify; emulsify |
| 305 | `k eɪ` | 74 (0.37%) | 9 (0.04%) | 8.2 | 2604341 acacials /ˈeɪ.keɪ.ʃəlz/; 2604517 elemmincation /ɪ.lɛˈmɪŋ.kʰeɪ.ʃən/; 2604521 enfakhay /ˈɛn.fə.keɪ/ | birdcage; casein; chaotic |
| 306 | `m ɛ r` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2604066 stegenemeroy /ˈsti:.dʒə.ni:.mɪ.rɔɪ/; 2604567 autermereped /ˈɔ.tɚ.mɪ.rɪpt/; 2605383 merillies /mɪˈrɪ.li:z/ | americium; meritocracy |
| 307 | `s ɛ r` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2605186 elsair /ˈɛl.sɛr/; 2605219 alecerald /əˈli:.sɛ.rəld/; 2605858 cereed /sɪˈri:d/ | corsair; serology |
| 308 | `ʒ i:` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2604699 furgy /ˈfɚʒ.i:/; 2605154 matempregied /ˈmæ.tʰɛm.pʰɚʒ.i:d/; 2606217 blusiy /ˈbluʒ.i:/ | adagio; nauseating |
| 309 | `ɚ s #` | 50 (0.25%) | 6 (0.03%) | 8.1 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604064 mutners /ˈmʌt.nɚs/; 2604728 rexcersed /ˈrɛk.sɚst/ | commerce; converse; gamekeepers |
| 310 | `# h æ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2607130 hamnalfind /hæmˈneɪl.faɪnd/; 2608033 hancemi /hənˈsɪ.mi:/; 2608111 halfurthpa /hæˈfɚθ.pʰə/ | haphazard |
| 311 | `# w ə` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605947 wankesses /wəŋˈkʰɛs.ɪz/; 2607237 wanvill /wənˈvɪl/; 2608001 warill /wəˈrɪl/ | wapiti |
| 312 | `b ˈɪ ŋ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2607458 binks /bɪŋks/; 2608202 tabinging /ˌtʰæˈbɪŋ.ɪŋ/; 2611681 aubing /ˌɔˈbɪŋ/ | bingo |
| 313 | `d ɔ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604801 esilodoresses /ˈɪ.sə.lɑ.dərs.ɪz/; 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2606088 bedosspacter /ˈbɪ.dɔ.spəkt.ɚ/ | pompadour |
| 314 | `f t ə` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606771 hideftains /ˌhɪˈdi:f.tənz/; 2606906 epleafta /ɪˈpʰli:f.tʰə/; 2607724 derfetalless /ˈdɚf.təl.ləs/ | chieftain |
| 315 | `k ˈɑ ʃ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2608903 ticosh /tʰɪˈkʰɑʃ/; 2609063 orcosh /ˈɔrˌkʰɑʃ/; 2609780 cautialing /ˈkʰɑ.ʃəl.ɪŋ/ | caution |
| 316 | `k ˈʌ k` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605529 cucalled /ˈkʰʌˌkʰɔld/; 2606032 enicucken /ˈɛ.nɪˌkʰʌ.kən/; 2609362 cucay /ˌkʰʌˈkʰeɪ/ | cuckoo |
| 317 | `l i: k` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2607186 axpliked /ˈæk.spli:kt/; 2607791 shanliked /ˈʃæn.li:kt/; 2610331 quocolikest /ˈkʰwɔ.kʰli:k.ɪst/ | mollycoddle |
| 318 | `m p ɪ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604290 compents /ˈkʰəʊm.pʰɪnts/; 2604556 tymondempage /tʰəˈmɑn.dɪm.pʰɪdʒ/; 2604592 bimpeld /ˈbaɪm.pɪld/ | impish |
| 319 | `m ɪ r` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605354 pamyrimpolate /pʰə.məˌrɪm.pɑˈleɪt/; 2609108 permerybring /ˈpʰɚ.mə.ri:.brɪŋ/; 2609612 myraniven /mɪˈræ.ni:.vən/ | cashmere |
| 320 | `n d eɪ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604265 slandates /ˈsleɪn.deɪts/; 2604424 escrendately /ˈɪ.skrɪn.deɪt.li:/; 2611404 dendasion /ˈdɪn.deɪʒ.ən/ | sundae |
| 321 | `n ɚ s` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604064 mutners /ˈmʌt.nɚs/; 2605308 snersirs /snɚˈsɚz/; 2606666 pannersetards /ˈpʰæ.nɚ.si:.tɚdz/ | cornerstone |
| 322 | `p s ˈi:` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604103 tempseem /ˈtʰɛmpˌsi:m/; 2605794 mulpseer /ˈmʌlpˌsi:r/; 2607756 copsields /ˌkʰɑpˈsi:ldz/ | rapeseed |
| 323 | `t ˈɚ l` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605627 iterlings /ɪˈtʰɚ.lɪŋz/; 2606060 reterlules /rɪˈtɚl.julz/; 2606860 terlocks /ˈtʰɚˌlɑks/ | sterling |
| 324 | `w ɔ r` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604756 quarixtiing /kʰwɔˈrɪkˌsti:.ɪŋ/; 2604957 waricebe /wɔˈraɪs.bi:/; 2607341 warspogged /wɔrˈspɔgd/ | quartet |
| 325 | `ə n j` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605403 atranuetest /ˈeɪ.tʰrən.jut.ɪst/; 2605746 tarklenirel /ˈtʰɑr.kʰlən.jɚl/; 2608460 horsalanyaintive /ˌhɔr.sɑ.lənˈjeɪnt.ɪv/ | unusual |
| 326 | `ɪ f #` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604493 hallipiff /ˈhæ.li:.pəf/; 2604977 alatiff /ˈæ.lə.tɪf/; 2608257 killenniff /kʰəˈlɛ.nəf/ | handkerchief |
| 327 | `ˈæ l ˈi:` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2609282 balleverile /ˌbæˈli:.vɪ.rəl/; 2610818 mallete /ˈmæˌli:t/; 2611883 falique /ˈfæˌli:k/ | allegiances |
| 328 | `ˈæ n ˈi:` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605190 kranee /ˈkʰræˌni:/; 2605566 scraneve /ˈskræˌni:v/; 2606402 annead /ˈæˌni:d/ | ranee |
| 329 | `ˈɛ r eɪ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2610589 derays /ˈdɛ.reɪz/; 2610852 peseraying /ˌpʰɪˈzɛ.reɪ.ɪŋ/; 2613202 echormarrating /ˈɛ.kʰɚˌmɛ.reɪt.ɪŋ/ | narrator |
| 330 | `eɪ #` | 117 (0.58%) | 15 (0.07%) | 7.9 | 2604028 siphe /ˈsaɪ.feɪ/; 2604521 enfakhay /ˈɛn.fə.keɪ/; 2605092 advymportangay /ˈæd.vi:mˌpʰɔr.təŋ.geɪ/ | andante; cachet; chardonnay |
| 331 | `# ˈɛ t` | 26 (0.13%) | 3 (0.01%) | 7.9 | 2604001 etasimal /ˌɛˈtʰeɪʒ.məl/; 2605139 etantly /ˈɛ.tʰənt.li:/; 2605645 etibe /ˈɛˌtʰaɪb/ | etiquette; etymological; etymology |
| 332 | `n aɪ` | 26 (0.13%) | 3 (0.01%) | 7.9 | 2604585 lenegninic /lɛˈni:g.naɪ.nɪk/; 2604615 nidope /naɪˈdəʊp/; 2604629 nyrarandon /naɪˈrɛ.rən.dən/ | dehumanize; nitration; penile |
| 333 | `d aʊ` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604123 pradauls /ˈpʰreɪ.daʊlz/; 2606281 attrilledows /ə.tʰrɪˈlɛ.daʊz/; 2607471 hymederldout /ˈhaɪ.mɛ.dɚl.daʊt/ | downbeat; downwind |
| 334 | `k ˈɪ s` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2605876 chisk /kʰɪsk/; 2606035 chispol /ˈkʰɪˌspɔl/; 2606562 chiscrum /ˈkʰɪ.skrəm/ | anarchist; kiss |
| 335 | `l ɛ r` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604177 flairetes /flɛˈri:ts/; 2604631 lerainfisting /lɛˈreɪn.fɪst.ɪŋ/; 2605599 bleroided /blɛˈrɔɪd.əd/ | clairvoyance; clairvoyant |
| 336 | `t ɪ r` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604806 ethempetere /ˌɛˈθi:m.pʰə.tɪr/; 2606571 rentair /ˈri:n.tɪr/; 2607160 settering /ˈsɛ.tɪr.ɪŋ/ | bacteriology; tyrannosaurus |
| 337 | `t ˈi: s` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604371 teastrim /ˈtʰi:.straɪm/; 2605094 teast /tʰi:st/; 2605495 steaster /ˈsti:st.ɚ/ | amniocentesis; teaspoon |
| 338 | `ə g #` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604478 contrug /ˈkʰɑn.trəg/; 2605000 talortug /tʰæˈlɚ.təg/; 2605585 airemug /ˈɛ.ri:.məg/ | bedbug; stinkbug |
| 339 | `ˈəʊ l j` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604019 polyees /ˈpʰəʊl.ji:z/; 2604536 oliets /ˈəʊl.jəts/; 2604797 lemoalud /ləˈməʊl.jud/ | imbroglio; magnolia |
| 340 | `æ f` | 25 (0.13%) | 3 (0.01%) | 7.6 | 2605065 caffeittos /kʰæˈfɪˌtʰəʊz/; 2605223 affirish /æˈfɪ.rɪʃ/; 2605351 afote /æˈfəʊt/ | caffeine; decaf; tomography |
| 341 | `ɔɪ #` | 25 (0.13%) | 3 (0.01%) | 7.6 | 2604066 stegenemeroy /ˈsti:.dʒə.ni:.mɪ.rɔɪ/; 2604609 mackoyment /ˈmæ.kʰɔɪ.mənt/; 2606207 usurpoy /ˈju.sɚ.pɔɪ/ | envoy; killjoy; viceroy |
| 342 | `p ə #` | 32 (0.16%) | 4 (0.02%) | 7.5 | 2604068 snegupa /snɪgˈju.pʰə/; 2606439 wralpa /ˈræl.pə/; 2606496 tasiuccaintopa /tʰeɪʒˈʌ.kʰeɪnˌtəʊ.pʰə/ | dopa; kappa; poppa |
| 343 | `ʃ i: #` | 108 (0.54%) | 15 (0.07%) | 7.3 | 2604020 suplashy /ˌsuˈpʰleɪ.ʃi:/; 2604484 trashy /ˈtʰreɪ.ʃi:/; 2604793 beishied /ˈbeɪ.ʃi:d/ | ashy; bushy; cushy |
| 344 | `# ˈɪ t` | 52 (0.26%) | 7 (0.03%) | 7.3 | 2604000 etestress /ˈɪˌtʰɛ.strɪs/; 2604221 etound /ˌɪˈtʰaʊnd/; 2604645 itwosted /ˈɪ.tust.ɪd/ | interpolate; interpolation; it |
| 345 | `b ɔ` | 31 (0.15%) | 4 (0.02%) | 7.3 | 2605409 whinomebawing /wɪ.nəˈmɛ.bɔ.ɪŋ/; 2605635 mamboring /ˈmæm.bɔr.ɪŋ/; 2607240 gerebauls /ˈdʒɛ.rə.bɔlz/ | ballgame; bordello; cyborg |
| 346 | `d ˈɪ m` | 24 (0.12%) | 3 (0.01%) | 7.3 | 2605637 demorts /ˈdɪ.mɚts/; 2605804 dimistism /ˈdɪ.məst.ɪz.əm/; 2606264 demper /ˈdɪm.pʰɚ/ | dim; diminution; dimple |
| 347 | `tʃ ə #` | 24 (0.12%) | 3 (0.01%) | 7.3 | 2604606 smatcha /ˈsmæ.tʃə/; 2604986 dacha /ˈdɑ.tʃə/; 2606967 brosthas /ˈbrəʊs.tʃəz/ | betcha; dacha; gotcha |
| 348 | `ɚ b #` | 24 (0.12%) | 3 (0.01%) | 7.3 | 2604266 cipherbing /ˈsaɪ.fɚb.ɪŋ/; 2604435 priftwurb /ˈpʰraɪf.tʰwɚb/; 2605956 barewerb /ˈbɑr.wɚb/ | adverb; proverb; suburb |
| 349 | `# b ɛ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605235 berrovon /bɛˈrəʊ.vən/; 2605569 barieving /bɛˈri:v.ɪŋ/; 2607495 bentifibesining /bɪnˌtʰɪˈfaɪb.zən.ɪŋ/ | benzene |
| 350 | `# ˈaɪ t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2609306 itenelly /ˈaɪ.tə.nɪ.li:/; 2610514 iting /ˈaɪt.ɪŋ/; 2610865 iteasted /ˈaɪˌtʰi:st.ɪd/ | item |
| 351 | `aɪ p #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606976 onotipes /ˈɔ.nə.tʰaɪps/; 2608613 creefipe /ˈkʰri:.faɪp/; 2610959 unfipes /ˈʌn.faɪps/ | hornpipe |
| 352 | `d i: t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604259 edietas /ˈɪ.di:.təs/; 2610042 wiquedietist /ˈwɪ.kwə.di:t.əst/; 2613693 siturdietipping /sɪ.tʃɚ.di:ˈtʰɪp.ɪŋ/ | detractor |
| 353 | `eɪ dʒ #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605348 overdelftaged /ˈəʊ.vɚˌdɛlf.teɪdʒd/; 2606368 kiplagely /ˈkʰaɪ.pʰleɪdʒ.li:/; 2608495 cognaging /ˈkʰəʊ.neɪdʒ.ɪŋ/ | birdcage |
| 354 | `h ˈæ t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606114 hatty /ˈhæ.ti:/; 2607185 hatige /ˈhæ.tɪdʒ/; 2607638 hatill /ˈhæˌtʰɪl/ | hat |
| 355 | `i: m #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2608459 bastreceme /bəˈstrɛ.si:m/; 2609114 lowproteme /ˈləʊ.prə.ti:m/; 2611616 ovaltinachiem /ˈʌ.veɪl.tʰə.nə.tʃi:m/ | phoneme |
| 356 | `m ˈɑ p` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605998 mopincialer /ˈmɑ.pʰɪn.ʃəl.ɚ/; 2607991 moplenths /ˈmɑ.pli:nθs/; 2610206 amemopet /ə.mɪˈmɑ.pʰət/ | mop |
| 357 | `p ɛ r` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604234 eperisan /ˈɛ.pɛ.rɪ.zən/; 2607429 paracigours /pʰɛ.rəˈsɪg.jɔrz/; 2614838 parolot /pʰɛˈrɔ.lət/ | paranormal |
| 358 | `p ˈɪ v` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606251 spives /spɪvz/; 2608469 soppave /ˌsɑˈpʰɪv/; 2608491 pompiving /pʰəmˈpʰɪˌvɪŋ/ | pivot |
| 359 | `r m p` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606055 carmplosting /ˈkʰɑrm.pləʊst.ɪŋ/; 2607073 marmperts /ˈmɑrm.pʰɚts/; 2609236 carmpetize /ˈkʰɑrmˌpʰi:t.aɪz/ | armpit |
| 360 | `s t eɪ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2613576 destasodivan /ˈdɪ.steɪ.sɔ.dɪ.vən/; 2616060 etistages /ɛˈtɪ.steɪdʒ.ɪz/; 2616627 hildstasts /ˈhaɪld.steɪsts/ | apostate |
| 361 | `s ˈi: tʃ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606348 bornseeches /ˈbɔrnˌsi:tʃ.əz/; 2610454 conseech /kʰənˈsi:tʃ/; 2611081 seech /si:tʃ/ | beseech |
| 362 | `s ˈɚ m` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605125 surmbaing /ˈsɚm.bə.ɪŋ/; 2608396 esurmotin /ˌɪˈsɚ.mɔ.tɪn/; 2608782 desurmby /dəˈsɚm.bi:/ | sermon |
| 363 | `v ɚ k` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605838 coutavorke /ˈkʰaʊˌtʰeɪ.vɚ.kə/; 2606427 devarked /ˈdi:.vɚkt/; 2607102 subtivarker /sʌˈtʰaɪ.vɚk.ɚ/ | hovercraft |
| 364 | `w ɪ k` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2610192 evewics /ˈɑv.wɪks/; 2611546 monalgagookwic /ˈmʌˌnæl.gəgˌjʊ.kʰwɪk/; 2612859 decarmivewickian /dɪˌkʰɑrˌmi:vˈwɪk.i:.ən/ | quixotic |
| 365 | `z ɚ t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2609684 streserting /ˈstrɪ.zɚt.ɪŋ/; 2611133 dureserts /ˈdʊˌrɛ.zɚts/; 2611891 zirtick /zɚˈtʰɪk/ | desert |
| 366 | `ɛ r ˈeɪ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604631 lerainfisting /lɛˈreɪn.fɪst.ɪŋ/; 2606902 prairays /pʰrɛˈreɪz/; 2608242 arrased /ɪˈreɪst/ | narration |
| 367 | `ˈaɪ f t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604433 vifetida /ˈvaɪf.tɪ.də/; 2604435 priftwurb /ˈpʰraɪf.tʰwɚb/; 2609672 diftonnyld /ˈdaɪf.tʰɑ.ni:ld/ | lifetime |
| 368 | `ˈɔ r ˈæ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2608992 assorahal /ˌæˌsɔˈræ.əl/; 2610351 poranting /ˈpʰɔˌrænt.ɪŋ/; 2610360 froracks /ˈfrɔˌræks/ | borax |
| 369 | `ˈɚ ʒ` | 85 (0.42%) | 12 (0.06%) | 7.1 | 2604242 ersiwists /ˈɚʒˌwɪsts/; 2604579 mypersia /məˈpʰɚʒ.ə/; 2604699 furgy /ˈfɚʒ.i:/ | aspersion; aversion; conversion |
| 370 | `t ɑ` | 37 (0.18%) | 5 (0.02%) | 7.1 | 2604312 detolingible /ˈdɪ.tʰɑˌlɪn.dʒə.bəl/; 2604438 guntoctenttion /ˌgʌn.tɑkˈtʰɛnt.ʃən/; 2604965 cacintaca /kʰəˈsɪn.tɑ.kʰə/ | costar; futon; krypton |
| 371 | `p ɛ` | 64 (0.32%) | 9 (0.04%) | 7.1 | 2604134 pebbenned /pʰɪˈbɛnd/; 2604234 eperisan /ˈɛ.pɛ.rɪ.zən/; 2604390 apemaniserble /ˈeɪ.pɛ.mə.nə.zɚ.bəl/ | expectation; paranormal; pecuniary |
| 372 | `k ˈɛ n` | 30 (0.15%) | 4 (0.02%) | 7.1 | 2605504 dinkenrays /dɪŋˈkʰɛn.reɪz/; 2605793 skennet /ˈskɛ.nɪt/; 2608017 kend /kʰɛnd/ | bookend; ken; kennel |
| 373 | `n æ` | 30 (0.15%) | 4 (0.02%) | 7.1 | 2604036 slenadorffed /ˈslɛ.nə.dɚft/; 2604431 fornanatum /ˈfɔr.nə.næ.təm/; 2605728 peerinalower /ˌpʰi:ˈrɪ.næ.lə.wɚ/ | gonad; monad; unambiguous |
| 374 | `s ˈi: l` | 30 (0.15%) | 4 (0.02%) | 7.1 | 2604636 sealed /si:ld/; 2606811 maceilds /məˈsi:ldz/; 2606857 sealstarks /ˈsi:l.stɚks/ | ceiling; conceal; seal |
| 375 | `v eɪ` | 30 (0.15%) | 4 (0.02%) | 7.1 | 2606341 rescavayed /ˌrɪˈskɑ.veɪd/; 2606343 merhevated /mɚˈhɪ.veɪt.ɪd/; 2607670 siveaes /ˈsɪ.veɪz/ | motivator; ovate; vacation |
| 376 | `d ɚ t` | 23 (0.12%) | 3 (0.01%) | 7.0 | 2604749 amaidertic /æˈmeɪ.dɚ.tɪk/; 2604779 overpederticed /ˈəʊ.vɚˌpʰɛ.dɚ.təst/; 2605328 vandertal /ˌvɑnˈdɚt.əl/ | undertake; undertone; undertow |
| 377 | `b ə #` | 49 (0.24%) | 7 (0.03%) | 6.9 | 2604148 keymba /ˈkʰi:m.bə/; 2604211 lurturpambas /ˈlɚ.tʃu.pʰæm.bəz/; 2604285 contimuba /ˈkɑn.tɪ.mə.bə/ | amoeba; jojoba; mamba |
| 378 | `# ɪ t` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2604473 iticentaracegans /ɪ.tʰəˈsɛn.tɪ.rə.si:.gənz/; 2605627 iterlings /ɪˈtʰɚ.lɪŋz/; 2606500 yttroke /ɪˈtʰrəʊk/ | eternal; eternity |
| 379 | `b ˈeɪ n` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605013 bange /beɪndʒ/; 2605158 bainifive /ˈbeɪ.nə.faɪv/; 2606373 baint /beɪnt/ | bane; urbane |
| 380 | `k ˈɛ t` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2606025 kettaws /ˈkʰɛˌtɔz/; 2606301 ketted /ˈkʰɛt.ɪd/; 2607519 kettum /ˈkɛ.tʰəm/ | diskette; kettle |
| 381 | `l eɪ #` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605410 saunflay /ˈsɔn.fleɪ/; 2611279 earlays /ˈɚ.leɪz/; 2612425 talayed /ˈtʰæ.leɪd/ | parlay; tabbouleh |
| 382 | `p ˈɚ ʒ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2604579 mypersia /məˈpʰɚʒ.ə/; 2608082 maypersion /meɪˈpʰɚʒ.ən/; 2609077 ripomporsuest /rə.pʰəmˈpʰɚʒ.wəst/ | aspersion; dispersion |
| 383 | `s eɪ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605538 rexanges /ˈrɛk.seɪndʒ.ɪz/; 2607999 seishall /seɪˈʃæl/; 2609156 stresayed /ˈstrɛ.seɪd/ | daresay; ponce |
| 384 | `t eɪ n` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605670 mitaned /ˈmɪ.teɪnd/; 2611083 detaingy /ˈdɪ.teɪn.gi:/; 2611090 cytains /ˈsaɪ.tʰeɪnz/ | detainee; octane |
| 385 | `t ˈɪ v` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605153 tives /tʰɪvz/; 2605807 remitiver /ˌrɪ.məˈtʰɪ.vɚ/; 2606744 berctives /bɚkˈtʰɪvz/ | associative; insectivorous |
| 386 | `ɛ r ˈi:` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2604177 flairetes /flɛˈri:ts/; 2605015 airymorts /ɛˈri:.mɚts/; 2605569 barieving /bɛˈri:v.ɪŋ/ | library; margaritas |
| 387 | `æ t` | 68 (0.34%) | 10 (0.05%) | 6.8 | 2604172 antapist /əˈtʰeɪ.pəst/; 2604287 impateal /ˌɪm.pʰəˈtʰi:l/; 2604431 fornanatum /ˈfɔr.nə.næ.təm/ | antimatter; atlases; combat |
| 388 | `ɚ t #` | 93 (0.47%) | 14 (0.07%) | 6.7 | 2604032 garbert /ˈgɑr.bɚt/; 2604067 bedumperts /ˌbɪˈdʌm.pʰɚts/; 2604188 deptalert /ˈdɛp.tə.lɚt/ | advert; comfort; concert |
| 389 | `ˈi: l d` | 116 (0.58%) | 18 (0.09%) | 6.6 | 2604027 hadield /ˈhæˌdi:ld/; 2604042 outhelded /ˈaʊtˌhi:ld.əd/; 2604450 dhabield /ˌdɑˈbi:ld/ | afield; airfield; backfield |
| 390 | `v ɛ` | 34 (0.17%) | 5 (0.02%) | 6.5 | 2605108 povetano /ˈpʰəʊ.vɪ.tə.nəʊ/; 2605536 ponovesses /ˈpʰɑ.nə.vɛs.əz/; 2606014 venalgies /vɛˈneɪl.gi:z/ | marveled; variability; vendetta |
| 391 | `b ʊ` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604380 gorabbabud /gɔˈræ.bə.bʊd/; 2604584 greebookment /ˈgri:.bʊk.mənt/; 2605157 buresenersy /bʊ.rə.zɪˈnɚ.si:/ | bourgeois; playbook |
| 392 | `k t ˈi:` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2606269 bactiltone /ˈbækˌtʰi:l.təʊn/; 2608181 ractine /ˈrækˌtʰi:n/; 2608569 pockteel /ˌpʰɑkˈtʰi:l/ | abductee; inductee |
| 393 | `t ɛ r` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604156 terrecess /tʰɪˈrɪ.sɪs/; 2604473 iticentaracegans /ɪ.tʰəˈsɛn.tɪ.rə.si:.gənz/; 2604875 terbisser /tʰɛrˈbɪs.ɚ/ | interrogatory; voluntary |
| 394 | `i: d` | 95 (0.47%) | 15 (0.07%) | 6.4 | 2604587 anedicet /ˈæ.ni:ˌdi:.ʃət/; 2605147 hagnaneed /ˈhæg.nə.ni:d/; 2605184 ranseeded /ˈræn.si:d.ɪd/ | antidepressant; bandleader; birdied |
| 395 | `i: l` | 92 (0.46%) | 15 (0.07%) | 6.2 | 2604843 overescenogiels /ˈəʊ.vɚˌɛ.sə.nə.dʒi:lz/; 2604876 horelet /ˈhɔ.ri:.lɪt/; 2605419 lamissaralded /læ.məˈsɛ.ri:ld.ɪd/ | berrylike; dixieland; fairyland |
| 396 | `l ɛ` | 80 (0.40%) | 13 (0.06%) | 6.2 | 2604076 applexes /ˈæ.pʰlɛks.ɪz/; 2604153 lollelidifens /ˈlɑ.lɪˌlɪ.də.fənz/; 2604177 flairetes /flɛˈri:ts/ | alleluia; clairvoyance; clairvoyant |
| 397 | `aɪ d #` | 26 (0.13%) | 4 (0.02%) | 6.1 | 2604778 elides /ˈi:.laɪdz/; 2604827 erfiding /ˈɚ.faɪd.ɪŋ/; 2605960 rarides /ˈræ.raɪdz/ | chloride; hydroxide; monoxide |
| 398 | `eɪ m` | 20 (0.10%) | 3 (0.01%) | 6.1 | 2605056 bychampingal /ˌbaɪ.keɪmˈpʰɪŋ.əl/; 2605830 chimflames /ˈkʰaɪm.fleɪmz/; 2606142 pentramer /ˈpɛn.tʰreɪm.ɚ/ | amen; amoral; endgame |
| 399 | `# ˈɑ t` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2605292 autanogic /ˈɑˌtʰeɪ.nə.dʒɪk/; 2605798 otterces /ˈɑ.tʰɚs.əz/; 2606830 ottavoy /ˈɑ.təˌvɔɪ/ | otter; ottoman |
| 400 | `aʊ t` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2605118 romaloutly /ˈrəʊ.mə.laʊt.li:/; 2607471 hymederldout /ˈhaɪ.mɛ.dɚl.daʊt/; 2608112 kowtrosa /kʰaʊˈtʰrəʊ.sə/ | outlandish; shootout |
