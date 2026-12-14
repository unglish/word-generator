# Sound sequence report

- **Generator.** `generateWord({ seed })` at revision `75bdfcd133a06b417177fa62aaef2735247ebb62`, English's default config.
- **Sample.** The lexical roots of 20000 words, seeds 2604000 to 2623999.
- **Dictionary.** The 20848 roots of the aligned corpus, SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090`, one vote each. The fitted writer tables were fitted from the same corpus.
- **Syllables.** Both sides are split again by one parser: a consonant run between two vowels gives the next syllable its longest tail that starts at least 3 dictionary roots. It keeps the corpus's split in 20848 of 20848 dictionary roots and the generator's in 20000 of 20000 sample roots.
- **Sequences.** Two or three symbols in a row, a symbol being a phoneme id or the root's edge `#`. Only sequences that touch the edge or cross a syllable or slot boundary count. `ˈ` marks a vowel with primary or secondary stress; a vowel without it is unstressed. Each side counts the roots that hold a sequence, once per root.
- **Ranking.** Sequences in at least 10 sample roots, by ratio: the sample's share of roots over the dictionary's, each count plus 0.5, so a sequence the dictionary lacks ranks by its own count. Ties go to the larger count, then the sequence.
- **Vowels the dictionary lacks.** `ʌ` (218 sample roots), `ˈɜ` (10 sample roots), `ɜ` (8 sample roots). No dictionary root has these, so a sequence with one ranks on that alone; the table marks it °. Check whether the two sides write one sound two ways before reading those rows.
- **Use.** A guide for review packets, not a gate.

## Top 400 of 3484 sequences

