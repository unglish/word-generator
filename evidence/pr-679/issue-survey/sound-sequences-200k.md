# Sound sequence report

- **Generator.** `generateWord({ seed })` at revision `a7d105f80bc16eabfd8c6df93a0d0126481f45ba`, English's default config.
- **Sample.** The lexical roots of 200000 words, seeds 0 to 199999.
- **Dictionary.** The 20848 roots of the aligned corpus, SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090`, one vote each. The fitted writer tables were fitted from the same corpus.
- **Syllables.** Both sides are split again by one parser: a consonant run between two vowels gives the next syllable its longest tail that starts at least 3 dictionary roots. It keeps the corpus's split in 20848 of 20848 dictionary roots and the generator's in 200000 of 200000 sample roots.
- **Sequences.** Two or three symbols in a row, a symbol being a phoneme id or the root's edge `#`. Only sequences that touch the edge or cross a syllable or slot boundary count. `ˈ` marks a vowel with primary or secondary stress; a vowel without it is unstressed. Each side counts the roots that hold a sequence, once per root.
- **Ranking.** Sequences in at least 10 sample roots, by ratio: the sample's share of roots over the dictionary's, each count plus 0.5, so a sequence the dictionary lacks ranks by its own count. Ties go to the larger count, then the sequence.
- **Vowels the dictionary lacks.** `ˈɜ` (22 sample roots), `ʌ` (2 sample roots). No dictionary root has these, so a sequence with one ranks on that alone; the table marks it °. Check whether the two sides write one sound two ways before reading those rows.
- **Use.** A guide for review packets, not a gate.

## Top 100 of 12830 sequences

| Rank | Sequence | Generated roots | Dictionary roots | Ratio | Generated examples | Dictionary examples |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | `p r ˈʌ` | 284 (0.14%) | 0 (0.00%) | 59.3 | 485 pronfurbassed /ˈpʰrʌn.fɚ.bəst/; 866 prud /pʰrʌd/; 1025 prunchaser /ˈpʰrʌn.tʃəs.ɚ/ |  |
| 2 | `# ˈɪ k` | 267 (0.13%) | 0 (0.00%) | 55.8 | 86 eccatived /ˈɪ.kə.tɪvd/; 1828 eccablor /ˈɪ.kə.blɚ/; 3223 icked /ɪkt/ |  |
| 3 | `ˈeɪ ʃ ˈɪ` | 209 (0.10%) | 0 (0.00%) | 43.7 | 823 raciouged /ˈreɪˌʃɪdʒd/; 1864 zeship /ˈzeɪˌʃɪp/; 3071 deship /ˈdeɪˌʃɪp/ |  |
| 4 | `h ə n` | 187 (0.09%) | 0 (0.00%) | 39.1 | 1277 handole /hənˈdəʊl/; 2746 hanfivacy /hənˈfɪ.və.si:/; 3010 henetices /həˈnɛ.tʰəs.ɪz/ |  |
| 5 | `ˈɛ h` | 184 (0.09%) | 0 (0.00%) | 38.5 | 37 tehates /ˈtʰɛ.həts/; 246 allehied /ˌæˈlɛ.hi:d/; 911 succehaled /səˈtʃɛ.həld/ |  |
| 6 | `r ˈʌ l` | 181 (0.09%) | 0 (0.00%) | 37.8 | 1299 trules /tʰrʌlz/; 2196 rerulyivenicly /ˌrɪˈrʌl.jɪv.nɪk.li:/; 7114 drullied /ˈdrʌ.li:d/ |  |
| 7 | `t w ə` | 172 (0.09%) | 0 (0.00%) | 36.0 | 1404 rulitwaboarer /ˈru.lɪ.twəˌbɔr.ɚ/; 2234 bestewel /ˈbɪs.twəl/; 3793 twagized /tʰwəˈdʒaɪzd/ |  |
| 8 | `# ˈeɪ ʃ` | 171 (0.09%) | 0 (0.00%) | 35.8 | 3236 ations /ˈeɪ.ʃənz/; 4878 atial /ˈeɪ.ʃəl/; 5301 inassured /ˌɪnˈeɪ.ʃɚd/ |  |
| 9 | `l ɪ v` | 166 (0.08%) | 0 (0.00%) | 34.7 | 770 unclupliver /ˌʌnˈkʰlu.plɪv.ɚ/; 867 whempolive /wɛmˈpʰɑ.lɪv/; 897 delicklive /ˈdɛ.lə.kʰlɪv/ |  |
| 10 | `s w ə` | 164 (0.08%) | 0 (0.00%) | 34.3 | 313 ressuancing /ˈrɛ.swəns.ɪŋ/; 1343 bassualing /ˈbæ.swəl.ɪŋ/; 5303 refotessuals /ˌrɪ.fəʊˈtʰɛ.swəlz/ |  |
| 11 | `# ˈɪ p` | 157 (0.08%) | 0 (0.00%) | 32.8 | 49 epshering /ˈɪp.ʃɚ.ɪŋ/; 2872 ineptastrean /ˌɪnˈɪp.tə.strɪn/; 3033 eples /ˈɪ.pʰəlz/ |  |
| 12 | `b ˈæ m` | 157 (0.08%) | 0 (0.00%) | 32.8 | 239 bammer /ˈbæm.ɚ/; 1433 bams /bæmz/; 3758 bammo /ˈbæˌməʊ/ |  |
| 13 | `ʒ m ə` | 153 (0.08%) | 0 (0.00%) | 32.0 | 3538 syndethissimen /ˌsɪn.dəˈθɪʒ.mən/; 4022 frismas /ˈfrɪʒ.məz/; 6340 semillusimus /sə.mi:ˈluʒ.məs/ |  |
| 14 | `ŋ ə n` | 149 (0.07%) | 0 (0.00%) | 31.2 | 973 imbunonly /ˌɪmˈbʌŋ.ən.li:/; 2002 assingan /ˈæˌsɪŋ.ən/; 4478 pringan /ˈpʰrɪŋ.ən/ |  |
| 15 | `i: ʃ` | 144 (0.07%) | 0 (0.00%) | 30.1 | 1013 airatretion /ɛˈreɪ.tri:.ʃən/; 1178 moretioning /ˈmɔ.ri:.ʃən.ɪŋ/; 2248 crescessal /kʰri:ˈʃɛs.əl/ |  |
| 16 | `ˈɛ r ˈæ` | 143 (0.07%) | 0 (0.00%) | 29.9 | 1365 buravatome /ˌbɛˈræ.vəˌtʰəʊm/; 1786 airab /ˈɛˌræb/; 3514 peradded /ˈpʰɛˌræd.ɪd/ |  |
| 17 | `# ɪ z` | 139 (0.07%) | 0 (0.00%) | 29.1 | 1478 esict /əˈzɪkt/; 1832 essact /ɪˈzɑkt/; 3666 ysine /ɪˈzi:.ni:/ |  |
| 18 | `ʃ ˈɪ k` | 139 (0.07%) | 0 (0.00%) | 29.1 | 483 issecollasic /ˌɪˌʃɪ.kəˈlæ.zɪk/; 1889 rushicking /ˈrʌˌʃɪk.ɪŋ/; 1903 sycticnes /sɪkˈʃɪk.ni:z/ |  |
| 19 | `h ˈɑ n` | 136 (0.07%) | 0 (0.00%) | 28.5 | 219 sihan /ˈsi:ˌhɑn/; 892 hontensions /ˌhɑnˈtʰɛn.ʃənz/; 2624 honstrying /ˈhɑn.stri:.ɪŋ/ |  |
| 20 | `w ɚ #` | 400 (0.20%) | 1 (0.00%) | 27.8 | 776 mentinquered /ˈmɛn.tɪŋ.kwɚd/; 1908 creadayberwer /kri:ˈdeɪ.bɚ.wɚ/; 2241 denacquers /ˈdɛ.nə.kwɚz/ | thundershower |
| 21 | `# ˈɪ v` | 128 (0.06%) | 0 (0.00%) | 26.8 | 153 evock /ˈɪˌvɑk/; 913 evings /ˈɪ.vɪŋz/; 2920 evoil /ˈɪˌvɔɪl/ |  |
| 22 | `ˈɪ h` | 125 (0.06%) | 0 (0.00%) | 26.2 | 222 skihics /ˈskɪ.hɪks/; 472 veehling /ˈvɪ.həl.ɪŋ/; 797 relehalate /ri:ˈlɪ.hə.lət/ |  |
| 23 | `k w ˈu` | 124 (0.06%) | 0 (0.00%) | 26.0 | 409 squued /skwud/; 3290 schwounchardly /ˈskwun.tʃɚd.li:/; 5746 scuute /skwut/ |  |
| 24 | `s ɪ ʃ` | 123 (0.06%) | 0 (0.00%) | 25.7 | 888 fesseshawl /ˈfɛ.səˌʃɔl/; 3509 sceshite /sɪˈʃaɪt/; 4904 womoncishing /wəˈmɑn.sɪʃ.ɪŋ/ |  |
| 25 | `ɚ b ə` | 123 (0.06%) | 0 (0.00%) | 25.7 | 485 pronfurbassed /ˈpʰrʌn.fɚ.bəst/; 815 orcerble /ˈɔr.sɚ.bəl/; 1594 covestrackerble /ˌkʰʌ.vəˈstræ.kɚ.bəl/ |  |
| 26 | `# w u` | 121 (0.06%) | 0 (0.00%) | 25.3 | 901 whobassassigns /wuˈbæ.səˌsaɪnz/; 2426 wodaisinvish /wuˌdeɪˈzɪn.vɪʃ/; 2528 woubanity /wuˈbeɪn.ə.ti:/ |  |
| 27 | `k ˈæ g` | 119 (0.06%) | 0 (0.00%) | 24.9 | 278 kagnanter /ˈkʰæg.nənt.ɚ/; 1791 cagging /ˈkʰæg.ɪŋ/; 2454 caggent /ˈkʰæ.gənt/ |  |
| 28 | `l ˈæ l` | 118 (0.06%) | 0 (0.00%) | 24.7 | 616 melallon /məˈlæ.lən/; 3138 lalayst /ˈlæˌlaɪst/; 4655 blalleter /ˈblæ.lət.ɚ/ |  |
| 29 | `# ˈəʊ s` | 117 (0.06%) | 0 (0.00%) | 24.5 | 292 reosics /ˌrɪˈəʊ.sɪks/; 864 oasted /ˈəʊst.ɪd/; 1218 osalipping /ˈəʊ.səˌlɪp.ɪŋ/ |  |
| 30 | `ʒ m` | 351 (0.18%) | 1 (0.00%) | 24.4 | 1366 crisatimered /kʰrɪˈzeɪʒ.mɚd/; 1887 dedusimeral /dɪˌduʒˈmɚ.əl/; 2333 nournosimeral /nɚˌnəʊʒˈmɚ.əl/ | cashmere |
| 31 | `m ˈɪ p` | 116 (0.06%) | 0 (0.00%) | 24.3 | 1448 miplics /ˈmɪ.pʰlɪks/; 2928 remyptors /rɪˈmɪp.tʰɚz/; 4780 hacmips /ˈhækˌmɪps/ |  |
| 32 | `d s ə` | 112 (0.06%) | 0 (0.00%) | 23.5 | 1604 faudsises /ˈfɔd.səs.ɪz/; 4633 mandsoning /ˈmænd.sən.ɪŋ/; 5898 trildsis /ˈtʰraɪld.səs/ |  |
| 33 | `n ˈɛ d` | 112 (0.06%) | 0 (0.00%) | 23.5 | 2231 pained /ˈpʰeɪˌnɛd/; 2492 ned /nɛd/; 2955 surmanned /sɚ.məˈnɛd/ |  |
| 34 | `d ˈɔ l` | 111 (0.06%) | 0 (0.00%) | 23.2 | 441 dolvawed /ˌdɔlˈvɔd/; 456 daulion /ˈdɔl.jən/; 1619 cadolt /ˈkʰæˌdɔlt/ |  |
| 35 | `ɚ ʃ ə` | 111 (0.06%) | 0 (0.00%) | 23.2 | 182 paversian /ˈpʰæ.vɚ.ʃən/; 824 hoguertion /ˈhɑ.gɚ.ʃən/; 856 ladersiantest /ˈleɪ.dɚ.ʃənt.ɪst/ |  |
| 36 | `f ˈaɪ z` | 110 (0.06%) | 0 (0.00%) | 23.0 | 2622 fizicking /ˈfaɪ.zɪk.ɪŋ/; 4235 nomfises /ˈnʌmˌfaɪz.əz/; 9062 hervifize /ˈɚ.vəˌfaɪz/ |  |
| 37 | `r n t` | 110 (0.06%) | 0 (0.00%) | 23.0 | 2973 barntice /ˈbɑrnˌtʰi:s/; 4535 uncorntants /ˌʌnˈkʰɔrn.tʰənts/; 5655 lornting /ˈlɔrn.tʰɪŋ/ |  |
| 38 | `m ɪ v` | 108 (0.05%) | 0 (0.00%) | 22.6 | 1966 molomive /məˈləʊ.mɪv/; 7582 frasmive /ˈfreɪz.mɪv/; 7729 airylammive /ˌɛ.ri:ˈlæ.mɪv/ |  |
| 39 | `p ˈɛ m` | 106 (0.05%) | 0 (0.00%) | 22.2 | 749 pemogent /ˈpʰɛ.mə.dʒənt/; 3112 pembemagaggy /ˌpʰɛmˈbɛ.məˌgæ.gi:/; 3316 bipemate /baɪˈpʰɛ.mət/ |  |
| 40 | `g z ə` | 100 (0.05%) | 0 (0.00%) | 21.0 | 4766 praxanced /ˈpʰræg.zənst/; 4784 caxons /ˈkʰæg.zənz/; 5584 collexitchexate /ˌkʰɑ.lɪkˈsɪ.tʃəg.zət/ |  |
| 41 | `# ˈæ tʃ` | 98 (0.05%) | 0 (0.00%) | 20.5 | 1514 atchle /ˈæ.tʃəl/; 5610 atchy /ˈæ.tʃi:/; 6219 aturesame /ˈæ.tʃɚˌseɪm/ |  |
| 42 | `v ɚ d` | 98 (0.05%) | 0 (0.00%) | 20.5 | 437 soverditing /ˈsəʊ.vɚˌdaɪt.ɪŋ/; 1246 injurdivorded /ˌɪn.dʒɚˈdɪ.vɚd.ɪd/; 2055 stovard /ˈstəʊ.vɚd/ |  |
| 43 | `# ˈaɪ n` | 93 (0.05%) | 0 (0.00%) | 19.5 | 3024 reeyending /ˌrɪˈaɪnd.ɪŋ/; 5974 inolence /ˈaɪ.nə.ləns/; 6600 inaweast /ˌaɪ.nəˈwi:st/ |  |
| 44 | `h i: #` | 93 (0.05%) | 0 (0.00%) | 19.5 | 246 allehied /ˌæˈlɛ.hi:d/; 273 pampisehy /pʰæmˈpʰɪ.sɪ.hi:/; 3118 dehy /ˈdɪ.hi:/ |  |
| 45 | `s w ɚ` | 93 (0.05%) | 0 (0.00%) | 19.5 | 6231 ousewer /ˈaʊ.swɚ/; 7072 thatzwer /ˈθæt.swɚ/; 7713 tadenceward /ˈtʰeɪˌdɛn.swɚd/ |  |
| 46 | `w u` | 274 (0.14%) | 1 (0.00%) | 19.1 | 901 whobassassigns /wuˈbæ.səˌsaɪnz/; 1153 fiftwoolding /ˈfaɪf.twuld.ɪŋ/; 2303 shasewogist /ˈʃeɪ.swudʒ.ɪst/ | forewoman |
| 47 | `z ə s` | 90 (0.04%) | 0 (0.00%) | 18.9 | 1045 monmantissest /ˌmɑnˈmæn.tʰɪ.zəs.əst/; 1491 renewsises /ˌrɪˈnu.zəs.ɪz/; 5395 gysicings /ˈdʒɪ.zə.sɪŋz/ |  |
| 48 | `ŋ ə l` | 90 (0.04%) | 0 (0.00%) | 18.9 | 807 whangle /ˈwʌŋ.əl/; 5830 ersangle /ˈɚˌsæŋ.əl/; 9651 cerosynaler /ˌtʃɛ.rɔˈsɪŋ.əl.ɚ/ |  |
| 49 | `ʃ ˈɛ s` | 89 (0.04%) | 0 (0.00%) | 18.7 | 493 pinsess /pʰɪnˈʃɛs/; 2248 crescessal /kʰri:ˈʃɛs.əl/; 5419 shesai /ˈʃɛˌsaɪ/ |  |
| 50 | `ə l j` | 88 (0.04%) | 0 (0.00%) | 18.5 | 546 inhalueds /ˈɪ.nəlˌjudz/; 691 proraluff /ˈpʰrɑ.rəlˌjuf/; 938 ingalunvitic /ˌɪŋ.gəlˈjun.vaɪ.tʰɪk/ |  |
| 51 | `b ˈʊ d` | 87 (0.04%) | 0 (0.00%) | 18.2 | 2569 boody /ˈbʊ.di:/; 4196 wobooder /ˈwuˌbʊd.ɚ/; 12196 viehebood /ˈvaɪ.hi:ˌbʊd/ |  |
| 52 | `i: k ˈeɪ` | 87 (0.04%) | 0 (0.00%) | 18.2 | 1377 brycavigy /bri:ˈkʰeɪ.və.dʒi:/; 3941 tatinications /ˌtʰæ.tʰə.ni:ˈkeɪ.ʃənz/; 4869 lewlycatorness /ˌlu.li:ˈkʰeɪ.tɚ.nəs/ |  |
| 53 | `w ˈʊ r` | 87 (0.04%) | 0 (0.00%) | 18.2 | 468 woory /ˈwʊ.ri:/; 4388 woorifric /ˈwʊˌrɪ.frɪk/; 6673 swooried /ˈswʊ.ri:d/ |  |
| 54 | `ˈɔ l j` | 87 (0.04%) | 0 (0.00%) | 18.2 | 456 daulion /ˈdɔl.jən/; 627 draulion /ˈdrɔl.jən/; 1681 prawlions /ˈpʰrɔl.jənz/ |  |
| 55 | `p ɚ dʒ` | 86 (0.04%) | 0 (0.00%) | 18.0 | 7154 unperjess /ˌʌn.pʰɚˈdʒɛs/; 9999 perjedded /pʰɚˈdʒɛd.əd/; 11007 sperjam /spɚˈdʒɑm/ |  |
| 56 | `ˈɛ r ˈu` | 86 (0.04%) | 0 (0.00%) | 18.0 | 3264 parumines /ˌpʰɛˈru.mənz/; 3585 darules /ˈdɛˌrulz/; 7980 airoot /ˈɛˌrut/ |  |
| 57 | `# ˈɛ z` | 85 (0.04%) | 0 (0.00%) | 17.8 | 9757 esedagoing /ˌɛ.zəˈdeɪ.gəʊ.ɪŋ/; 12503 heismeting /ˈɛz.mɪt.ɪŋ/; 14566 heisits /ˈɛˌzɪts/ |  |
| 58 | `ˈæ n ˈeɪ` | 83 (0.04%) | 0 (0.00%) | 17.4 | 6927 anayable /ˈæˌneɪ.ə.bəl/; 11169 anates /ˈæˌneɪts/; 22380 anaker /ˈæˌneɪ.kʰɚ/ |  |
| 59 | `f ˈɪ p` | 82 (0.04%) | 0 (0.00%) | 17.2 | 729 effipters /ɛˈfɪp.tʰɚz/; 7790 fiptors /ˈfɪp.tɚz/; 12335 hormorphip /ˈhɔr.mɚˌfɪp/ |  |
| 60 | `g r ˈɔ` | 81 (0.04%) | 0 (0.00%) | 17.0 | 6762 wigrawling /ˈwaɪˌgrɔl.ɪŋ/; 14335 grospied /ˈgrɔ.spi:d/; 16655 laygrawk /ˈleɪˌgrɔk/ |  |
| 61 | `k ɪ v` | 81 (0.04%) | 0 (0.00%) | 17.0 | 501 babskivism /ˈbæb.skɪv.ɪz.əm/; 1163 duskives /ˈdʌ.skɪvz/; 2609 aboleheckive /ˈæ.bə.ləˌhɛ.kʰɪv/ |  |
| 62 | `# ˈɑ dʒ` | 79 (0.04%) | 0 (0.00%) | 16.6 | 3633 ogendomer /ˈɑ.dʒən.dəm.ɚ/; 7538 ogequike /ˈɑ.dʒəˌkʰaɪk/; 13543 ogensis /ˈɑ.dʒən.səs/ |  |
| 63 | `g ˈæ k` | 79 (0.04%) | 0 (0.00%) | 16.6 | 839 gacky /ˈgæ.kʰi:/; 1440 sagack /ˈseɪˌgæk/; 2592 gackteded /ˈgæk.tʰəd.ɪd/ |  |
| 64 | `s ˈeɪ s` | 79 (0.04%) | 0 (0.00%) | 16.6 | 647 isaceabude /əˈseɪ.səˌbud/; 3287 assayst /ˈæˌseɪst/; 8058 sace /seɪs/ |  |
| 65 | `ʃ ˈeɪ t` | 79 (0.04%) | 0 (0.00%) | 16.6 | 1180 dishately /ˈdɪˌʃeɪt.li:/; 3124 entershate /ˈɑn.tɚˌʃeɪt/; 3741 wishates /ˈwɪˌʃeɪts/ |  |
| 66 | `ˈu n z` | 235 (0.12%) | 1 (0.00%) | 16.4 | 496 ejuns /ˈi:ˌdʒunz/; 1278 maloons /ˈmæˌlunz/; 1428 passoonsive /ˌpʰæˈsunz.ɪv/ | pantaloons |
| 67 | `k t i:` | 232 (0.12%) | 1 (0.00%) | 16.2 | 103 partenficty /pʰɑrˈtʰɛn.fək.ti:/; 2137 bercties /ˈbɚk.tʰi:z/; 2911 ammockty /əˈmɑk.tʰi:/ | benedictine |
| 68 | `f ˈɪ m` | 77 (0.04%) | 0 (0.00%) | 16.2 | 4279 fimbilsioning /ˌfɪmˈbɪl.ʃən.ɪŋ/; 5530 inphimped /ˌɪnˈfɪmpt/; 7016 mefimaestron /ˌmi:ˈfɪˌmaɪ.strən/ |  |
| 69 | `m ˈæ b` | 77 (0.04%) | 0 (0.00%) | 16.2 | 3790 ladmabacchimes /lædˈmæ.bəˌkʰaɪmz/; 4582 mabvieing /ˈmæb.vi:.ɪŋ/; 10509 mabant /ˈmæ.bənt/ |  |
| 70 | `ˈɛ r ˈɪ` | 77 (0.04%) | 0 (0.00%) | 16.2 | 594 perithifing /ˌpʰɛˈrɪ.θə.fɪŋ/; 1642 sheriminice /ˌʃɛˈrɪ.məˌnaɪs/; 1766 fairill /ˈfɛˌrɪl/ |  |
| 71 | `ˈɛ s ˈaɪ` | 77 (0.04%) | 0 (0.00%) | 16.2 | 96 preesind /ˌpʰri:ˈɛˌsaɪnd/; 1394 cessibe /ˌsɛˈsaɪb/; 5419 shesai /ˈʃɛˌsaɪ/ |  |
| 72 | `# ˈɪ z` | 229 (0.11%) | 1 (0.00%) | 15.9 | 1663 esernidge /ˌɪ.zɚˈnɪdʒ/; 1674 izzle /ˈɪ.zəl/; 1943 esigmuth /ˈɪˌzɪg.məθ/ | ism |
| 73 | `l ɪ l` | 76 (0.04%) | 0 (0.00%) | 15.9 | 1865 bogliligage /ˈbəʊ.glɪ.lə.gədʒ/; 1927 colileakward /ˌkɑ.lɪˈli:.kwɚd/; 2030 bleallet /bləˈlɛt/ |  |
| 74 | `ˈɛ l ˈeɪ` | 76 (0.04%) | 0 (0.00%) | 15.9 | 3396 crellatey /ˌkʰrɛˈleɪ.ti:/; 4647 elation /ˌɛˈleɪ.ʃən/; 7749 relate /ˌrɛˈleɪt/ |  |
| 75 | `ˈɪ ʃ ˈɪ` | 76 (0.04%) | 0 (0.00%) | 15.9 | 178 mishitize /ˈmɪˌʃɪt.aɪz/; 483 issecollasic /ˌɪˌʃɪ.kəˈlæ.zɪk/; 2661 issistity /ˌɪˈʃɪst.ɪ.ti:/ |  |
| 76 | `m ˈʌ b` | 75 (0.04%) | 0 (0.00%) | 15.7 | 25 mublative /ˌmʌˈbleɪt.ɪv/; 2550 aunmubsier /ɑnˈmʌb.si:.ɚ/; 7089 mubsite /ˈmʌbˌsaɪt/ |  |
| 77 | `ˈaɪ z i:` | 75 (0.04%) | 0 (0.00%) | 15.7 | 4400 offidgevisy /əˈfɪ.dʒəˌvaɪ.zi:/; 5635 bisy /ˈbaɪ.zi:/; 8334 isy /ˈaɪ.zi:/ |  |
| 78 | `m ɚ m` | 74 (0.04%) | 0 (0.00%) | 15.5 | 685 myrminkelly /mɚˈmɪŋ.kʰəl.li:/; 10081 eumermidists /ˌju.mɚˈmɪ.dəsts/; 17242 murmar /mɚˈmɑr/ |  |
| 79 | `p ˈæ f` | 74 (0.04%) | 0 (0.00%) | 15.5 | 1688 flopaph /fləʊˈpʰæf/; 3153 spafe /spæf/; 6666 pafus /ˈpæ.fəs/ |  |
| 80 | `w ˈɛ k` | 74 (0.04%) | 0 (0.00%) | 15.5 | 11023 wheckushied /ˈwɛˌkʌ.ʃi:d/; 16409 pabakawalk /pʰæˈbeɪ.kʰəˌwɛk/; 17365 wheckogride /ˈwɛ.kʰəˌgraɪd/ |  |
| 81 | `ˈɛ r ˈaɪ` | 74 (0.04%) | 0 (0.00%) | 15.5 | 1114 airimes /ˈɛˌraɪmz/; 3630 teright /ˈtʰɛˌraɪt/; 7266 debrise /ˈdɛˌraɪz/ |  |
| 82 | `k ˈaʊ z` | 73 (0.04%) | 0 (0.00%) | 15.3 | 4332 cousited /ˈkʰaʊˌzaɪt.ɪd/; 7251 cowsing /ˈkʰaʊz.ɪŋ/; 9356 cousamed /ˈkʰaʊ.zəmd/ |  |
| 83 | `s m i:` | 73 (0.04%) | 0 (0.00%) | 15.3 | 3621 dousemi /ˈdaʊ.smi:/; 4651 moicemying /ˈmɔɪ.smi:.ɪŋ/; 5250 exmy /ˈɛk.smi:/ |  |
| 84 | `ɪ k ʃ` | 73 (0.04%) | 0 (0.00%) | 15.3 | 1903 sycticnes /sɪkˈʃɪk.ni:z/; 4168 hicksheens /hɪkˈʃi:nz/; 6579 exuning /ɪkˈʃun.ɪŋ/ |  |
| 85 | `h ə t` | 72 (0.04%) | 0 (0.00%) | 15.1 | 37 tehates /ˈtʰɛ.həts/; 5352 tracyheter /tʰrəˈsɪ.hə.tɚ/; 9222 hetation /həˈtʰeɪ.ʃən/ |  |
| 86 | `h ɚ #` | 72 (0.04%) | 0 (0.00%) | 15.1 | 1311 sudgeher /ˈsʌdʒ.hɚ/; 4426 illtanhering /ˈɪl.tən.hɚ.ɪŋ/; 6266 unauher /əˈnɔ.hɚ/ |  |
| 87 | `ˈæ g z` | 72 (0.04%) | 0 (0.00%) | 15.1 | 2195 craxere /ˈkʰrægˌzɛr/; 3443 maxive /ˈmæg.zɪv/; 4766 praxanced /ˈpʰræg.zənst/ |  |
| 88 | `ˈʌ t ɪ` | 72 (0.04%) | 0 (0.00%) | 15.1 | 8125 subtitings /ˈsʌ.tɪ.tɪŋz/; 8592 ecutic /ɪˈkʰʌ.tɪk/; 12526 routis /ˈrʌ.tʰɪs/ |  |
| 89 | `ˈu ʒ m` | 71 (0.04%) | 0 (0.00%) | 14.9 | 1887 dedusimeral /dɪˌduʒˈmɚ.əl/; 6040 blusimered /ˈbluʒ.mɚd/; 6340 semillusimus /sə.mi:ˈluʒ.məs/ |  |
| 90 | `r ˈæ l` | 352 (0.18%) | 2 (0.01%) | 14.7 | 21 cralps /kʰrælps/; 1137 praltergyp /ˈpʰræl.tɚˌdʒɪp/; 1424 grallay /ˈgræˌleɪ/ | heraldic; rally |
| 91 | `b ˈaɪ z` | 70 (0.04%) | 0 (0.00%) | 14.7 | 2578 dunfabize /ˈdʌn.fəˌbaɪz/; 2936 stribising /ˈstraɪˌbaɪz.ɪŋ/; 3580 overbize /ˈəʊ.vɚˌbaɪz/ |  |
| 92 | `i: d ə` | 70 (0.04%) | 0 (0.00%) | 14.7 | 4431 pramedance /ˈpʰrɑ.mi:.dəns/; 6825 unchatenthreedoly /ˌʌn.kʰəˈtʰɛn.θri:.də.li:/; 11320 cormedancing /ˈkʰɔr.mi:.dəns.ɪŋ/ |  |
| 93 | `i: n i:` | 70 (0.04%) | 0 (0.00%) | 14.7 | 32 tactadini /tækˈtʰeɪ.di:.ni:/; 666 mormeany /ˈmɔr.mi:.ni:/; 3463 catletisteeny /ˌkæ.təlˈtʰɪ.sti:.ni:/ |  |
| 94 | `s ˈu l` | 70 (0.04%) | 0 (0.00%) | 14.7 | 1713 infinsooled /ˌɪnˈfɪnˌsuld/; 11616 suldral /ˈsul.drəl/; 11692 suletriting /ˈsul.trɪt.ɪŋ/ |  |
| 95 | `ˈæ l ˈaɪ` | 70 (0.04%) | 0 (0.00%) | 14.7 | 1059 balleyed /ˈbæˌlaɪd/; 3138 lalayst /ˈlæˌlaɪst/; 4981 inalinder /ˌɪnˈæˌlaɪnd.ɚ/ |  |
| 96 | `ˈæ t ˈeɪ` | 70 (0.04%) | 0 (0.00%) | 14.7 | 2682 antatoring /ˈæˌtʰeɪ.tɚ.ɪŋ/; 6271 antageyed /ˈæˌtʰeɪ.dʒi:d/; 6818 tatates /ˈtʰæˌtʰeɪts/ |  |
| 97 | `ˈɛ h ə` | 70 (0.04%) | 0 (0.00%) | 14.7 | 37 tehates /ˈtʰɛ.həts/; 911 succehaled /səˈtʃɛ.həld/; 10985 stigrehal /stəˈgrɛ.həl/ |  |
| 98 | `# ˈʌ k` | 69 (0.03%) | 0 (0.00%) | 14.5 | 620 uckings /ˈʌ.kʰɪŋz/; 2719 acard /ˈʌˌkɑrd/; 3802 ocan /ˈʌˌkʰæn/ |  |
| 99 | `b ˈʌ p` | 69 (0.03%) | 0 (0.00%) | 14.5 | 694 bupties /ˈbʌp.ti:z/; 3873 bupshent /ˈbʌp.ʃənt/; 5757 minbup /ˈmɪnˌbʌp/ |  |
| 100 | `k ˈɛ d` | 69 (0.03%) | 0 (0.00%) | 14.5 | 615 overwemakheadry /ˈəʊ.vɚˌwɛ.məˌkʰɛ.dri:/; 1753 cadmacing /ˈkʰɛd.məs.ɪŋ/; 5625 kedeteers /ˌkʰɛ.dəˈtʰɪrz/ |  |