| Rank | Sequence | Generated roots | Dictionary roots | Ratio | Generated examples | Dictionary examples |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | `# ˈɪ k` | 69 (0.34%) | 0 (0.00%) | 144.9 | 2604038 ecallies /ˈɪˌkʰli:z/; 2604056 ectaics /ˈɪk.tʰeɪks/; 2604104 overecode /ˈəʊ.vɚˌɪˌkʰəʊd/ |  |
| 2 | `eɪ ʃ` | 47 (0.23%) | 0 (0.00%) | 99.0 | 2604341 acacials /ˈeɪ.keɪ.ʃəlz/; 2604517 elemmincation /ɪ.lɛˈmɪŋ.kʰeɪ.ʃən/; 2604727 cunatiates /ˈkʰʌ.neɪ.ʃəts/ |  |
| 3 | `i: l d` | 44 (0.22%) | 0 (0.00%) | 92.8 | 2605419 lamissaralded /læ.məˈsɛ.ri:ld.ɪd/; 2605781 edealds /ˈɛ.di:ldz/; 2606119 prepealdly /ˈpʰrɛ.pi:ld.li:/ |  |
| 4 | `ɔ #` | 40 (0.20%) | 0 (0.00%) | 84.4 | 2605648 alliluffawing /ˈæ.lə.lə.fɔ.ɪŋ/; 2605747 leathebraws /ˈlɛ.ðə.brəz/; 2605944 sulirawed /ˈsʌ.lɪ.rɔd/ |  |
| 5 | `eɪ ʃ ə` | 37 (0.18%) | 0 (0.00%) | 78.2 | 2604341 acacials /ˈeɪ.keɪ.ʃəlz/; 2604517 elemmincation /ɪ.lɛˈmɪŋ.kʰeɪ.ʃən/; 2604727 cunatiates /ˈkʰʌ.neɪ.ʃəts/ |  |
| 6 | `ɚ dʒ #` | 37 (0.18%) | 0 (0.00%) | 78.2 | 2604004 epreged /ˈɛ.pɚdʒd/; 2604161 easerracrege /ˈi:.zɪ.rə.kʰɚdʒ/; 2604392 excerging /ˈɪk.sɚdʒ.ɪŋ/ |  |
| 7 | `k ʌ` ° | 33 (0.17%) | 0 (0.00%) | 69.8 | 2604238 cockuffule /ˈkʰɑ.kə.fʊl/; 2604877 incovaporohect /ˌɪn.kəˈveɪˌpʰɔ.rɑ.hɛkt/; 2605657 parcononspy /ˈpʰɑr.kʰə.nən.spi:/ |  |
| 8 | `ʌ n` ° | 33 (0.17%) | 0 (0.00%) | 69.8 | 2605657 parcononspy /ˈpʰɑr.kʰə.nən.spi:/; 2605730 sunnaven /səˈneɪ.vən/; 2605796 depunal /ˈdɪ.pə.nəl/ |  |
| 9 | `ˈɪ h` | 33 (0.17%) | 0 (0.00%) | 69.8 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604202 dehouded /ˈdɪ.haʊd.əd/; 2604432 dehellest /ˌdɪˈhɛl.ɪst/ |  |
| 10 | `i: k #` | 32 (0.16%) | 0 (0.00%) | 67.8 | 2606350 remingrecked /ˌrɪˈmɪn.gri:kt/; 2607077 hardstiking /ˈhɑrd.sti:k.ɪŋ/; 2607186 axpliked /ˈæk.spli:kt/ |  |
| 11 | `r ʌ` ° | 31 (0.15%) | 0 (0.00%) | 65.7 | 2604128 hoberuddess /hɑˈbɪ.rə.dəs/; 2605531 effrushing /ˈɪ.frəʃ.ɪŋ/; 2605919 esturgruff /ˌɪsˈtʃɚ.grəf/ |  |
| 12 | `ŋ ə n` | 30 (0.15%) | 0 (0.00%) | 63.6 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604942 punguns /ˈpʰʌŋ.ənz/; 2605131 synen /ˈsɪŋ.ən/ |  |
| 13 | `ɚ v #` | 30 (0.15%) | 0 (0.00%) | 63.6 | 2604118 iniferves /ˈɪ.nə.fɚvz/; 2604837 ratirved /ˈræ.tʰɚvd/; 2605146 unsuburves /ˌʌnˈsʌ.bɚvz/ |  |
| 14 | `v ɚ d` | 29 (0.14%) | 0 (0.00%) | 61.5 | 2604095 arvardly /ˈɑr.vɚd.li:/; 2604575 anavard /əˈnæ.vɚd/; 2604648 pulaverdsa /ˈpʰʌ.leɪ.vɚd.sə/ |  |
| 15 | `aɪ n d` | 28 (0.14%) | 0 (0.00%) | 59.4 | 2605719 outphontinded /ˈaʊtˌfəʊn.taɪnd.ɪd/; 2605748 pinbinds /ˈpʰɪn.baɪndz/; 2606973 albalind /ˈæl.bə.laɪnd/ |  |
| 16 | `ˈaɪ h` | 27 (0.14%) | 0 (0.00%) | 57.3 | 2604548 heighhes /ˈhaɪˌhi:z/; 2604752 knighhaws /ˈnaɪˌhɔz/; 2605105 overwhihaser /ˈəʊ.vɚˌwaɪ.həs.ɚ/ |  |
| 17 | `ɚ l d` | 26 (0.13%) | 0 (0.00%) | 55.2 | 2604055 jumamberldism /ˈdʒʌ.məm.bɚld.əz.əm/; 2604073 saterled /ˈsæ.tʰɚld/; 2604403 niterled /ˈnɪ.tɚld/ |  |
| 18 | `ʒ m ə` | 26 (0.13%) | 0 (0.00%) | 55.2 | 2604001 etasimal /ˌɛˈtʰeɪʒ.məl/; 2604183 tursima /ˈtʰɚʒ.mə/; 2604873 trusiman /ˈtʰruʒ.mən/ |  |
| 19 | `ɚ k #` | 76 (0.38%) | 1 (0.00%) | 53.2 | 2604043 connarks /ˈkʰɑ.nɚks/; 2605178 estarked /ˈɛ.stɚkt/; 2605332 wingarking /ˈwɪŋ.gɚk.ɪŋ/ | bulwark |
| 20 | `p r ˈʌ` | 25 (0.13%) | 0 (0.00%) | 53.2 | 2604233 pespruff /ˈpʰɛˌsprʌf/; 2605586 prustness /ˈpʰrʌst.nəs/; 2605613 prub /pʰrʌb/ |  |
| 21 | `ˈɛ h` | 25 (0.13%) | 0 (0.00%) | 53.2 | 2604533 heihist /ˈhɛ.həst/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2605731 sayhen /ˈsɛ.hən/ |  |
| 22 | `# ˈɪ v` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2605827 evences /ˈɪ.vəns.ɪz/; 2606094 everses /ˈɪ.vɚs.əz/; 2607767 evainvards /ˈɪ.veɪn.vɚdz/ |  |
| 23 | `ɚ ʒ` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2604225 wursima /wɚʒˈmɑ/; 2604887 allersimels /ˈæ.lɚʒ.məlz/; 2605154 matempregied /ˈmæ.tʰɛm.pʰɚʒ.i:d/ |  |
| 24 | `i: l #` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604843 overescenogiels /ˈəʊ.vɚˌɛ.sə.nə.dʒi:lz/; 2605524 plomerielous /ˌpləʊ.mɪˈri:l.əs/; 2605602 helendylls /ˈhɛ.lən.di:lz/ |  |
| 25 | `t ˈɔ #` | 22 (0.11%) | 0 (0.00%) | 46.9 | 2605012 crelateaw /kʰrɪˈleɪˌtʰɔ/; 2606025 kettaws /ˈkʰɛˌtɔz/; 2606394 steaw /stɔ/ |  |
| 26 | `ɚ b ə` | 22 (0.11%) | 0 (0.00%) | 46.9 | 2604390 apemaniserble /ˈeɪ.pɛ.mə.nə.zɚ.bəl/; 2605818 boomurbist /ˈbʊ.mɚ.bəst/; 2606624 seturbate /ˈsi:.tʰɚ.bət/ |  |
| 27 | `ʌ m` ° | 22 (0.11%) | 0 (0.00%) | 46.9 | 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2606801 tondrum /ˈtʰɑn.drəm/; 2608862 evummifully /ˈɪ.vəˌmɪ.fəl.li:/ |  |
| 28 | `ʌ t` ° | 22 (0.11%) | 0 (0.00%) | 46.9 | 2604124 uttoo /əˈtʰu/; 2606878 assute /ˈæ.sət/; 2606881 futtaxebyhon /fə.tək.sɪˈbaɪ.hən/ |  |
| 29 | `ʒ m` | 66 (0.33%) | 1 (0.00%) | 46.2 | 2604001 etasimal /ˌɛˈtʰeɪʒ.məl/; 2604183 tursima /ˈtʰɚʒ.mə/; 2604225 wursima /wɚʒˈmɑ/ | cashmere |
| 30 | `h ə n` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604546 pilihin /ˌpʰɪˈli:.hən/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2604859 anerhan /ˌeɪˈnɚ.hən/ |  |
| 31 | `ɚ l #` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604697 aderel /ˈæ.dɚl/; 2605746 tarklenirel /ˈtʰɑr.kʰlən.jɚl/; 2606444 ufforterel /ˈʌ.fɚ.tʰɚl/ |  |
| 32 | `ʌ b` ° | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2606241 baffubate /ˈbæ.fə.bət/; 2606268 binduborn /ˈbɪn.dəˌbɔrn/ |  |
| 33 | `ˈu ʒ w` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604328 cousuan /ˈkʰuʒ.wən/; 2604411 trousuy /ˈtʰruʒ.wi:/; 2605055 sadusuitikas /sæˈdʒuʒ.wi:.tɪ.kʰəz/ |  |
| 34 | `ˈɚ z #` | 20 (0.10%) | 0 (0.00%) | 42.7 | 2604209 gistars /dʒəˈstɚz/; 2604591 arrs /ɚz/; 2604847 cirsing /ˈsɚz.ɪŋ/ |  |
| 35 | `aʊ #` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604407 tychecow /tʰaɪˈkʰɛ.kʰaʊ/; 2604669 reroutows /ˌrɪˈru.taʊz/; 2606043 metow /ˈmɛ.taʊ/ |  |
| 36 | `ˈi: m p` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604806 ethempetere /ˌɛˈθi:m.pʰə.tɪr/; 2605092 advymportanga /ədˈvi:mˌpʰɔr.təŋ.gə/; 2605452 rempaged /ˈri:m.pʰədʒd/ |  |
| 37 | `ˈɚ ʒ w` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604242 ersiwists /ˈɚʒˌwɪsts/; 2606672 overedorsuange /ˈəʊ.vɚ.eɪ.dɚʒˌweɪndʒ/; 2607718 bedersuadendy /bɪˈdɚʒ.wə.di:n.di:/ |  |
| 38 | `ɛ d` | 55 (0.28%) | 1 (0.00%) | 38.6 | 2604093 edantopromerconamose /ɪ.dən.təˈpʰrəʊ.mɚ.kə.næ.məʊz/; 2604400 fedecine /fɛˈdɛ.si:n/; 2604550 federst /fɛˈdɚst/ | forehead |
| 39 | `k eɪ #` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604521 enfakhay /ˈɛn.fə.keɪ/; 2605890 fenfixayed /ˈfɛn.fə.keɪd/; 2606596 cotokays /kʰəˈtʰəʊ.keɪz/ |  |
| 40 | `s ʌ` ° | 18 (0.09%) | 0 (0.00%) | 38.6 | 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2605730 sunnaven /səˈneɪ.vən/; 2606468 sublats /sʌˈblæts/ |  |
| 41 | `z ə s` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604864 gorsememsising /ˈgɑrˌsmɛm.zəs.ɪŋ/; 2606283 shoxised /ˈʃɔg.zəst/; 2606331 bluzzist /ˈblʌ.zəst/ |  |
| 42 | `ɚ ʃ ə` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2605544 kingercial /ˈkʰɪŋ.ɚ.ʃəl/; 2607362 isassertion /ˈɪ.sə.sɚ.ʃən/; 2607452 alanehitertion /ˈɑ.lɑˌni:.hə.tɚ.ʃən/ |  |
| 43 | `ʃ ə #` | 164 (0.82%) | 4 (0.02%) | 38.1 | 2604003 pacias /ˈpʰæ.ʃəz/; 2604114 isluisha /ˈaɪ.lu.ʃə/; 2604245 epacia /əˈpʰeɪ.ʃə/ | acacia; geisha; inertia |
| 44 | `ɛ t` | 53 (0.27%) | 1 (0.00%) | 37.2 | 2604203 untirambates /ənˈtʰaɪ.ræm.bɛts/; 2604876 horelet /ˈhɔ.ri:.lɪt/; 2605108 povetano /ˈpʰəʊ.vɪ.tə.nəʊ/ | sextuplet |
| 45 | `d ʌ` ° | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604868 prantindug /ˈpʰræn.tən.dəg/; 2606268 binduborn /ˈbɪn.dəˌbɔrn/; 2606785 monduge /ˈməʊn.dədʒ/ |  |
| 46 | `eɪ k #` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604056 ectaics /ˈɪk.tʰeɪks/; 2604260 glelaics /ˈglɛ.leɪks/; 2605169 fratmaraics /frətˈmɑ.reɪks/ |  |
| 47 | `eɪ n dʒ` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604896 vageahange /ˈvæ.dʒə.heɪndʒ/; 2604908 buroldanged /ˌbʊˈrəʊl.deɪndʒd/ |  |
| 48 | `h ə t` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2606166 irlhatorvel /ˈɚl.həˌtʰɔr.vəl/; 2606531 ejorhate /əˈdʒɚ.hət/ |  |
| 49 | `i: tʃ` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605130 kiefich /ˈkʰi:.fi:tʃ/; 2606484 reampiched /ˈri:m.pʰi:tʃt/; 2608000 messordeach /ˈmɛ.sɚ.di:tʃ/ |  |
| 50 | `i: tʃ #` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2605130 kiefich /ˈkʰi:.fi:tʃ/; 2606484 reampiched /ˈri:m.pʰi:tʃt/; 2608000 messordeach /ˈmɛ.sɚ.di:tʃ/ |  |
| 51 | `l eɪ n` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2605532 hotlaned /ˈhɑt.leɪnd/; 2606853 collandeed /kʰə.leɪnˈdi:d/ |  |
| 52 | `ˈɚ h` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604479 flerhuhity /flɚˈhʌ.ɪ.tʰi:/; 2604859 anerhan /ˌeɪˈnɚ.hən/; 2606343 merhivated /ˈmɚ.hə.veɪt.ɪd/ |  |
| 53 | `ˈɚ w` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604504 cerweaped /ˈsɚ.wɛpt/; 2606255 herwist /ˈhɚ.wɪst/; 2606734 erwead /ˈɚ.wɛd/ |  |
| 54 | `# ˈæ tʃ` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604528 atures /ˈæ.tʃɚz/; 2604830 atch /ætʃ/; 2604857 atuliub /ˈæ.tʃul.jəb/ |  |
| 55 | `eɪ d #` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2606945 rastraided /ˈræ.streɪd.əd/; 2607359 inionads /ˈɪt.jə.neɪdz/; 2607608 misueding /ˈmɪʒ.weɪd.ɪŋ/ |  |
| 56 | `eɪ s t` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2605200 hokulast /ˈhəʊ.kʰə.leɪst/; 2607918 tananimastment /ˈtʰæ.nə.nə.meɪst.mənt/; 2608036 undenterfuast /ən.dənˈtʰɚ.fə.weɪst/ |  |
| 57 | `i: n θ` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604849 flynenenthed /ˈflaɪ.nɪ.ni:nθt/; 2605054 esohazophelenth /ˌɪ.səˈheɪ.zə.fɪ.li:nθ/; 2606389 prexplenthing /ˈpʰrɛk.spli:nθ.ɪŋ/ |  |
| 58 | `r ˈʌ l` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604106 rulpsects /ˈrʌlp.sɛkts/; 2604267 rullextaing /ˈrʌ.lɛk.stə.ɪŋ/; 2604621 rullen /ˈrʌ.lən/ |  |
| 59 | `t ʌ` ° | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604852 stuscroled /stəˈskrəʊld/; 2606541 uniportousher /ə.nɪˈpʰɚ.təʃ.ɚ/; 2607336 elderedutoups /ˈɪl.dɪˌri:.dʌ.tʰəps/ |  |
| 60 | `ə h ə` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2605895 sanvahanting /ˈsæn.və.hənt.ɪŋ/; 2606549 etchertehal /ˌɛˈtʃɚ.tʰə.həl/; 2610875 lehallying /lə.həˈli:.ɪŋ/ |  |
| 61 | `ə p ˈɚ` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604579 mypersia /məˈpʰɚʒ.ə/; 2605404 raperple /rəˈpɚ.pʰəl/; 2605446 scoperes /skəˈpʰɚz/ |  |
| 62 | `ˈu ʒ m` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604873 trusiman /ˈtʰruʒ.mən/; 2606554 flusimen /ˈfluʒ.mən/; 2610272 jusimacking /ˈdʒuʒˌmæk.ɪŋ/ |  |
| 63 | `ˈɚ ʒ m` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604183 tursima /ˈtʰɚʒ.mə/; 2607598 ursimy /ˈjɚʒˌmi:/; 2611520 dersimet /ˈdɚʒˌmɛt/ |  |
| 64 | `# ˈɪ dʒ` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604220 idgets /ˈɪ.dʒəts/; 2606028 ejeafs /ˈɪˌdʒi:fs/; 2606178 edgehations /ˈɪdʒ.heɪ.ʃənz/ |  |
| 65 | `b ˈɔ #` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2605409 whinimibawing /wɪ.nə.məˈbɔ.ɪŋ/; 2605473 gaubaw /ˈgeɪˌbɔ/; 2606338 rhusmabaw /ruz.məˈbɔ/ |  |
| 66 | `s ɪ ʃ` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604273 allelysitia /ˈæ.lə.lə.sɪ.ʃə/; 2605324 esitionism /ˈɪ.sɪ.ʃən.əz.əm/; 2605803 abifercish /əˈbɪ.fɚ.sɪʃ/ |  |
| 67 | `u s t` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604041 tournusts /ˈtʰɚn.justs/; 2604645 itwosted /ˈɪ.tust.ɪd/; 2605853 untillaciusts /ˌʌnˈtʰɪ.leɪ.ʃusts/ |  |
| 68 | `əʊ p #` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604436 creetop /ˈkʰri:.təʊp/; 2605435 shifops /ˈʃɪ.fəʊps/; 2608453 unbalmangetops /ˌʌnˈbɑ.mæn.dʒə.təʊps/ |  |
| 69 | `# ɪ z` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604602 esesses /əˈzɛs.ɪz/; 2606779 ysalynd /əˈzæ.lənd/; 2609230 essert /əˈzɚt/ |  |
| 70 | `# ʌ` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604124 uttoo /əˈtʰu/; 2607360 atesset /ʌˈtʰɛ.sət/; 2608467 accesses /əkˈsɛs.ɪz/ |  |
| 71 | `# ˈɪ p` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604248 eplass /ˈɪ.pʰləs/; 2605388 eplakeant /ˌɪˈpʰleɪ.kənt/; 2607172 eprich /ˈɪ.prətʃ/ |  |
| 72 | `r ˈi: ʒ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2606763 reasuell /ˈri:ʒˌwɛl/; 2608829 burizinaby /bʊˈri:ʒ.ɪ.nə.bi:/; 2610017 chresials /ˈkʰri:ʒ.əlz/ |  |
| 73 | `s aɪ #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605271 pesseyer /ˈpʰɛ.saɪ.ɚ/; 2605988 deseyes /ˈdɛ.saɪz/; 2607894 echnilanseyes /ˈɪk.nə.lən.saɪz/ |  |
| 74 | `s i: d` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605184 ranseeded /ˈræn.si:d.ɪd/; 2606446 aeseeds /ˈɛ.si:dz/; 2606612 sempexider /sɛmˈpʰɛk.si:d.ɚ/ |  |
| 75 | `s ɔ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605642 pharmissorer /ˈfɑr.mə.sɔr.ɚ/; 2605727 lusous /ˈlʌ.sɔs/; 2607537 narsorbond /ˈnɑr.sɔr.bənd/ |  |
| 76 | `əʊ k #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605756 layglocker /ˈleɪ.gləʊk.ɚ/; 2605843 indock /ˈɪn.dəʊk/; 2606165 latatock /ˈlæ.tʰə.təʊk/ |  |
| 77 | `ʌ l` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604113 mulwoltercaling /məl.wʊlˈtʰɚ.kəl.ɪŋ/; 2606657 prelullin /ˈpʰrɪ.lə.lən/; 2608640 ultwoolblier /əlˈtʰwul.bli:.ɚ/ |  |
| 78 | `ʌ p` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604427 hupersy /həˈpʰɚ.si:/; 2606045 drupitias /drʌˈpʰɪ.ʃəz/; 2607336 elderedutoups /ˈɪl.dɪˌri:.dʌ.tʰəps/ |  |
| 79 | `ʌ s` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604852 stuscroled /stəˈskrəʊld/; 2606277 hanalegiouses /ˈhæ.nəˌli:.dʒəs.əz/; 2607003 custowing /kʰəˈstəʊ.ɪŋ/ |  |
| 80 | `ʌ v` ° | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604877 incovaporohect /ˌɪn.kəˈveɪˌpʰɔ.rɑ.hɛkt/; 2605342 nigovick /nə.gəˈvɪk/; 2607671 sovadjuga /sʌˈvæ.dʒə.gə/ |  |
| 81 | `ʒ i: #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604699 furgy /ˈfɚʒ.i:/; 2605154 matempregied /ˈmæ.tʰɛm.pʰɚʒ.i:d/; 2606217 blusiy /ˈbluʒ.i:/ |  |
| 82 | `ʒ ɪ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604673 pellusist /ˈpʰɛˌluʒ.əst/; 2608829 burizinaby /bʊˈri:ʒ.ɪ.nə.bi:/; 2609018 loontiliziter /ˈlun.tə.li:ʒ.ɪt.ɚ/ |  |
| 83 | `ˈɪ l ɛ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604969 delexiol /ˈdɪ.lɪk.ʃəl/; 2607750 pilleterly /ˈpʰɪ.lɛ.tɚ.li:/; 2613049 glillepeopomed /ˈglɪ.lɛ.pi:.pɑmd/ |  |
| 84 | `h ˈɑ n` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604052 afelerhoness /ə.fə.lɚˈhɑ.nəs/; 2607716 hanetement /ˌhɑˈni:t.mənt/; 2608398 honsit /ˈhɑn.sɪt/ |  |
| 85 | `i: r #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604671 fellir /ˈfɛ.li:r/; 2605421 stameppikiring /ˈstæ.mɪ.pə.ki:r.ɪŋ/; 2609643 liquire /ˈlɪ.kʰi:r/ |  |
| 86 | `i: ʃ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604336 escidging /i:ˈʃɪdʒ.ɪŋ/; 2606133 vessish /ˈvɛ.si:ʃ/; 2606606 remenishing /rɪˈmɛ.ni:ʃ.ɪŋ/ |  |
| 87 | `k ʃ i:` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607294 vorkshy /ˈvɚk.ʃi:/; 2607759 ackshy /ˈæk.ʃi:/; 2611932 uckshy /ˈʌk.ʃi:/ |  |
| 88 | `l ɪ v` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607174 fecklive /ˈfɛ.kʰlɪv/; 2607347 solive /ˈsɑ.lɪv/; 2612607 groplivas /ˈgrəʊ.plɪ.vəz/ |  |
| 89 | `l ˈæ l` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2606509 lallanic /ˈlæ.lə.nɪk/; 2610916 lalis /ˈlæ.ləs/; 2611621 slallaing /ˈslæ.lə.ɪŋ/ |  |
| 90 | `p ʌ` ° | 13 (0.07%) | 0 (0.00%) | 28.1 | 2605796 depunal /ˈdɪ.pə.nəl/; 2606250 punderow /pʰʌnˈdɛˌrəʊ/; 2607425 puddiction /pʰəˈdɪk.ʃən/ |  |
| 91 | `ɔɪ l` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604412 puffoils /ˈpʰʌ.fɔɪlz/; 2605823 rarinubvoyel /ˌræˈraɪ.nəb.vɔɪl/; 2606722 jeasidenoil /ˈdʒi:ʒˌɪ.də.nɔɪl/ |  |
| 92 | `ʌ f` ° | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604238 cockuffule /ˈkʰɑ.kə.fʊl/; 2605919 esturgruff /ˌɪsˈtʃɚ.grəf/; 2607913 bentovirduffic /bən.təˈvaɪr.də.fɪk/ |  |
| 93 | `ʒ ˈeɪ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604369 desierer /ˈdi:ʒˌeɪ.ɚ/; 2605835 dejusieluhive /dəˌdʒuʒˈeɪ.lu.hɪv/; 2608475 vemosashied /vɛ.məʊʒˈeɪ.ʃi:d/ |  |
| 94 | `w ə #` | 39 (0.20%) | 1 (0.00%) | 27.4 | 2604518 natiqua /ˈnæ.tə.kʰwə/; 2604666 easua /ˈɪz.wə/; 2605511 shasua /ˈʃeɪ.swə/ | aqua |
| 95 | `ŋ k s` | 39 (0.20%) | 1 (0.00%) | 27.4 | 2604199 inksind /ˌɪŋkˈsaɪnd/; 2604747 rebunkspind /ˌrɪ.bəŋkˈspaɪnd/; 2605676 sunkstened /ˈsʌŋk.stənd/ | prankster |
| 96 | `# k ʌ` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604877 incovaporohect /ˌɪn.kəˈveɪˌpʰɔ.rɑ.hɛkt/; 2607003 custowing /kʰəˈstəʊ.ɪŋ/; 2610420 comaff /kʰəˈmæf/ |  |
| 97 | `# s ʌ` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2605730 sunnaven /səˈneɪ.vən/; 2606468 sublats /sʌˈblæts/ |  |
| 98 | `# ˈɛ z` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604283 heisony /ˈɛz.ni:/; 2604974 heisas /ˈɛ.zəz/; 2607386 heiseheed /ˈɛ.zəˌhi:d/ |  |
| 99 | `h i: #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606599 merhie /ˈmɚ.hi:/; 2607472 bronmayhi /brənˈmeɪ.hi:/; 2607599 coranticahy /ˈkʰɔ.rənˌtʰaɪ.kʰeɪ.hi:/ |  |
| 100 | `i: f #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604204 eyesiefment /ˈaɪ.si:f.mənt/; 2606702 diswhoppiefs /ˌdɪsˈwɑ.pʰi:fs/; 2609464 inreviff /ˌɪnˈrɪ.vi:f/ |  |
| 101 | `i: p #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2610016 asheldipable /ˈeɪ.ʃɪl.di:p.ə.bəl/; 2612846 alabyhips /ˌɑ.ləˈbaɪ.hi:ps/; 2613032 moomentairyp /ˈmu.mənˌtʰeɪ.ri:p/ |  |
| 102 | `i: v #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2607299 rantriving /ˈræn.tri:v.ɪŋ/; 2607875 tatived /ˈtʰɑ.tʰi:vd/; 2610553 collives /ˈkʰɑ.li:vz/ |  |
| 103 | `l ɪ l` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604617 elilopic /ˈɪ.lə.lə.pɪk/; 2607904 blilexias /blɪˈlɛk.ʃəz/; 2608751 lillagic /lɪˈleɪ.dʒɪk/ |  |
| 104 | `m ʌ` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604113 mulwoltercaling /məl.wʊlˈtʰɚ.kəl.ɪŋ/; 2606675 bombunnkies /ˈbɑ.mʌn.kʰi:z/; 2608343 moninadamidess /mə.nə.neɪ.dəˈmaɪ.dəs/ |  |
| 105 | `p ˈɛ m` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605339 crepempts /ˌkʰrɪˈpʰɛmpts/; 2605929 spembilkism /ˈspɛmˌbɪlk.ɪz.əm/; 2607270 suppemotus /səˈpʰɛ.məʊ.təs/ |  |
| 106 | `s w ə` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604681 keysuins /ˈkʰi:.swənz/; 2605228 rostswons /ˈrəʊst.swənz/; 2605511 shasua /ˈʃeɪ.swə/ |  |
| 107 | `u ʃ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604078 inivideushed /əˌnɪˈvaɪ.duʃt/; 2604114 isluisha /ˈaɪ.lu.ʃə/; 2605182 unilluchsia /ˌʌnˈɪ.lu.ʃə/ |  |
| 108 | `w ˈʊ r` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2608402 woors /wʊrz/; 2609506 wooriting /ˈwʊˌraɪt.ɪŋ/; 2612216 unwooring /ənˈwʊr.ɪŋ/ |  |
| 109 | `ŋ ə l` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605634 dingles /ˈdɪŋ.əlz/; 2606463 shangiledgiest /ˈʃæŋ.əˌlɛ.dʒi:.ɪst/; 2609351 hangle /ˈhæŋ.əl/ |  |
| 110 | `ɔɪ l #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604412 puffoils /ˈpʰʌ.fɔɪlz/; 2605823 rarinubvoyel /ˌræˈraɪ.nəb.vɔɪl/; 2606722 jeasidenoil /ˈdʒi:ʒˌɪ.də.nɔɪl/ |  |
| 111 | `ʃ ə d` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2608102 rectiod /ˈrɪk.ʃəd/; 2609004 gonorshids /ˈgɑ.nɚ.ʃədz/; 2609789 colimatied /ˈkʰɑ.lə.meɪ.ʃəd/ |  |
| 112 | `ʃ ˈɪ k` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2607211 seschick /sɛˈʃɪk/; 2607268 suctick /sʌkˈʃɪk/; 2611998 shickering /ˈʃɪ.kʰɚ.ɪŋ/ |  |
| 113 | `ʌ g` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604868 prantindug /ˈpʰræn.tən.dəg/; 2607215 achinergug /ə.kʰəˈnɚ.gəg/; 2607317 ruggir /rəˈgɚ/ |  |
| 114 | `ʌ k` ° | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605167 yuccoutsher /jəˈkʰaʊ.tʃɚ/; 2607268 suctick /sʌkˈʃɪk/; 2607430 hucksy /hʌkˈsi:/ |  |
| 115 | `ˈeɪ ʒ w` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2606070 aisual /ˈeɪʒ.wəl/; 2606700 latiwep /ˈleɪʒˌwɛp/; 2608267 reisuan /ˈreɪʒ.wən/ |  |
| 116 | `ˈɚ k t` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605573 enfurctic /ɛnˈfɚkˌtʰɪk/; 2607398 furctorker /ˈfɚk.tʰɚk.ɚ/; 2609102 unnercten /ˌʌnˈnɚk.tən/ |  |
| 117 | `ˈɛ s ˈi:` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604870 chesseeing /ˈtʃɛˌsi:.ɪŋ/; 2608264 geseek /ˈdʒɛˌsi:k/; 2608525 aeseeve /ˌɛˈsi:v/ |  |
| 118 | `ŋ ə` | 83 (0.41%) | 3 (0.01%) | 24.9 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604590 hingapevent /ˈhɪŋ.əˌpʰɛ.vənt/; 2604942 punguns /ˈpʰʌŋ.ənz/ | gingham; orangutan; thingamabob |
| 119 | `b z ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607495 bentiffabsoning /ˈbɛnˌtʰɪ.fəb.zən.ɪŋ/; 2614383 murbsom /ˈmɚb.zəm/; 2614637 drobsa /ˈdrɑb.zə/ |  |
| 120 | `b ʌ` ° | 11 (0.06%) | 0 (0.00%) | 24.0 | 2608588 subtittabusa /ˈsʌ.tʰɪ.tə.bʌ.sə/; 2613369 buckwive /bəˈkʰwɪv/; 2614902 buthaxanannays /bəˈðæk.sə.næ.neɪz/ |  |
| 121 | `d s ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604241 baterdsuls /ˈbæ.tʰɚd.səlz/; 2604648 pulaverdsa /ˈpʰʌ.leɪ.vɚd.sə/; 2604918 vindsum /ˈvaɪnd.səm/ |  |
| 122 | `f ˈaɪ z` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606863 fises /ˈfaɪz.ɪz/; 2606904 rainfize /ˈreɪnˌfaɪz/; 2607734 fise /faɪz/ |  |
| 123 | `g z ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606113 rexcences /ˈrɛg.zəns.ɪz/; 2606283 shoxised /ˈʃɔg.zəst/; 2607501 jigzuncts /ˈdʒɪg.zəŋkts/ |  |
| 124 | `k ˈaʊ z` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607353 cousin /ˈkʰaʊ.zən/; 2610216 sturkeousal /stɚˈkaʊ.zəl/; 2612099 couseeless /ˈkʰaʊˌzi:.ləs/ |  |
| 125 | `l ʌ` ° | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2606657 prelullin /ˈpʰrɪ.lə.lən/; 2606993 relunchy /ˈrɛ.lʌn.tʃaɪ/ |  |
| 126 | `m p ɛ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605243 showbimpeded /ˈʃəʊ.bɪm.pɛd.ɪd/; 2606543 prepouncampeli /ˌpʰri:ˈpaʊn.kʰeɪm.pʰɪ.li:/; 2607037 lumpellad /ˈlʌm.pɛ.ləd/ |  |
| 127 | `n d ˈɚ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604090 dandeuring /dənˈdɚ.ɪŋ/; 2608193 crulenders /kʰrə.lənˈdɚz/; 2611852 kindersts /kʰənˈdɚsts/ |  |
| 128 | `n s aɪ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607894 echnilanseyes /ˈɪk.nə.lən.saɪz/; 2612171 ounciled /ˈaʊn.saɪld/; 2615502 ustrontonseye /ˈʌ.strən.tən.saɪ/ |  |
| 129 | `n ə h` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606731 figinahine /ˈfɪ.dʒə.nə.haɪn/; 2607446 unahyr /ˈʌ.nə.hɚ/; 2610732 augainhaher /ˈɑˌgɛ.nə.hɚ/ |  |
| 130 | `s i: t` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604910 princeting /ˈpʰrɪn.si:t.ɪŋ/; 2606666 pannersetards /ˈpʰæ.nɚ.si:.tɚdz/; 2607987 cadersete /ˈkʰeɪ.dɚ.si:t/ |  |
| 131 | `t ˈɚ ʒ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604183 tursima /ˈtʰɚʒ.mə/; 2606920 tattersiopy /tʰæˈtʰɚʒ.ə.paɪ/; 2608274 tyrginedive /tʰɚʒˈaɪnd.ɪv/ |  |
| 132 | `z eɪ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605734 rejisazeterce /ˌrɪ.dʒə.zeɪˈzeɪ.tʰɚs/; 2606349 izatious /ˈɪ.zeɪ.ʃəs/; 2607524 inosadinent /ˌɪnˈəʊ.zeɪˌdi:.nənt/ |  |
| 133 | `æ t ˈɪ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605932 nolpatilted /ˈnəʊl.pʰəˌtʰɪlt.ɪd/; 2607949 atiniser /æˈtʰɪ.nɪ.zɚ/; 2608738 hatissive /həˈtʰɪs.ɪv/ |  |
| 134 | `æ v` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605329 savvomulshid /sæˈvəʊ.məl.ʃəd/; 2610703 esicksavic /ˈɛ.sɪk.sæ.vɪk/; 2611532 grosavene /ˈgrəʊ.zəˌvi:n/ |  |
| 135 | `ɑ m ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604126 restinomaled /ˌrɪˈstɪ.nɑ.məld/; 2604556 tomendempage /tʰɑ.mənˈdɛm.pʰɪdʒ/; 2604742 endemomen /ˈɛnˌdi:.mɑ.mən/ |  |
| 136 | `əʊ l d` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604712 ventenolds /ˈvɛn.tə.nəʊldz/; 2606388 marsmold /ˈmɑr.sməʊld/; 2607626 aftolding /ˈæf.tʰəʊld.ɪŋ/ |  |
| 137 | `əʊ l t` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604726 easmolets /ˈɪʒ.məʊlts/; 2606552 noltolon /nəʊlˈtʰɑ.lən/; 2608059 cratustrolt /kʰrəˈtʃu.strəʊlt/ |  |
| 138 | `ɚ tʃ #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607064 everched /ˈɛ.vɚtʃt/; 2610324 verforch /ˈvɚ.fɚtʃ/; 2610588 mevertch /ˈmɛ.vɚtʃ/ |  |
| 139 | `ɛ ʃ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605341 rangeshas /ˈræn.dʒɪ.ʃəz/; 2605821 scamoebepaish /ˈskæ.mi:.bə.pɪʃ/; 2606261 ainteschoting /ˈeɪn.tɪ.ʃɑt.ɪŋ/ |  |
| 140 | `ʊ r #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605120 soolhoorly /ˈsul.hʊr.li:/; 2606711 hunehurs /ˌhʌˈnɪ.hʊrz/; 2607023 umommondurly /ˌʌˈmɑ.mən.dʊr.li:/ |  |
| 141 | `ˈɛ h ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604533 heihist /ˈhɛ.həst/; 2604640 perpehaned /pʰɚˈpʰɛ.hənd/; 2605731 sayhen /ˈsɛ.hən/ |  |
| 142 | `ˈɛ r ˈɪ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604995 arricking /ˈɛˌrɪk.ɪŋ/; 2605954 remerinants /rəˈmɛˌrɪ.nənts/; 2606095 aerick /ˈɛˌrɪk/ |  |
| 143 | `ɪ r #` | 33 (0.17%) | 1 (0.00%) | 23.3 | 2604806 ethempetere /ˌɛˈθi:m.pʰə.tɪr/; 2605967 clineres /ˈkʰlaɪ.nərz/; 2606571 rentair /ˈri:n.tɪr/ | cashmere |
| 144 | `# w ɚ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604225 wursima /wɚʒˈmɑ/; 2606824 wurverba /wɚˈvɚ.bə/; 2615016 wursavoy /wɚˈsɑ.vɔɪ/ |  |
| 145 | `aɪ k #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606521 tereprexics /tʰɛˈri:.prəg.zaɪks/; 2607159 fisciked /ˈfɪ.saɪkt/; 2607806 pildsiked /ˈpʰaɪld.saɪkt/ |  |
| 146 | `b ˈæ m` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606167 bamps /bæmps/; 2606962 outbamated /ˈaʊtˌbæ.meɪt.əd/; 2612097 bamment /ˈbæ.mənt/ |  |
| 147 | `d ˈɔ l` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604538 dault /dɔlt/; 2609128 dawl /dɔl/; 2612240 dawl /dɔl/ |  |
| 148 | `d ˈɚ ʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606672 overedorsuange /ˈəʊ.vɚ.eɪ.dɚʒˌweɪndʒ/; 2607718 bedersuadendy /bɪˈdɚʒ.wə.di:n.di:/; 2608956 inadorsireth /ɪˌneɪˈdɚʒ.ɚθ/ |  |
| 149 | `dʒ ˈɛ d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2607491 accarged /əˈkʰɑrˌdʒɛd/; 2612254 jeaderst /ˈdʒɛ.dɚst/; 2615992 jeadences /ˈdʒɛ.dəns.ɪz/ |  |
| 150 | `f aɪ n` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2608485 distifinds /ˈdɪ.stə.faɪndz/; 2612581 carfiner /ˈkʰɑr.faɪn.ɚ/; 2613792 abuffind /ˈʌ.bə.faɪnd/ |  |
| 151 | `f ˈaɪ k` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2610316 baffiking /ˈbæˌfaɪk.ɪŋ/; 2612960 fikering /ˈfaɪ.kɚ.ɪŋ/; 2613402 rinfix /rɪnˈfaɪks/ |  |
| 152 | `f ˈɔ t` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605902 fautihers /ˈfɔ.ti:.hɚz/; 2616656 fautollasials /ˈfɔ.tɑˌleɪʒ.əlz/; 2617516 fauticiadetorses /ˌfɔˈtʰɪ.ʃə.də.tɚz.ɪz/ |  |
| 153 | `h ɚ #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2607446 unahyr /ˈʌ.nə.hɚ/; 2610732 augainhaher /ˈɑˌgɛ.nə.hɚ/; 2611236 comrabherer /ˈkʰɑm.rəb.hɚ.ɚ/ |  |
| 154 | `l ɪ r` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605944 sulirawed /ˈsʌ.lɪ.rɔd/; 2608144 flireed /flɪˈri:d/; 2610203 releeraying /ˌrɪ.ləˈreɪ.ɪŋ/ |  |
| 155 | `m ˈæ b` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606643 mabslized /ˈmæb.slaɪzd/; 2607998 mablaces /ˈmæˌbleɪs.ɪz/; 2610946 mabboned /ˈmæ.bənd/ |  |
| 156 | `p ˈɚ d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605252 purding /ˈpʰɚd.ɪŋ/; 2607772 pardmas /ˈpʰɚd.məz/; 2608698 apporded /əˈpʰɚd.ɪd/ |  |
| 157 | `s ɚ d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2606618 jeossarded /ˈdʒɛ.sɚd.ɪd/; 2608000 messordeach /ˈmɛ.sɚ.di:tʃ/; 2610029 mencarsarded /ˈmɛnˌkʰɑr.sɚd.ɪd/ |  |
| 158 | `s ɚ n` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605886 pinserns /ˈpʰɪn.sɚnz/; 2606089 pexcernaces /ˈpʰeɪk.sɚ.naɪs.ɪz/; 2608435 igiserns /ˈɪ.dʒə.sɚnz/ |  |
| 159 | `t w ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605570 bistewel /ˈbaɪs.twəl/; 2608565 hepetwe /ˈhɛ.pɪ.twə/; 2609666 toutwan /ˈtʰaʊ.twən/ |  |
| 160 | `æ dʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605052 canvaggegics /ˈkʰæn.væˌdʒɛ.gɪks/; 2605055 sadusuitikas /sæˈdʒuʒ.wi:.tɪ.kʰəz/; 2607065 emajafeague /ɪ.məˈdʒɑ.fɛg/ |  |
| 161 | `æ r` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604488 elaralaze /ɪ.læ.rəˈleɪz/; 2606123 teasariralutes /ˈtʰi:.zæ.raɪ.rəl.juts/; 2609681 orthcaruing /ˈɔrθ.kæ.ru.ɪŋ/ |  |
| 162 | `ŋ ə #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605493 langaist /ˈlæŋ.ə.ɪst/; 2606726 fongas /ˈfɔŋ.əz/; 2606884 blagnias /ˈblæŋ.əz/ |  |
| 163 | `ə l j` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605893 resyntlusted /ˌrɪ.sən.təlˈjust.əd/; 2606123 teasariralutes /ˈtʰi:.zæ.raɪ.rəl.juts/; 2607961 tleyacht /tʰəlˈjɑt/ |  |
| 164 | `ə t əʊ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604874 hountatox /ˈhaʊn.tʰə.təʊks/; 2606165 latatock /ˈlæ.tʰə.təʊk/; 2608012 dipletotes /ˈdɪ.plə.tʰəʊts/ |  |
| 165 | `ɚ f #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604036 slenadorffed /ˈslɛ.nə.dɚft/; 2605750 uttatirffs /ˈʌ.tʰə.tɚfs/; 2606333 olorefs /ˈɑ.lɚfs/ |  |
| 166 | `ɚ θ #` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2608084 radorthity /ˌræˈdɚθ.ɪ.ti:/; 2608956 inadorsireth /ɪˌneɪˈdɚʒ.ɚθ/; 2610223 atherths /ˈæ.ðɚθs/ |  |
| 167 | `ɛ d ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604093 edantopromerconamose /ɪ.dən.təˈpʰrəʊ.mɚ.kə.næ.məʊz/; 2606141 wigedden /ˈwaɪ.dʒɛ.dən/; 2609461 peditorbum /pʰɪ.dəˈtʰɚ.bəm/ |  |
| 168 | `ʃ ə dʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604978 issage /ˈɪ.ʃədʒ/; 2605508 entiage /ˈɪn.ʃədʒ/; 2605952 hartiages /ˈhɑr.ʃədʒ.əz/ |  |
| 169 | `ˈɑ l eɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604618 malaisuadersest /ˈmɑ.leɪʒ.wə.dɚz.ɪst/; 2610646 holazioing /ˈhɑ.leɪʒˌəʊ.ɪŋ/; 2611896 olasion /ˈɑ.leɪʒ.ən/ |  |
| 170 | `ˈɑ l ɛ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604153 lollelidifens /ˈlɑ.lɪˌlɪ.də.fənz/; 2607370 holleshit /ˈhɑ.lɛˌʃɪt/; 2607846 alecacreding /ˌɑ.lɪˈkʰeɪ.kɚd.ɪŋ/ |  |
| 171 | `ˈɚ n d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604425 derndo /ˈdɚnˌdəʊ/; 2607340 serndics /ˈsɚn.dɪks/; 2607774 shitusurnda /ʃɪ.tʃuˈsɚn.də/ |  |
| 172 | `ˈɪ h ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2606257 lyhases /ˈlɪ.həs.ɪz/; 2606516 usbapehal /ˈjuz.beɪˌpʰɪ.həl/ |  |
| 173 | `ˈæ ŋ ə` | 30 (0.15%) | 1 (0.00%) | 21.2 | 2605493 langaist /ˈlæŋ.ə.ɪst/; 2605909 panguned /ˈpʰæŋ.ənd/; 2606463 shangiledgiest /ˈʃæŋ.əˌlɛ.dʒi:.ɪst/ | orangutan |
| 174 | `ʃ ə t` | 50 (0.25%) | 2 (0.01%) | 21.1 | 2604011 aniciet /æˈnɪ.ʃət/; 2604035 utiate /ˈju.ʃət/; 2604059 paciate /ˈpʰeɪ.ʃət/ | associative; initiative |
| 175 | `# ˈɪ z` | 29 (0.14%) | 1 (0.00%) | 20.5 | 2604666 easua /ˈɪz.wə/; 2605661 esurrge /ˈɪ.zɚdʒ/; 2606215 preisaciered /ˌpʰri:ˌɪˈzeɪ.ʃɚd/ | ism |
| 176 | `eɪ d` | 29 (0.14%) | 1 (0.00%) | 20.5 | 2606031 didoomaidimitier /ˈdaɪˌdu.meɪ.dɪ.mə.tʰi:.ɚ/; 2606672 overedorsuange /ˈəʊ.vɚ.eɪ.dɚʒˌweɪndʒ/; 2606945 rastraided /ˈræ.streɪd.əd/ | gradation |
| 177 | `ə n j` | 27 (0.14%) | 1 (0.00%) | 19.1 | 2604420 endranyath /ˈɑn.drənˌjɑθ/; 2605011 tillainune /ˈtʰɪ.lən.jun/; 2605403 atranuetest /ˈeɪ.tʰrən.jut.ɪst/ | unusual |
| 178 | `ɛ v` | 27 (0.14%) | 1 (0.00%) | 19.1 | 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2605215 devrofog /dɛvˈrəʊ.fəg/; 2605262 oppevald /ˈɑ.pɛ.vəld/ | counterrevolution |
| 179 | `i: t #` | 63 (0.32%) | 3 (0.01%) | 18.9 | 2604255 roscrete /ˈrəʊ.skri:t/; 2604545 curasete /kʰʊˈræ.zi:t/; 2604910 princeting /ˈpʰrɪn.si:t.ɪŋ/ | aesthete; decathlete; gamete |
| 180 | `t ˈɚ s` | 26 (0.13%) | 1 (0.00%) | 18.4 | 2604906 tursts /tʰɚsts/; 2605384 whetercy /ˌwɛˈtʰɚ.si:/; 2606528 centerst /sənˈtɚst/ | terse |
| 181 | `# ˈɪ s` | 61 (0.30%) | 3 (0.01%) | 18.3 | 2604424 escrendately /ˈɪ.skrɪn.deɪt.li:/; 2604801 esilodoresses /ˈɪ.sə.lɑ.dərs.ɪz/; 2604805 esticerkes /ˌɪ.stəˈsɚ.kʰəz/ | ischemia; ischemic; isthmus |
| 182 | `d ˈɪ n` | 94 (0.47%) | 5 (0.02%) | 17.9 | 2604099 dentast /ˈdɪn.təst/; 2604676 dinnergs /ˈdɪ.nɚgz/; 2604824 dendand /ˈdɪn.dənd/ | din; dingy; dinnertime |
| 183 | `ɛ r #` | 25 (0.13%) | 1 (0.00%) | 17.7 | 2604327 epyperjair /ˈɛˌpʰaɪ.pɚ.dʒɛr/; 2605977 oliamere /ˈəʊl.jə.mɛr/; 2606228 beeryphemere /ˈbi:.rə.fə.mɪr/ | corsair |
| 184 | `ɪ l ə` | 24 (0.12%) | 1 (0.00%) | 17.0 | 2604070 delocoffunfib /də.lə.kɔˈfʌn.faɪb/; 2604370 anilachmas /ˈæ.nɪ.lək.məz/; 2604617 elilopic /ˈɪ.lə.lə.pɪk/ | philatelic |
| 185 | `ʒ w` | 87 (0.43%) | 5 (0.02%) | 16.6 | 2604242 ersiwists /ˈɚʒˌwɪsts/; 2604328 cousuan /ˈkʰuʒ.wən/; 2604411 trousuy /ˈtʰruʒ.wi:/ | bourgeois; bourgeoisie; visualization |
| 186 | `eɪ s` | 39 (0.20%) | 2 (0.01%) | 16.5 | 2604331 ritchautasy /rəˈtʃaʊ.teɪ.si:/; 2604552 cellacella /ˈsɛ.leɪ.sɪ.lə/; 2604559 sentasentias /ˈsɛn.tʰeɪˌsɛn.ʃəz/ | asexual; casein |
| 187 | `ʒ ə l` | 23 (0.12%) | 1 (0.00%) | 16.3 | 2604693 spellisial /spɪˈlɪʒ.əl/; 2605479 seizeling /ˈsi:ʒ.əl.ɪŋ/; 2606626 jahissial /dʒəˈhɪʒ.əl/ | ambrosial |
| 188 | `ʃ ə m` | 37 (0.18%) | 2 (0.01%) | 15.6 | 2604034 saptiom /ˈsæp.ʃəm/; 2604580 pensum /ˈpʰɛn.ʃəm/; 2605041 deshemer /ˈdɛ.ʃəm.ɚ/ | chemise; militiamen |
| 189 | `f ˈɔ #` | 22 (0.11%) | 1 (0.00%) | 15.6 | 2606369 acuffaw /ə.kʰəˈfɔ/; 2607890 pluffaws /ˈpʰlʌˌfɔz/; 2608678 offaw /əˈfɔ/ | guffaw |
| 190 | `r eɪ #` | 21 (0.10%) | 1 (0.00%) | 14.9 | 2605504 dinconrays /ˈdɪŋ.kən.reɪz/; 2606493 coray /ˈkʰɔ.reɪ/; 2609592 airay /ˈɛ.reɪ/ | foray |
| 191 | `w ɚ #` | 21 (0.10%) | 1 (0.00%) | 14.9 | 2604454 vautequorer /vɔˈtʰi:.kwɚ.ɚ/; 2605728 peerenalower /ˈpʰi:.rəˌnæ.lə.wɚ/; 2605905 peakeweral /ˌpʰi:ˈkwɚ.əl/ | thundershower |
| 192 | `ɪ ʃ ə` | 21 (0.10%) | 1 (0.00%) | 14.9 | 2604065 ocisicient /ˌɑˈsɪ.zɪ.ʃənt/; 2604273 allelysitia /ˈæ.lə.lə.sɪ.ʃə/; 2604633 pititias /ˈpʰɪ.tə.ʃəz/ | embellishes |
| 193 | `eɪ n` | 77 (0.39%) | 5 (0.02%) | 14.7 | 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2604896 vageahange /ˈvæ.dʒə.heɪndʒ/ | boatswain; detainee; maintain |
| 194 | `ˈɔ r ˈi:` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2605270 oricommicher /ˌɔˈri:.kʰɑ.mɪtʃ.ɚ/; 2606335 couries /ˌkɔˈri:z/; 2607691 hinorete /hɪˈnɔˌri:t/ | gubernatorial |
| 195 | `ˈəʊ m b` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2605071 senategangomby /sɪ.neɪ.tə.geɪnˈgəʊm.bi:/; 2605549 rombrons /ˈrəʊm.brənz/; 2606934 rombes /ˈrəʊm.bəz/ | homeboys |
| 196 | `ˈɚ z` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604209 gistars /dʒəˈstɚz/; 2604591 arrs /ɚz/; 2604847 cirsing /ˈsɚz.ɪŋ/ | jersey |
| 197 | `n d ˈi:` | 32 (0.16%) | 2 (0.01%) | 13.6 | 2604742 endemomen /ˈɛnˌdi:.mɑ.mən/; 2604937 delendisa /dɪ.lənˈdi:.zə/; 2606236 handine /ˈhænˌdi:n/ | attendee; endear |
| 198 | `ɛ r ə` | 32 (0.16%) | 2 (0.01%) | 13.6 | 2604161 easerracrege /ˈi:.zɪ.rə.kʰɚdʒ/; 2604473 iticentaracegans /ɪ.tʰəˈsɛn.tɪ.rə.si:.gənz/; 2605219 alecerald /əˈli:.sɛ.rəld/ | generalissimo; paranormal |
| 199 | `b ə m` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2604349 verbamerer /ˈvɚ.bə.mɚ.ɚ/; 2605014 tubbummy /ˈtʌ.bə.mi:/; 2605028 sabbumed /ˈsæ.bəmd/ | album |
| 200 | `l i: n` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2605054 esohazophelenth /ˌɪ.səˈheɪ.zə.fɪ.li:nθ/; 2606389 prexplenthing /ˈpʰrɛk.spli:nθ.ɪŋ/; 2606983 syllinity /ˌsɪˈli:n.ə.ti:/ | cleanliness |
| 201 | `ɛ d #` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2604790 adipleadest /əˈdɪ.plɪd.ɪst/; 2605243 showbimpeded /ˈʃəʊ.bɪm.pɛd.ɪd/; 2605346 thesmeading /ˈθi:z.mɛd.ɪŋ/ | forehead |
| 202 | `ˈɪ g z` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2605758 bixerd /ˈbɪg.zɚd/; 2605795 exieldity /ˌɪgˈzi:ld.ə.ti:/; 2607501 jigzuncts /ˈdʒɪg.zəŋkts/ | zigzag |
| 203 | `n ˈeɪ #` | 31 (0.15%) | 2 (0.01%) | 13.1 | 2604719 smeneigh /smɛˈneɪ/; 2605885 neighly /ˈneɪ.li:/; 2606273 scranays /ˈskræˌneɪz/ | nay; neigh |
| 204 | `s ˈaɪ #` | 31 (0.15%) | 2 (0.01%) | 13.1 | 2604058 cessigher /ˈsɛˌsaɪ.ɚ/; 2604599 vesigh /ˌvɛˈsaɪ/; 2604619 isigh /ˈaɪˌsaɪ/ | bonsai; sigh |
| 205 | `ˈɪ ŋ ə` | 31 (0.15%) | 2 (0.01%) | 13.1 | 2604119 inghanna /ˈɪŋ.ə.nə/; 2604590 hingapevent /ˈhɪŋ.əˌpʰɛ.vənt/; 2605131 synen /ˈsɪŋ.ən/ | gingham; thingamabob |
| 206 | `p ˈɚ n` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604683 purns /pʰɚnz/; 2605166 pernate /ˈpʰɚ.nət/; 2605695 pernaming /ˈpʰɚˌneɪm.ɪŋ/ | spurn |
| 207 | `t ˈɚ d` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604096 ceterd /səˈtɚd/; 2604458 contarded /kʰənˈtʰɚd.ɪd/; 2606233 bratord /brəˈtʰɚd/ | sturdy |
| 208 | `eɪ l` | 30 (0.15%) | 2 (0.01%) | 12.7 | 2604120 sondraled /ˈsɑn.dreɪld/; 2605738 ultalionta /ˈʌl.tʰeɪl.jən.tə/; 2605957 humpalstic /ˈhʌm.pʰeɪl.stɪk/ | elitist; nightingale |
| 209 | `l ə l` | 42 (0.21%) | 3 (0.01%) | 12.7 | 2604273 allelysitia /ˈæ.lə.lə.sɪ.ʃə/; 2604469 overlelastadaken /ˈəʊ.vɚ.ləˌlæˌsteɪ.deɪ.kʰən/; 2604939 renanolilee /ˌri:.nə.nə.ləˈli:/ | celluloid; hallelujah; milliliter |
| 210 | `# ˈɪ f` | 29 (0.14%) | 2 (0.01%) | 12.3 | 2605255 iffine /ˈɪˌfaɪn/; 2605531 effrushing /ˈɪ.frəʃ.ɪŋ/; 2605743 ephange /ˈɪ.fəndʒ/ | if; iffy |
| 211 | `h ˈɛ s` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2605776 hesil /ˈhɛ.saɪl/; 2606730 hestarks /ˈhɛ.stɚks/; 2607070 hesses /ˈhɛs.ɪz/ | behest |
| 212 | `p eɪ` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2605134 bopanes /ˈbɑ.peɪnz/; 2605957 humpalstic /ˈhʌm.pʰeɪl.stɪk/; 2606230 poppaying /ˈpʰɑ.peɪ.ɪŋ/ | exculpate |
| 213 | `s ˈɪ ʃ` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604744 dexiciate /dɪkˈsɪ.ʃət/; 2607099 cetulceshivered /səˈtʰʌlˌsɪ.ʃi:.vɚd/; 2607577 sissellive /ˌsɪˈʃɜl.ɪv/ | transitional |
| 214 | `ə tʃ #` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604171 movach /ˈmʌ.vətʃ/; 2606181 winthach /ˈwɪn.θətʃ/; 2607172 eprich /ˈɪ.prətʃ/ | spinach |
| 215 | `ɚ p t` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2605085 fronturpted /ˈfrɑn.tʃɚpt.əd/; 2606109 uncarturpt /ˌʌnˈkʰɑr.tʰɚpt/; 2608360 chiterpted /ˈtʃaɪ.tʰɚpt.ɪd/ | excerpt |
| 216 | `ɚ t ə` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604779 overpederticed /ˈəʊ.vɚˌpʰɛ.dɚ.təst/; 2606062 alimitertle /əˈlɪ.mɪ.tʰɚ.təl/; 2607057 lonoperten /ˈlɑ.nə.pɚ.tʰən/ | comfortably |
| 217 | `ɪ r ˈi:` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2605510 eriches /əˈri:tʃ.əz/; 2607860 laderycatived /ˈlæ.dɪˌri:.kʰə.tʰɪvd/; 2608144 flireed /flɪˈri:d/ | bacteriology |
| 218 | `ˈɪ n ʃ` | 40 (0.20%) | 3 (0.01%) | 12.1 | 2604292 inshicked /ˈɪn.ʃɪkt/; 2605119 tinciate /ˈtʰɪn.ʃət/; 2605508 entiage /ˈɪn.ʃədʒ/ | insurance; kinship; provincial |
| 219 | `aɪ #` | 83 (0.41%) | 7 (0.03%) | 11.6 | 2604212 runmeyed /ˈrʌn.maɪd/; 2604627 homasify /ˈɑ.meɪ.sə.faɪ/; 2604738 streadying /ˈstrɛ.daɪ.ɪŋ/ | ally; bullseye; dehumidify |
| 220 | `r ˈæ l` | 27 (0.14%) | 2 (0.01%) | 11.5 | 2604397 brallate /ˌbræˈleɪt/; 2604685 pralvard /ˈpʰræl.vɚd/; 2606439 wralpa /ˈræl.pə/ | heraldic; rally |
| 221 | `d b ə` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2606076 mismidbles /ˌmɪsˈmɪd.bəlz/; 2608776 fencidbet /ˈfɛn.səd.bət/; 2609378 hidebants /ˈhaɪd.bənts/ | bedbug |
| 222 | `ˈɛ r ˈəʊ` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2605562 trerocies /ˈtʰrɛˌrəʊ.si:z/; 2606250 punderow /pʰʌnˈdɛˌrəʊ/; 2606760 arrowed /ˈɛˌrəʊd/ | farrow |
| 223 | `b ˈɪ n` | 37 (0.18%) | 3 (0.01%) | 11.2 | 2604549 bints /bɪnts/; 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2605598 benspinuex /ˈbɪn.spənˌwɛks/ | bin; binge; rabbinic |
| 224 | `ˈɪ v #` | 69 (0.34%) | 6 (0.03%) | 11.1 | 2604381 dive /dɪv/; 2604428 reprived /ˌrɪˈpʰrɪvd/; 2605153 tives /tʰɪvz/ | associative; forgive; give |
| 225 | `h i:` | 26 (0.13%) | 2 (0.01%) | 11.0 | 2606599 merhie /ˈmɚ.hi:/; 2607472 bronmayhi /brənˈmeɪ.hi:/; 2607599 coranticahy /ˈkʰɔ.rənˌtʰaɪ.kʰeɪ.hi:/ | hegemony; hemophiliac |
| 226 | `ˈu s t` | 57 (0.28%) | 5 (0.02%) | 10.9 | 2604820 outcoosting /ˈaʊtˌkʰust.ɪŋ/; 2605211 loosted /ˈlust.ɪd/; 2605233 smoosts /smusts/ | acoustic; acoustically; boost |
| 227 | `w ɔ` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604756 quarixtiing /kʰwɔˈrɪkˌsti:.ɪŋ/; 2604957 waricebe /wɔˈraɪs.bi:/; 2607341 warspogged /wɔrˈspɔgd/ | quartet |
| 228 | `ŋ ˈeɪ` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2604532 langacial /læŋˈeɪ.ʃəl/; 2607247 rongeishy /ˈrɑŋˌeɪ.ʃi:/; 2613737 pungalary /ˌpʰʌŋˈeɪl.ɪr.i:/ | martingale |
| 229 | `ˈɑ ʃ ə` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605458 serocia /sɪˈrɑ.ʃə/; 2606767 surmasha /sɚˈmɑ.ʃə/; 2607610 spaschal /ˈspɑ.ʃəl/ | caution |
| 230 | `ʒ w ə` | 34 (0.17%) | 3 (0.01%) | 10.3 | 2604328 cousuan /ˈkʰuʒ.wən/; 2604618 malaisuadersest /ˈmɑ.leɪʒ.wə.dɚz.ɪst/; 2606070 aisual /ˈeɪʒ.wəl/ | visualization; visualize; visually |
| 231 | `əʊ t #` | 24 (0.12%) | 2 (0.01%) | 10.2 | 2604344 masheprote /ˈmæ.ʃə.pʰrəʊt/; 2604494 plispote /ˈpʰlɪ.spəʊt/; 2605238 infoting /ˈɪn.fəʊt.ɪŋ/ | compote; zygote |
| 232 | `i: d #` | 53 (0.27%) | 5 (0.02%) | 10.1 | 2605147 hagnaneed /ˈhæg.nə.ni:d/; 2605184 ranseeded /ˈræn.si:d.ɪd/; 2605362 olgried /ˈəʊl.gri:d/ | birdied; breastfeed; godspeed |
| 233 | `ɚ m #` | 43 (0.21%) | 4 (0.02%) | 10.1 | 2604321 ithermer /ˈɪ.ðɚm.ɚ/; 2605371 pretrandarms /ˈpʰrɛ.trən.dɚmz/; 2605450 yttorm /ˈɪ.tʰɚm/ | flatworm; hookworm; roundworm |
| 234 | `# ə z` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2606991 azucial /əˈzu.ʃəl/; 2607576 osimen /əˈzɪ.mən/; 2608447 azinnidor /əˈzɪ.nə.dɚ/ | azalea |
| 235 | `eɪ dʒ` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605322 imajilitarsop /ˈɪ.meɪ.dʒə.lə.tɚʒ.əp/; 2605348 overdelftaged /ˈəʊ.vɚˌdɛlf.teɪdʒd/; 2606368 kiplagely /ˈkʰaɪ.pʰleɪdʒ.li:/ | birdcage |
| 236 | `eɪ n t` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2607084 speverpellant /ˌspɛˈvɚ.pʰə.leɪnt/; 2612421 byphemaints /ˈbaɪ.fə.meɪnts/; 2612536 isacetant /ˈɪˌzeɪ.sə.teɪnt/ | maintain |
| 237 | `m eɪ t` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604971 overammolivermate /ˈəʊ.vɚ.əˌmɑ.lə.vɚ.meɪt/; 2605436 kadmatement /ˈkʰɑd.meɪt.mənt/; 2606962 outbamated /ˈaʊtˌbæ.meɪt.əd/ | cremate |
| 238 | `n dʒ ɪ` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605114 tringid /ˈtʰraɪn.dʒɪd/; 2606507 blonjit /ˈblɑn.dʒət/; 2606761 wangiping /ˈwɑn.dʒɪp.ɪŋ/ | fungible |
| 239 | `r ˈaɪ l` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604089 retriles /ˌrɪˈtʰraɪlz/; 2604704 congrild /ˌkʰɑnˈgraɪld/; 2605663 chrile /kʰraɪl/ | rile |
| 240 | `t r eɪ` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604510 hectatrate /ˈhɛk.tʰə.treɪt/; 2606142 pentramer /ˈpɛn.tʰreɪm.ɚ/ | prostrate |
| 241 | `t ˈɚ l` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2605627 iterlings /ɪˈtʰɚ.lɪŋz/; 2606060 reterlules /rɪˈtɚl.julz/; 2606860 terlocks /ˈtʰɚˌlɑks/ | sterling |
| 242 | `ɑ p #` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2606405 catwop /ˈkʰæ.tʰwəp/; 2606434 cuncoping /ˈkʰʌŋ.əp.ɪŋ/; 2607263 wadalesoping /ˈweɪ.dəˌli:.sɑp.ɪŋ/ | airdrop |
| 243 | `ə n tʃ` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604716 concurred /kʰənˈtʃɚd/; 2604949 kruntupe /kʰrənˈtʃup/; 2608147 unchooking /ənˈtʃʊk.ɪŋ/ | concerto |
| 244 | `ˈi: m b` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604148 keymba /ˈkʰi:m.bə/; 2608109 vembons /ˈvi:m.bənz/; 2608732 treambaing /ˈtʰri:m.bə.ɪŋ/ | steamboat |
| 245 | `ˈi: n t` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2606571 rentair /ˈri:n.tɪr/; 2607871 subpalenteva /səˈpʰɑˌli:n.tɪ.və/; 2608305 incintity /ˌɪnˈsi:nt.ə.ti:/ | meantime |
| 246 | `ˈɛ n f` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604457 allenften /əˈlɛn.fən/; 2604521 enfakhay /ˈɛn.fə.keɪ/; 2605890 fenfixayed /ˈfɛn.fə.keɪd/ | tenfold |
| 247 | `m eɪ` | 52 (0.26%) | 5 (0.02%) | 10.0 | 2604627 homasify /ˈɑ.meɪ.sə.faɪ/; 2604842 roatmation /ˈrəʊt.meɪ.ʃən/; 2604971 overammolivermate /ˈəʊ.vɚ.əˌmɑ.lə.vɚ.meɪt/ | bookmaker; cremate; lovemaking |
| 248 | `n eɪ` | 51 (0.26%) | 5 (0.02%) | 9.8 | 2604727 cunatiates /ˈkʰʌ.neɪ.ʃəts/; 2605071 senategangomby /sɪ.neɪ.tə.geɪnˈgəʊm.bi:/; 2606210 lanacia /ˈlæ.neɪ.ʃə/ | chardonnay; coordinated; hallucinate |
| 249 | `m p s` | 32 (0.16%) | 3 (0.01%) | 9.7 | 2604103 tempseem /ˈtʰɛmpˌsi:m/; 2604480 sempstant /ˈsɛmp.stənt/; 2605621 impsives /ˈɪmp.saɪvz/ | campsite; dumpster; jumpsuit |
| 250 | `h ə` | 112 (0.56%) | 12 (0.06%) | 9.4 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604318 wannalyhic /ˈwɑ.nə.lɪ.hək/; 2604529 deverha /ˈdɛ.vɚ.hə/ | exhalation; habitual; hallucinate |
| 251 | `eɪ m #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605830 chimflames /ˈkʰaɪm.fleɪmz/; 2606142 pentramer /ˈpɛn.tʰreɪm.ɚ/; 2608246 fonames /ˈfɔ.neɪmz/ | endgame |
| 252 | `f t ə` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2606771 hideftains /ˌhɪˈdi:f.tənz/; 2606906 epleafta /ɪˈpʰli:f.tʰə/; 2607724 derfetalless /ˈdɚf.təl.ləs/ | chieftain |
| 253 | `h ə #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604529 deverha /ˈdɛ.vɚ.hə/; 2605115 psyha /ˈsaɪ.hə/; 2606345 borhaing /ˈbɚ.hə.ɪŋ/ | piranha |
| 254 | `l aɪ #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604775 percourlies /pʰɚˈkʰɔr.laɪz/; 2606551 smaglying /ˈsmeɪ.glaɪ.ɪŋ/; 2609367 trollies /ˈtʰrɑ.laɪz/ | ally |
| 255 | `r m b` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2606695 carmbeted /ˈkʰɑrm.bɛt.əd/; 2606923 parmbaf /ˈpʰɑrm.bəf/; 2608125 armbalker /ˈɑrmˌbɔk.ɚ/ | armband |
| 256 | `z ɛ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604161 easerracrege /ˈi:.zɪ.rə.kʰɚdʒ/; 2605157 buresenersy /bʊ.rə.zɪˈnɚ.si:/; 2605469 wazesintapeaman /ˈwɑ.zɪˌsɪn.teɪ.pi:.mən/ | representation |
| 257 | `ŋ ə t` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2607465 dinghate /ˈdɪŋ.ət/; 2609627 flingate /ˈflɪŋ.ət/; 2609964 pyzinate /ˈpʰɪ.zɪŋ.ət/ | orangutan |
| 258 | `ɛ t #` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604203 untirambates /ənˈtʰaɪ.ræm.bɛts/; 2604876 horelet /ˈhɔ.ri:.lɪt/; 2606695 carmbeted /ˈkʰɑrm.bɛt.əd/ | sextuplet |
| 259 | `ˈɛ r eɪ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2609592 airay /ˈɛ.reɪ/; 2610589 derays /ˈdɛ.reɪz/; 2610852 peseraying /ˌpʰɪˈzɛ.reɪ.ɪŋ/ | narrator |
| 260 | `l eɪ` | 84 (0.42%) | 9 (0.04%) | 9.3 | 2604260 glelaics /ˈglɛ.leɪks/; 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2604552 cellacella /ˈsɛ.leɪ.sɪ.lə/ | deregulate; discombobulate; laypeople |
| 261 | `ˈi: n d` | 21 (0.10%) | 2 (0.01%) | 9.0 | 2605528 ecleands /ˈɪˌkʰli:ndz/; 2607097 hallendy /həˈli:n.di:/; 2607985 rendous /ˈri:n.dəs/ | fiend; fiendish |
| 262 | `r eɪ` | 72 (0.36%) | 8 (0.04%) | 8.9 | 2604120 sondraled /ˈsɑn.dreɪld/; 2604214 entranges /ˈɑn.treɪndʒ.ɪz/; 2604510 hectatrate /ˈhɛk.tʰə.treɪt/ | dehydrate; draconian; foray |
| 263 | `ɛ l` | 63 (0.32%) | 7 (0.03%) | 8.8 | 2604153 lollelidifens /ˈlɑ.lɪˌlɪ.də.fənz/; 2604207 delilee /dɛˈlɪˌli:/; 2604552 cellacella /ˈsɛ.leɪ.sɪ.lə/ | alleluia; marveled; prequel |
| 264 | `eɪ k` | 37 (0.18%) | 4 (0.02%) | 8.7 | 2604056 ectaics /ˈɪk.tʰeɪks/; 2604260 glelaics /ˈglɛ.leɪks/; 2604469 overlelastadaken /ˈəʊ.vɚ.ləˌlæˌsteɪ.deɪ.kʰən/ | bookmaker; draconian; lovemaking |
| 265 | `s ˈi: l` | 37 (0.18%) | 4 (0.02%) | 8.7 | 2604636 sealed /si:ld/; 2606811 maceilds /məˈsi:ldz/; 2606857 sealstarks /ˈsi:l.stɚks/ | ceiling; conceal; seal |
| 266 | `b ˈɪ ŋ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607458 binks /bɪŋks/; 2608202 tabinging /ˌtʰæˈbɪŋ.ɪŋ/; 2611681 aubing /ˌɔˈbɪŋ/ | bingo |
| 267 | `eɪ l #` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604120 sondraled /ˈsɑn.dreɪld/; 2607066 dinuals /ˈdɪn.weɪlz/; 2607855 issimweal /ˈɪ.ʃəm.weɪl/ | nightingale |
| 268 | `k t i:` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2608914 sictids /ˈsɪk.ti:dz/; 2611234 scycty /ˈsɪk.tʰi:/; 2611866 groksectilest /grəʊkˈsɛk.ti:l.ɪst/ | benedictine |
| 269 | `n eɪ #` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2608487 dinghannay /ˈdɪŋ.ə.neɪ/; 2609153 llanandinnaying /ˈlɑ.nən.di:.neɪ.ɪŋ/; 2609532 misfonnaying /ˌmɪsˈfɑ.neɪ.ɪŋ/ | chardonnay |
| 270 | `n ɪ r` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605967 clineres /ˈkʰlaɪ.nərz/; 2609678 thronirds /ˈθrɔ.nɪrdz/; 2610457 copercutanered /ˈkʰɑ.pʰɚˌkʰʌ.tə.nɪrd/ | nirvana |
| 271 | `p ˈɔ #` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604368 spawing /ˈspɔ.ɪŋ/; 2606465 pawing /ˈpʰɔ.ɪŋ/; 2607672 popaw /ˈpʰɑˌpɔ/ | paw |
| 272 | `ɑ l ə` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607616 holidade /hɑ.ləˈdeɪd/; 2608460 horsalanyaintive /ˌhɔr.sɑ.lənˈjeɪnt.ɪv/; 2609148 hosibalinam /ˈhəʊ.sə.bɑ.lə.næm/ | collocation |
| 273 | `ɔ r ə` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604462 mitorodoming /ˈmɪ.tʰɔ.rə.dəm.ɪŋ/; 2604732 ungouridurster /ˌʌn.gɔ.rəˈdɚ.stɚ/; 2609897 etoramarves /ˈɛ.tɔ.rə.mɚvz/ | reforestation |
| 274 | `ɛ v ə` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2605262 oppevald /ˈɑ.pɛ.vəld/; 2607375 conowshoevevel /ˈkʰɑˌnəʊ.ʃu.vɪ.vəl/ | counterrevolution |
| 275 | `ˈu n t` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604838 nuntruve /ˈnun.truv/; 2607788 pertunetied /pʰɚˈtʃun.ti:d/; 2608586 coontinsis /ˈkʰun.tʰən.səs/ | noontime |
| 276 | `ˈæ l ˈi:` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604017 ampaleenth /əmˈpʰæˌli:nθ/; 2609282 balleverile /ˌbæˈli:.vɪ.rəl/; 2610818 mallete /ˈmæˌli:t/ | allegiances |
| 277 | `ˈəʊ m p` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604700 plompline /ˈpʰləʊm.pʰlən/; 2606776 prompaled /ˈpʰrəʊm.pəld/; 2607475 loampy /ˈləʊm.pʰi:/ | homepage |
| 278 | `d ˈɪ m` | 27 (0.14%) | 3 (0.01%) | 8.2 | 2605379 demelet /ˈdɪ.mə.lət/; 2605637 demorts /ˈdɪ.mɚts/; 2605804 dimistism /ˈdɪ.məst.ɪz.əm/ | dim; diminution; dimple |
| 279 | `eɪ n #` | 27 (0.14%) | 3 (0.01%) | 8.2 | 2604461 prillaning /ˈpʰrɪ.leɪn.ɪŋ/; 2605134 bopanes /ˈbɑ.peɪnz/; 2605532 hotlaned /ˈhɑt.leɪnd/ | boatswain; octane; ptomaine |
| 280 | `f ɛ` | 27 (0.14%) | 3 (0.01%) | 8.2 | 2604400 fedecine /fɛˈdɛ.si:n/; 2604550 federst /fɛˈdɚst/; 2605054 esohazophelenth /ˌɪ.səˈheɪ.zə.fɪ.li:nθ/ | affectation; defect; manifestation |
| 281 | `ɪ tʃ #` | 27 (0.14%) | 3 (0.01%) | 8.2 | 2604092 hoticich /ˈhɑ.tʰi:.sɪtʃ/; 2604836 hostricher /ˈhɑ.strɪtʃ.ɚ/; 2605270 oricommicher /ˌɔˈri:.kʰɑ.mɪtʃ.ɚ/ | eldritch; ostrich; sandwich |
| 282 | `# t ɪ` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2604641 tinholded /tʰɪnˈhəʊld.əd/; 2605498 ticur /tʰɪˈkʰɚ/; 2605567 tisenshisted /tʰɪˈsɛn.ʃəst.ɪd/ | tympanic; tyrannosaurus |
| 283 | `ʒ i:` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2604699 furgy /ˈfɚʒ.i:/; 2605154 matempregied /ˈmæ.tʰɛm.pʰɚʒ.i:d/; 2606217 blusiy /ˈbluʒ.i:/ | adagio; nauseating |
| 284 | `p ə #` | 34 (0.17%) | 4 (0.02%) | 8.0 | 2604068 snegupa /snɪgˈju.pʰə/; 2606439 wralpa /ˈræl.pə/; 2607026 soulpa /ˈsəʊl.pʰə/ | dopa; kappa; poppa |
| 285 | `əʊ n #` | 34 (0.17%) | 4 (0.02%) | 8.0 | 2604252 sleroning /ˈslɛ.rəʊn.ɪŋ/; 2604577 bantronly /ˈbæn.trəʊn.li:/; 2605684 clismons /ˈkʰlaɪz.məʊnz/ | brimstone; cellphone; ketone |
| 286 | `d i: n` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604235 codentral /ˈkʰəʊ.di:n.tʰrəl/; 2607718 bedersuadendy /bɪˈdɚʒ.wə.di:n.di:/; 2609083 exildienth /ˈɪg.zɪl.di:nθ/ | widener |
| 287 | `d ɔ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604801 esilodoresses /ˈɪ.sə.lɑ.dərs.ɪz/; 2605514 somebindortly /səmˈbɪn.dɔrt.li:/; 2606088 bedosspacter /ˈbɪ.dɔ.spəkt.ɚ/ | pompadour |
| 288 | `h ˈæ t` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606114 hatty /ˈhæ.ti:/; 2607185 hatige /ˈhæ.tɪdʒ/; 2607638 hatill /ˈhæˌtʰɪl/ | hat |
| 289 | `k ˈɑ ʃ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2608903 ticosh /tʰɪˈkʰɑʃ/; 2609063 orcosh /ˈɔrˌkʰɑʃ/; 2609780 cautialing /ˈkʰɑ.ʃəl.ɪŋ/ | caution |
| 290 | `k ˈʌ k` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605529 cucalled /ˈkʰʌˌkʰɔld/; 2606032 enicucken /ˈɛ.nɪˌkʰʌ.kən/; 2609362 cucay /ˌkʰʌˈkʰeɪ/ | cuckoo |
| 291 | `m ˈɑ p` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605998 mopincialer /ˈmɑ.pʰɪn.ʃəl.ɚ/; 2607568 moposed /ˈmɑ.pəst/; 2607991 moplenths /ˈmɑ.pli:nθs/ | mop |
| 292 | `p s ˈi:` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604103 tempseem /ˈtʰɛmpˌsi:m/; 2605794 mulpseer /ˈmʌlpˌsi:r/; 2607756 copsields /ˌkʰɑpˈsi:ldz/ | rapeseed |
| 293 | `p ˈɪ v` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606251 spives /spɪvz/; 2608469 soppave /ˌsɑˈpʰɪv/; 2608491 pompiving /pʰəmˈpʰɪˌvɪŋ/ | pivot |
| 294 | `r m p` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605668 plarmpen /ˈpʰlɑrm.pən/; 2606055 carmplosting /ˈkʰɑrm.pləʊst.ɪŋ/; 2607073 marmperts /ˈmɑrm.pʰɚts/ | armpit |
| 295 | `r æ t` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2607959 erratum /ˈɛ.rə.təm/; 2609197 hecratal /ˈhɛ.kʰrə.tʰəl/; 2611781 tenscratins /ˈtʰɛn.skrəˌtʰɪnz/ | rattan |
| 296 | `r ˈæ r` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605823 rarinubvoyel /ˌræˈraɪ.nəb.vɔɪl/; 2605960 rarides /ˈræ.raɪdz/; 2606106 rareetful /ˈræˌri:t.fəl/ | curare |
| 297 | `s b ə` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605819 wrossba /ˈrɔs.bə/; 2607011 bransble /ˈbræns.bəl/; 2608283 liceble /ˈlaɪs.bəl/ | misbegotten |
| 298 | `s ˈɚ m` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605125 surmbaing /ˈsɚm.bə.ɪŋ/; 2608396 esurmotin /ˌɪˈsɚ.mɔ.tɪn/; 2610894 pipsurmevera /pʰɪpˈsɚ.məˌvɛ.rə/ | sermon |
| 299 | `s ˈɚ s` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2609268 sersimals /ˈsɚ.sə.məlz/; 2611960 surcist /ˈsɚ.səst/; 2612496 serstind /ˈsɚ.staɪnd/ | surcease |
| 300 | `t r ɛ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604958 feistrend /ˈfaɪ.strɛnd/; 2607911 dislaustreting /ˌdɪsˈlɔ.strɪt.ɪŋ/; 2607977 astrello /ˈæ.strɛ.ləʊ/ | contrary |
| 301 | `t ɪ tʃ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2607902 ititches /ˈɪ.tɪtʃ.ɪz/; 2608247 foctiches /ˈfɑk.tɪtʃ.əz/; 2611017 doduvectitchly /də.dəˈvɛk.tʰɪtʃ.li:/ | divestiture |
| 302 | `ɔ l #` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604643 refauling /ˈrɪ.fəl.ɪŋ/; 2607240 gerebauls /ˈdʒɛ.rə.bɔlz/; 2607369 lopholed /ˈləʊ.fɔld/ | menthol |
| 303 | `ɪ v ə` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605311 foadivable /ˈfəʊ.dɪ.və.bəl/; 2605623 resherudiva /ˌrɪˈʃɛ.rə.dɪ.və/; 2608408 evagirling /ə.vəˈdʒɚl.ɪŋ/ | equivocation |
| 304 | `ˈi: n s` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606013 steavensaly /stɪˈvi:n.sə.li:/; 2610289 dogiense /dəˈdʒi:ns/; 2611634 obenspushes /əˈbi:nˌspʌʃ.ɪz/ | greenstone |
| 305 | `ˈɚ ʒ` | 94 (0.47%) | 12 (0.06%) | 7.9 | 2604183 tursima /ˈtʰɚʒ.mə/; 2604242 ersiwists /ˈɚʒˌwɪsts/; 2604579 mypersia /məˈpʰɚʒ.ə/ | aspersion; aversion; conversion |
| 306 | `eɪ #` | 115 (0.57%) | 15 (0.07%) | 7.8 | 2604028 siphe /ˈsaɪ.feɪ/; 2604521 enfakhay /ˈɛn.fə.keɪ/; 2605504 dinconrays /ˈdɪŋ.kən.reɪz/ | andante; cachet; chardonnay |
| 307 | `dʒ ə #` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604814 jeonodas /ˈdʒɛ.nɑ.dʒəz/; 2606890 spopronfenja /spə.prənˈfɛn.dʒə/; 2608869 palgias /ˈpʰɑ.dʒəz/ | ninja; nostalgia |
| 308 | `k ə f` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2605128 cophyde /kʰəˈfaɪd/; 2606222 cophornfeded /kʰəˈfɚn.fɛd.ɪd/; 2606289 cophoe /kʰəˈfu/ | francophone; sycophantic |
| 309 | `s ɛ r` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2605219 alecerald /əˈli:.sɛ.rəld/; 2605858 cereed /sɪˈri:d/; 2606581 beericinseral /ˈbɪ.rə.sən.sɛ.rəl/ | corsair; serology |
| 310 | `t ˈi: s` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604371 teastrim /ˈtʰi:.straɪm/; 2605094 teast /tʰi:st/; 2605495 steaster /ˈsti:st.ɚ/ | amniocentesis; teaspoon |
| 311 | `ə n ˈɚ` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2607215 achinergug /ə.kʰəˈnɚ.gəg/; 2609149 reganorliff /rə.gəˈnɚ.ləf/; 2609660 unerd /əˈnɚd/ | entrepreneur; entrepreneurship |
| 312 | `ə v #` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2609507 tunolive /ˈtʰu.nɑ.ləv/; 2610116 frimpive /ˈfrɪm.pʰəv/; 2610301 cochiltisve /kʰəˈkʰi:l.tʰə.zəv/ | olive; percussive |
| 313 | `ˈəʊ l j` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604019 polyees /ˈpʰəʊl.ji:z/; 2604536 oliets /ˈəʊl.jəts/; 2604797 lemoalud /ləˈməʊl.jud/ | imbroglio; magnolia |
| 314 | `k eɪ` | 69 (0.34%) | 9 (0.04%) | 7.6 | 2604341 acacials /ˈeɪ.keɪ.ʃəlz/; 2604517 elemmincation /ɪ.lɛˈmɪŋ.kʰeɪ.ʃən/; 2604521 enfakhay /ˈɛn.fə.keɪ/ | birdcage; casein; chaotic |
| 315 | `t eɪ` | 69 (0.34%) | 9 (0.04%) | 7.6 | 2604056 ectaics /ˈɪk.tʰeɪks/; 2604331 ritchautasy /rəˈtʃaʊ.teɪ.si:/; 2604559 sentasentias /ˈsɛn.tʰeɪˌsɛn.ʃəz/ | andante; apostate; detainee |
| 316 | `# ˈɛ t` | 25 (0.13%) | 3 (0.01%) | 7.6 | 2604001 etasimal /ˌɛˈtʰeɪʒ.məl/; 2605139 etantly /ˈɛ.tʰənt.li:/; 2605645 etibe /ˈɛˌtʰaɪb/ | etiquette; etymological; etymology |
| 317 | `ɔɪ #` | 25 (0.13%) | 3 (0.01%) | 7.6 | 2604066 stegenemeroy /ˈsti:.dʒə.ni:.mɪ.rɔɪ/; 2604609 mackoyment /ˈmæ.kʰɔɪ.mənt/; 2606207 usurpoy /ˈju.sɚ.pɔɪ/ | envoy; killjoy; viceroy |
| 318 | `ʃ i: #` | 111 (0.56%) | 15 (0.07%) | 7.5 | 2604020 suplashy /ˌsuˈpʰleɪ.ʃi:/; 2604074 quashy /ˈkʰweɪ.ʃi:/; 2604484 trashy /ˈtʰreɪ.ʃi:/ | ashy; bushy; cushy |
| 319 | `# ˈɪ ʃ` | 39 (0.20%) | 5 (0.02%) | 7.5 | 2604978 issage /ˈɪ.ʃədʒ/; 2605205 issonment /ˈɪ.ʃən.mənt/; 2605974 itioned /ˈɪ.ʃənd/ | issuance; issue; issued |
| 320 | `ɚ s #` | 46 (0.23%) | 6 (0.03%) | 7.5 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604064 mutners /ˈmʌt.nɚs/; 2604728 rexcersed /ˈrɛk.sɚst/ | commerce; converse; gamekeepers |
| 321 | `ɚ b #` | 24 (0.12%) | 3 (0.01%) | 7.3 | 2604435 priftwurb /ˈpʰraɪf.tʰwɚb/; 2605956 barewerb /ˈbɑr.wɚb/; 2607628 manaerb /ˈmæ.nɚb/ | adverb; proverb; suburb |
| 322 | `b ˈeɪ n` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2605013 bange /beɪndʒ/; 2605158 bainifive /ˈbeɪ.nə.faɪv/; 2606373 baint /beɪnt/ | bane; urbane |
| 323 | `k ˈɪ s` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2605876 chisk /kʰɪsk/; 2606035 chispol /ˈkʰɪˌspɔl/; 2606562 chiscrum /ˈkʰɪ.skrəm/ | anarchist; kiss |
| 324 | `m ɛ r` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604066 stegenemeroy /ˈsti:.dʒə.ni:.mɪ.rɔɪ/; 2604567 autermereped /ˈɔ.tɚ.mɪ.rɪpt/; 2605524 plomerielous /ˌpləʊ.mɪˈri:l.əs/ | americium; meritocracy |
| 325 | `p ˈɚ ʒ` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604579 mypersia /məˈpʰɚʒ.ə/; 2608082 maypersion /meɪˈpʰɚʒ.ən/; 2609077 ripomporsuest /rə.pʰəmˈpʰɚʒ.wəst/ | aspersion; dispersion |
| 326 | `t i: l` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2606965 ovephetild /ˈʌ.və.fɛ.tʰi:ld/; 2611342 thasuatelding /ˈθeɪʒ.wə.ti:ld.ɪŋ/; 2611467 netasubonotild /nəˈtʰeɪ.sə.bɑ.nə.ti:ld/ | multilayered; multilingual |
| 327 | `ɛ r ˈi:` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604177 flairetes /flɛˈri:ts/; 2605015 airymorts /ɛˈri:.mɚts/; 2605569 barieving /bɛˈri:v.ɪŋ/ | library; margaritas |
| 328 | `b ˈɚ m` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604885 bermowader /ˈbɚ.məˌweɪd.ɚ/; 2608081 peeborm /ˌpʰi:ˈbɚm/; 2612917 bermoncal /ˈbɚ.mən.kəl/ | berm |
| 329 | `d ˈɚ s` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604550 federst /fɛˈdɚst/; 2604732 ungouridurster /ˌʌn.gɔ.rəˈdɚ.stɚ/; 2606353 rontidersling /rɑn.təˈdɚ.səl.ɪŋ/ | durst |
| 330 | `eɪ dʒ #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605348 overdelftaged /ˈəʊ.vɚˌdɛlf.teɪdʒd/; 2606368 kiplagely /ˈkʰaɪ.pʰleɪdʒ.li:/; 2608495 cognaging /ˈkʰəʊ.neɪdʒ.ɪŋ/ | birdcage |
| 331 | `k ˈɚ m` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604486 curmilfate /ˈkʰɚ.məl.feɪt/; 2606632 curmiding /ˈkʰɚ.məd.ɪŋ/; 2610411 acurminop /əˈkʰɚ.mə.nəp/ | skirmish |
| 332 | `l i: t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604786 dilitude /ˈdaɪ.li:.tud/; 2605062 wacclete /ˈwɑ.kʰli:t/; 2606858 toplete /ˈtʰəʊ.pʰli:t/ | decathlete |
| 333 | `m p ɪ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604556 tomendempage /tʰɑ.mənˈdɛm.pʰɪdʒ/; 2604592 bimpeld /ˈbaɪm.pɪld/; 2605056 bychampingal /ˌbaɪ.keɪmˈpʰɪŋ.əl/ | impish |
| 334 | `m ˈi: s` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605783 meased /mi:st/; 2607007 mymieces /məˈmi:s.ɪz/; 2612443 mecish /ˈmi:.sɪʃ/ | paramecium |
| 335 | `m ˈɪ g` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604284 migive /ˈmɪ.gɪv/; 2604629 vuffamygmal /və.fəˈmɪg.məl/; 2608259 mignaring /ˈmɪg.nɚ.ɪŋ/ | fumigating |
| 336 | `n d eɪ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604265 slandates /ˈsleɪn.deɪts/; 2604424 escrendately /ˈɪ.skrɪn.deɪt.li:/; 2611404 dendasion /ˈdɪn.deɪʒ.ən/ | sundae |
| 337 | `n ɚ s` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604064 mutners /ˈmʌt.nɚs/; 2605308 snersirs /snɚˈsɚz/; 2606666 pannersetards /ˈpʰæ.nɚ.si:.tɚdz/ | cornerstone |
| 338 | `n ɪ l` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604370 anilachmas /ˈæ.nɪ.lək.məz/; 2607894 echnilanseyes /ˈɪk.nə.lən.saɪz/; 2611574 clunilanes /ˈkʰlu.nəˌleɪnz/ | nonelectrical |
| 339 | `n ˈeɪ n` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604872 unanged /əˈneɪndʒd/; 2609078 chinange /ˈtʃɪˌneɪndʒ/; 2611256 benantermes /bɪˈneɪn.tʰɚ.mi:z/ | inane |
| 340 | `p ɛ r` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604234 eperisan /ˈɛ.pɛ.rɪ.zən/; 2607429 paracigours /pʰɛ.rəˈsɪg.jɔrz/; 2613386 bedepair /ˈbɪˌdi:.pʰɪr/ | paranormal |
| 341 | `r u #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605048 fogisrus /fɑˈdʒɪs.ruz/; 2605579 erprus /ˈɚ.pruz/; 2607216 airearu /ɛˈrɪ.ru/ | ecru |
| 342 | `s t eɪ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2610094 chrystacias /ˈkʰrɪ.steɪ.ʃəz/; 2613576 destasodivan /ˈdɪ.steɪ.sɔ.dɪ.vən/; 2616060 etistages /ɛˈtɪ.steɪdʒ.ɪz/ | apostate |
| 343 | `s ˈi: tʃ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606348 bornseeches /ˈbɔrnˌsi:tʃ.əz/; 2610454 conseech /kʰənˈsi:tʃ/; 2611081 seech /si:tʃ/ | beseech |
| 344 | `z ɚ t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2609684 streserting /ˈstrɪ.zɚt.ɪŋ/; 2611133 dureserts /ˈdʊˌrɛ.zɚts/; 2611891 zirtick /zɚˈtʰɪk/ | desert |
| 345 | `ə b ɚ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2607288 illiberster /ˈɪ.lə.bɚst.ɚ/; 2608723 arshiberdests /ɑr.ʃə.bɚˈdɛsts/; 2609313 stachabyrf /ˈstæ.ʃə.bɚf/ | caliber |
| 346 | `ə n æ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604093 edantopromerconamose /ɪ.dən.təˈpʰrəʊ.mɚ.kə.næ.məʊz/; 2604431 fornanatum /ˈfɔr.nə.næ.təm/; 2608164 fielodanagon /ˈfi:.lə.də.næ.gən/ | unambiguously |
| 347 | `ɪ f #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604493 hallipiff /ˈhæ.li:.pəf/; 2604977 alatiff /ˈæ.lə.tɪf/; 2608257 kelanouff /ˈkʰeɪ.lə.nəf/ | handkerchief |
| 348 | `ˈaɪ f t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604433 vifetida /ˈvaɪf.tɪ.də/; 2604435 priftwurb /ˈpʰraɪf.tʰwɚb/; 2609672 diftonnyld /ˈdaɪf.tʰɑ.ni:ld/ | lifetime |
| 349 | `ˈæ n ˈi:` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605190 kranee /ˈkʰræˌni:/; 2605566 scraneve /ˈskræˌni:v/; 2606402 annead /ˈæˌni:d/ | ranee |
| 350 | `ˈɔ r ˈæ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2608992 assorahal /ˌæˌsɔˈræ.əl/; 2610351 poranting /ˈpʰɔˌrænt.ɪŋ/; 2610360 froracks /ˈfrɔˌræks/ | borax |
| 351 | `ˈɚ l ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604659 surliffs /ˈsɚ.ləfs/; 2607580 merlances /ˈmɚ.ləns.əz/; 2608013 perlepothawory /pʰɚ.ləˌpʰɔˈtʰɔ.ɔr.i:/ | superlative |
| 352 | `ˈɪ t ˈi:` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606235 reteed /ˈrɪˌtʰi:d/; 2608650 litteep /ˈlɪˌtʰi:p/; 2610597 bitine /ˈbɪˌtʰi:n/ | shitty |
| 353 | `f aɪ` | 65 (0.33%) | 9 (0.04%) | 7.2 | 2604025 nophiling /ˈnɑ.faɪl.ɪŋ/; 2604070 delocoffunfib /də.lə.kɔˈfʌn.faɪb/; 2604193 infirind /ˌɪn.faɪˈraɪnd/ | crossfire; dehumidify; emulsify |
| 354 | `b ə #` | 51 (0.26%) | 7 (0.03%) | 7.2 | 2604148 keymba /ˈkʰi:m.bə/; 2604211 lurturpambas /ˈlɚ.tʃu.pʰæm.bəz/; 2604285 contimuba /kənˈtʰɪ.mə.bə/ | amoeba; jojoba; mamba |
| 355 | `ˈi: l d` | 125 (0.63%) | 18 (0.09%) | 7.1 | 2604027 hadield /ˈhæˌdi:ld/; 2604042 outhelded /ˈaʊtˌhi:ld.əd/; 2604450 dhabield /ˌdɑˈbi:ld/ | afield; airfield; backfield |
| 356 | `# ˈɪ t` | 50 (0.25%) | 7 (0.03%) | 7.0 | 2604221 etound /ˌɪˈtʰaʊnd/; 2604645 itwosted /ˈɪ.tust.ɪd/; 2605450 yttorm /ˈɪ.tʰɚm/ | interpolate; interpolation; it |
| 357 | `d ɚ t` | 23 (0.12%) | 3 (0.01%) | 7.0 | 2604749 amaidertic /æˈmeɪ.dɚ.tɪk/; 2604779 overpederticed /ˈəʊ.vɚˌpʰɛ.dɚ.təst/; 2605328 vandertal /ˌvɑnˈdɚt.əl/ | undertake; undertone; undertow |
| 358 | `t eɪ n` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605670 mitaned /ˈmɪ.teɪnd/; 2611083 detaingy /ˈdɪ.teɪn.gi:/; 2611090 cytains /ˈsaɪ.tʰeɪnz/ | detainee; octane |
| 359 | `t ɪ r` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2604806 ethempetere /ˌɛˈθi:m.pʰə.tɪr/; 2606571 rentair /ˈri:n.tɪr/; 2608380 rantairer /ˈræn.tər.ɚ/ | bacteriology; tyrannosaurus |
| 360 | `t ˈɪ v` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605153 tives /tʰɪvz/; 2605807 remitiver /ˌrɪ.məˈtʰɪ.vɚ/; 2606744 berctives /bɚkˈtʰɪvz/ | associative; insectivorous |
| 361 | `ɚ θ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2608084 radorthity /ˌræˈdɚθ.ɪ.ti:/; 2608956 inadorsireth /ɪˌneɪˈdɚʒ.ɚθ/; 2610223 atherths /ˈæ.ðɚθs/ | afterthought; neanderthal |
| 362 | `t ɑ` | 35 (0.17%) | 5 (0.02%) | 6.7 | 2604312 detolingible /ˈdɪ.tʰɑˌlɪn.dʒə.bəl/; 2604438 guntoctenttion /ˌgʌn.tɑkˈtʰɛnt.ʃən/; 2604556 tomendempage /tʰɑ.mənˈdɛm.pʰɪdʒ/ | costar; futon; krypton |
| 363 | `l b ə` | 22 (0.11%) | 3 (0.01%) | 6.7 | 2605017 ankrulbans /ˈæŋ.kʰrəl.bənz/; 2606973 albalind /ˈæl.bə.laɪnd/; 2607082 rollbumism /ˈrəʊl.bəm.əz.əm/ | albacore; albatross; album |
| 364 | `n aɪ` | 22 (0.11%) | 3 (0.01%) | 6.7 | 2604615 nidope /naɪˈdəʊp/; 2605600 nildsic /naɪldˈsɪk/; 2605799 idernite /ˈɪ.dɚ.naɪt/ | dehumanize; nitration; penile |
| 365 | `tʃ ə #` | 22 (0.11%) | 3 (0.01%) | 6.7 | 2604606 smatcha /ˈsmæ.tʃə/; 2604986 dacha /ˈdɑ.tʃə/; 2606967 brosthas /ˈbrəʊs.tʃəz/ | betcha; dacha; gotcha |
| 366 | `n æ` | 28 (0.14%) | 4 (0.02%) | 6.6 | 2604036 slenadorffed /ˈslɛ.nə.dɚft/; 2604093 edantopromerconamose /ɪ.dən.təˈpʰrəʊ.mɚ.kə.næ.məʊz/; 2604431 fornanatum /ˈfɔr.nə.næ.təm/ | gonad; monad; unambiguous |
| 367 | `v eɪ` | 28 (0.14%) | 4 (0.02%) | 6.6 | 2606341 rescavayed /ˌrɪˈskɑ.veɪd/; 2606343 merhivated /ˈmɚ.hə.veɪt.ɪd/; 2607670 siveaes /ˈsɪ.veɪz/ | motivator; ovate; vacation |
| 368 | `ˈɪ k l` | 28 (0.14%) | 4 (0.02%) | 6.6 | 2604038 ecallies /ˈɪˌkʰli:z/; 2605528 ecleands /ˈɪˌkʰli:ndz/; 2607851 decleal /ˈdɪˌkli:l/ | acyclovir; bicyclist; bricklayer |
| 369 | `p ɛ` | 59 (0.29%) | 9 (0.04%) | 6.5 | 2604134 pebbenned /pʰɪˈbɛnd/; 2604234 eperisan /ˈɛ.pɛ.rɪ.zən/; 2604390 apemaniserble /ˈeɪ.pɛ.mə.nə.zɚ.bəl/ | expectation; paranormal; pecuniary |
| 370 | `ɚ t #` | 90 (0.45%) | 14 (0.07%) | 6.5 | 2604032 garbert /ˈgɑr.bɚt/; 2604067 bedumperts /ˌbɪˈdʌm.pʰɚts/; 2604188 deptalert /ˈdɛp.tə.lɚt/ | advert; comfort; concert |
| 371 | `d ˈɪ ŋ` | 40 (0.20%) | 6 (0.03%) | 6.5 | 2605069 dingon /ˈdɪŋ.gən/; 2605491 dingicking /ˈdɪŋ.gɪk.ɪŋ/; 2605504 dinconrays /ˈdɪŋ.kən.reɪz/ | ding; dinghy; dingle |
| 372 | `b ʊ` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604380 gorabbabud /gɔˈræ.bə.bʊd/; 2604584 greebookment /ˈgri:.bʊk.mənt/; 2605157 buresenersy /bʊ.rə.zɪˈnɚ.si:/ | bourgeois; playbook |
| 373 | `k t ˈi:` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2606269 bactiltone /ˈbækˌtʰi:l.təʊn/; 2608181 ractine /ˈrækˌtʰi:n/; 2608569 pockteel /ˌpʰɑkˈtʰi:l/ | abductee; inductee |
| 374 | `l ɛ r` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604177 flairetes /flɛˈri:ts/; 2605599 bleroided /blɛˈrɔɪd.əd/; 2608574 kohlairessed /ˈkʰɔ.lɪ.reɪst/ | clairvoyance; clairvoyant |
| 375 | `ə g #` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604478 contrug /ˈkʰɑn.trəg/; 2605585 airemug /ˈɛ.ri:.məg/; 2608277 postogful /ˈpʰɔ.stəg.fəl/ | bedbug; stinkbug |
| 376 | `ˈɚ t ɚ` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2605791 furtering /ˈfɚ.tʰɚ.ɪŋ/; 2606371 urternive /ɚˈtʰɚn.ɪv/; 2607486 curtersuin /ˈkʰɚ.tɚ.swən/ | converter; perturbation |
| 377 | `b ɛ` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2604203 untirambates /ənˈtʰaɪ.ræm.bɛts/; 2604840 velubeviler /ˈvɛ.lʌ.bɛ.vəl.ɚ/; 2605235 berrovon /bɛˈrəʊ.vən/ | benzene; ibex; quantifiable |
| 378 | `r ˈi: p` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2604326 reeps /ri:ps/; 2604760 repshaying /ˈri:pˌʃeɪ.ɪŋ/; 2605280 wreapos /ˈri:ˌpʰəʊz/ | creep; creepy; reap |
| 379 | `k ə k` | 20 (0.10%) | 3 (0.01%) | 6.1 | 2604729 cocripiqular /kʰəˈkʰrɪ.pi:.kʰlɚ/; 2605525 cocatercon /kʰə.kəˈtʰɚ.kən/; 2608496 cocritates /kʰə.krəˈtʰeɪts/ | cacao; cocoon; hierarchical |
| 380 | `l eɪ #` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2611279 earlays /ˈɚ.leɪz/; 2612425 talayed /ˈtʰæ.leɪd/; 2613051 pimpelayed /ˈpʰɪm.pʰə.leɪd/ | parlay; tabbouleh |
| 381 | `ˈæ p ʃ` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2604034 saptiom /ˈsæp.ʃəm/; 2606689 thaption /ˈθæp.ʃən/; 2609219 lapshas /ˈlæp.ʃəz/ | contraption; snapshot |
| 382 | `b ɔ` | 25 (0.13%) | 4 (0.02%) | 5.9 | 2605635 mamboring /ˈmæm.bɔr.ɪŋ/; 2607240 gerebauls /ˈdʒɛ.rə.bɔlz/; 2608243 ribbaws /ˈrɪ.bɔz/ | ballgame; bordello; cyborg |
| 383 | `i: l` | 87 (0.43%) | 15 (0.07%) | 5.9 | 2604843 overescenogiels /ˈəʊ.vɚˌɛ.sə.nə.dʒi:lz/; 2604876 horelet /ˈhɔ.ri:.lɪt/; 2605419 lamissaralded /læ.məˈsɛ.ri:ld.ɪd/ | berrylike; dixieland; fairyland |
| 384 | `eɪ m` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2605056 bychampingal /ˌbaɪ.keɪmˈpʰɪŋ.əl/; 2605830 chimflames /ˈkʰaɪm.fleɪmz/; 2606142 pentramer /ˈpɛn.tʰreɪm.ɚ/ | amen; amoral; endgame |
| 385 | `v ɛ` | 30 (0.15%) | 5 (0.02%) | 5.8 | 2605108 povetano /ˈpʰəʊ.vɪ.tə.nəʊ/; 2605536 ponovesses /ˈpʰɑ.nə.vɛs.əz/; 2606014 venalgies /vɛˈneɪl.gi:z/ | marveled; variability; vendetta |
| 386 | `i: d` | 85 (0.42%) | 15 (0.07%) | 5.8 | 2604587 anedicet /ˈæ.ni:ˌdi:.ʃət/; 2605147 hagnaneed /ˈhæg.nə.ni:d/; 2605184 ranseeded /ˈræn.si:d.ɪd/ | antidepressant; bandleader; birdied |
| 387 | `aɪ d #` | 24 (0.12%) | 4 (0.02%) | 5.7 | 2604827 erfiding /ˈɚ.faɪd.ɪŋ/; 2605960 rarides /ˈræ.raɪdz/; 2607422 orliding /ˈɔr.laɪd.ɪŋ/ | chloride; hydroxide; monoxide |
| 388 | `ˈɔ #` | 154 (0.77%) | 28 (0.13%) | 5.7 | 2604158 bothaw /ˈbɑˌðɔ/; 2604243 haw /hɔ/; 2604368 spawing /ˈspɔ.ɪŋ/ | bylaw; caw; chainsaw |
| 389 | `# ˈɑ t` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605292 autanogic /ˈɑˌtʰeɪ.nə.dʒɪk/; 2605798 otterces /ˈɑ.tʰɚs.əz/; 2606830 ottavoy /ˈɑ.təˌvɔɪ/ | otter; ottoman |
| 390 | `aʊ t` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605118 romaloutly /ˈrəʊ.mə.laʊt.li:/; 2607471 hymederldout /ˈhaɪ.mɛ.dɚl.daʊt/; 2608112 kowtrosa /kʰaʊˈtʰrəʊ.sə/ | outlandish; shootout |
| 391 | `d aʊ` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2606281 attrilledows /ə.tʰrɪˈlɛ.daʊz/; 2607471 hymederldout /ˈhaɪ.mɛ.dɚl.daʊt/; 2609853 downtises /daʊnˈtʰi:z.ɪz/ | downbeat; downwind |
| 392 | `r d s` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2607077 hardstiking /ˈhɑrd.sti:k.ɪŋ/; 2607714 scardset /ˈskɑrdˌsɛt/; 2609069 ardscode /ˈɑrd.skəʊd/ | hardscrabble; yardstick |
| 393 | `s eɪ` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605538 rexanges /ˈrɛk.seɪndʒ.ɪz/; 2609156 stresayed /ˈstrɛ.seɪd/; 2611702 blasay /ˈblæ.seɪ/ | daresay; ponce |
| 394 | `t ˈɚ k` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604113 mulwoltercaling /məl.wʊlˈtʰɚ.kəl.ɪŋ/; 2605525 cocatercon /kʰə.kəˈtʰɚ.kən/; 2607006 adstork /ədˈstɚk/ | turkey; turquoise |
| 395 | `ˈæ n f` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604596 ranfringer /ˈræn.frɪŋ.ɚ/; 2605326 lanforded /ˈlæn.fɚd.ɪd/; 2605715 glanfin /ˈglæn.fən/ | fanfare; manfully |
| 396 | `ˈeɪ ʃ i:` | 34 (0.17%) | 6 (0.03%) | 5.5 | 2604020 suplashy /ˌsuˈpʰleɪ.ʃi:/; 2604074 quashy /ˈkʰweɪ.ʃi:/; 2604484 trashy /ˈtʰreɪ.ʃi:/ | emaciate; fellatio; glaciate |
| 397 | `k ə g` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2604703 acogursa /ˈeɪ.kə.gɚ.sə/; 2605812 schagons /skəˈgɑnz/; 2607280 cogovin /kəˈgəʊˌvɪn/ | recognition; recognizably; recognize |
| 398 | `k ˈu s` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2604588 undelcoosed /ənˈdɛlˌkʰust/; 2604820 outcoosting /ˈaʊtˌkʰust.ɪŋ/; 2607401 coos /kʰus/ | acoustic; acoustically; coos |
| 399 | `k ˈæ k` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2604417 scacles /ˈskæ.kəlz/; 2604687 renocacal /ri:ˌnəʊˈkʰæ.kəl/; 2605485 cacton /ˈkʰæk.tən/ | cackle; cactus; khakis |
| 400 | `t ɚ dʒ` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2604767 atergem /ˈæ.tʰɚˌdʒɛm/; 2605639 patordged /ˈpʰeɪ.tʰɚdʒd/; 2607675 sacturgemed /ˈsæk.tʰɚ.dʒəmd/ | interject; interjection; liturgy |
