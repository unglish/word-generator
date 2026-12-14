# Sound sequence report

- **Generator.** `generateWord({ seed })` at revision `75bdfcd133a06b417177fa62aaef2735247ebb62`, English's default config.
- **Sample.** The lexical roots of 20000 words, seeds 2604000 to 2623999.
- **Dictionary.** The 20848 roots of the aligned corpus, SHA-256 `0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090`, one vote each. The fitted writer tables were fitted from the same corpus.
- **Syllables.** Both sides are split again by one parser: a consonant run between two vowels gives the next syllable its longest tail that starts at least 3 dictionary roots. It keeps the corpus's split in 20848 of 20848 dictionary roots and the generator's in 20000 of 20000 sample roots.
- **Sequences.** Two or three symbols in a row, a symbol being a phoneme id or the root's edge `#`. Only sequences that touch the edge or cross a syllable or slot boundary count. `ˈ` marks a vowel with primary or secondary stress; a vowel without it is unstressed. Each side counts the roots that hold a sequence, once per root.
- **Ranking.** Sequences in at least 10 sample roots, by ratio: the sample's share of roots over the dictionary's, each count plus 0.5, so a sequence the dictionary lacks ranks by its own count. Ties go to the larger count, then the sequence.
- **Vowels the dictionary lacks.** `ˈɜ` (11 sample roots), `ʌ` (1 sample roots). No dictionary root has these, so a sequence with one ranks on that alone; the table marks it °. Check whether the two sides write one sound two ways before reading those rows.
- **Use.** A guide for review packets, not a gate.

## Top 400 of 3459 sequences

| Rank | Sequence | Generated roots | Dictionary roots | Ratio | Generated examples | Dictionary examples |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | `# ˈɪ k` | 47 (0.23%) | 0 (0.00%) | 99.0 | 2604104 overeccus /ˈəʊ.vɚˌɪ.kəs/; 2604392 exceesing /ˈɪkˌsi:s.ɪŋ/; 2604975 exicane /ˌɪk.səˈkʰeɪn/ |  |
| 2 | `ɚ l #` | 39 (0.20%) | 0 (0.00%) | 82.3 | 2604960 derentorel /dɪˈrɛn.tɚl/; 2605877 etorels /ˈɛ.tɚlz/; 2606263 escluvesonorl /ˌɪsˈklu.və.sə.nɚl/ |  |
| 3 | `h ə n` | 32 (0.16%) | 0 (0.00%) | 67.8 | 2604763 mislenhined /ˌmɪsˈlɛn.hənd/; 2604896 viverhant /vaɪˈvɚ.hənt/; 2605895 silkahanting /ˈsaɪl.kə.hənt.ɪŋ/ |  |
| 4 | `ɚ dʒ #` | 30 (0.15%) | 0 (0.00%) | 63.6 | 2604321 amarger /ˈɑ.mɚdʒ.ɚ/; 2604614 amoderges /əˈmɑ.dɚdʒ.ɪz/; 2604967 deverging /ˈdɪ.vɚdʒ.ɪŋ/ |  |
| 5 | `ŋ ə n` | 29 (0.14%) | 0 (0.00%) | 61.5 | 2604329 ronent /ˈrɑŋ.ənt/; 2604442 angance /ˈɑŋ.əns/; 2604630 ongent /ˈɔŋ.ənt/ |  |
| 6 | `ʒ m ə` | 29 (0.14%) | 0 (0.00%) | 61.5 | 2604001 obeizmal /əˈbeɪʒ.məl/; 2605527 cersimal /ˈsɚʒ.məl/; 2605587 birmasimal /bɚˈmeɪʒ.məl/ |  |
| 7 | `ɚ k #` | 86 (0.43%) | 1 (0.00%) | 60.1 | 2604437 dixarking /ˈdɪk.sɚk.ɪŋ/; 2604853 unpersiwarks /ˌʌnˈpʰɚʒ.wɚks/; 2605275 naccarks /ˈnɑ.kɚks/ | bulwark |
| 8 | `p r ˈʌ` | 27 (0.14%) | 0 (0.00%) | 57.3 | 2605281 proveys /ˈpʰrʌˌveɪz/; 2605586 prustness /ˈpʰrʌst.nəs/; 2605613 prub /pʰrʌb/ |  |
| 9 | `ˈɚ h` | 25 (0.13%) | 0 (0.00%) | 53.2 | 2604896 viverhant /vaɪˈvɚ.hənt/; 2605695 terhoning /ˈtʰɚˌhəʊn.ɪŋ/; 2606254 worhene /ˈwɚˌhi:n/ |  |
| 10 | `ˈu ʒ w` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2604411 trousuy /ˈtʰruʒ.wi:/; 2604919 nusuawning /ˈnuʒˌwɔn.ɪŋ/; 2606387 unnusuered /ˌʌnˈnuʒ.wɚd/ |  |
| 11 | `ˈɛ h` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2604693 spellehip /ˌspɛˈlɛ.həp/; 2605816 oehuffed /ˈɛ.huft/; 2606367 hinfehic /hənˈfɛ.hɪk/ |  |
| 12 | `ˈɪ h` | 24 (0.12%) | 0 (0.00%) | 51.1 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604067 bentehouts /bənˈtʰɪ.haʊts/; 2604432 dehousest /ˈdɪˌhaʊs.ɪst/ |  |
| 13 | `ɚ l d` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604191 tardspurld /ˈtʰɑrd.spɚld/; 2604403 niterled /ˈnɪ.tɚld/; 2604908 gedabnerleded /ˈdʒɛ.dəb.nɚld.ɪd/ |  |
| 14 | `ɚ v #` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2605927 cadorve /ˈkʰæ.dɚv/; 2606809 peverve /ˈpʰɛ.vɚv/; 2607064 atirved /ˈæ.tɚvd/ |  |
| 15 | `ˈɚ k t` | 23 (0.12%) | 0 (0.00%) | 49.0 | 2604137 archetoing /ˈɚkˌtʰəʊ.ɪŋ/; 2604692 circtedo /ˈsɚk.tə.dəʊ/; 2605772 arctuses /ˈɚk.təs.ɪz/ |  |
| 16 | `l ɪ r` | 22 (0.11%) | 0 (0.00%) | 46.9 | 2604436 bliraph /bləˈræf/; 2604758 sundituclere /sən.dəˈtʰu.kʰə.lɪr/; 2605419 lyricaleenthed /lɪˈrɪ.kʰəˌli:nθt/ |  |
| 17 | `l ɪ v` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604414 rebunkliving /ˌrɪˈbʌŋ.klɪv.ɪŋ/; 2604675 lonalived /ˈləʊ.nə.lɪvd/; 2607370 holivit /ˈhɑ.lɪ.vɪt/ |  |
| 18 | `ˈaɪ h` | 21 (0.10%) | 0 (0.00%) | 44.8 | 2604593 fornaheting /ˈfɔrˌnaɪ.hɛt.ɪŋ/; 2604752 knighhis /ˈnaɪ.hi:z/; 2604766 defuffihaged /ˈdi:.fəˌfaɪ.hədʒd/ |  |
| 19 | `ɚ ʒ` | 20 (0.10%) | 0 (0.00%) | 42.7 | 2605908 gubursegesile /ˌgʌ.bɚʒ.ɪˈdʒɛ.səl/; 2607474 omersios /ˈəʊ.mɚʒ.əʊz/; 2609310 runnersion /ˈrʌ.nɚʒ.ən/ |  |
| 20 | `ˈəʊ ʒ w` | 19 (0.10%) | 0 (0.00%) | 40.7 | 2604117 gosuecam /ˈgəʊʒˌweɪ.kəm/; 2605822 cosuoused /ˈkʰəʊʒ.wəst/; 2606202 blosuaches /ˈbləʊʒ.wɑtʃ.ɪz/ |  |
| 21 | `ʒ m` | 57 (0.28%) | 1 (0.00%) | 40.0 | 2604001 obeizmal /əˈbeɪʒ.məl/; 2604475 losimying /ˈləʊʒ.mi:.ɪŋ/; 2604726 easmasks /ˈɪʒ.mæsks/ | cashmere |
| 22 | `ʃ ə #` | 167 (0.83%) | 4 (0.02%) | 38.8 | 2604038 actias /ˈæk.ʃəz/; 2604074 quacia /ˈkʰweɪ.ʃə/; 2604665 nartia /ˈnɑr.ʃə/ | acacia; geisha; inertia |
| 23 | `ɪ r #` | 55 (0.28%) | 1 (0.00%) | 38.6 | 2604758 sundituclere /sən.dəˈtʰu.kʰə.lɪr/; 2604981 sulldered /ˈsʊl.dɪrd/; 2606062 alitemolere /ˌæ.ləˈtʰɛ.mə.lɪr/ | cashmere |
| 24 | `# ˈeɪ ʃ` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2604301 echiked /ˌeɪˈʃi:kt/; 2606239 assured /ˈeɪ.ʃɚd/; 2608972 atients /ˈeɪ.ʃənts/ |  |
| 25 | `h ɪ n` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2605957 hintilstic /hɪnˈtʰi:l.stɪk/; 2606103 hinuled /hɪnˈjuld/; 2606367 hinfehic /hənˈfɛ.hɪk/ |  |
| 26 | `i: tʃ` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2605290 cheneacha /ˈtʃɛ.ni:.tʃə/; 2605833 leachien /li:ˈtʃi:n/; 2606322 nucraliches /ˈnu.kʰrə.li:tʃ.ɪz/ |  |
| 27 | `ʒ ˈeɪ` | 18 (0.09%) | 0 (0.00%) | 38.6 | 2608612 vosatle /ˈvəʊʒˌeɪ.təl/; 2610017 chrizales /ˈkʰri:ʒˌeɪlz/; 2610037 mersiail /ˈmɚʒˌeɪl/ |  |
| 28 | `# ˈɪ v` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2606094 everses /ˈɪ.vɚs.əz/; 2608644 evitillcs /ˈɪ.vi:.tɪlks/; 2609045 evernence /ˈɪ.vɚ.nəns/ |  |
| 29 | `h i: #` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604752 knighhis /ˈnaɪ.hi:z/; 2605198 bayhy /ˈbeɪ.hi:/; 2606345 borhying /ˈbɚ.hi:.ɪŋ/ |  |
| 30 | `i: l d` | 17 (0.09%) | 0 (0.00%) | 36.5 | 2604224 airylded /ˈɛ.ri:ld.ɪd/; 2604645 ateelded /ˈæ.ti:ld.ɪd/; 2605042 bepealding /ˈbɛ.pi:ld.ɪŋ/ |  |
| 31 | `# w ɚ` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604256 whirpigeaboar /wɚˈpʰaɪ.dʒəˌbɔr/; 2606777 wurnar /wɚˈnɑr/; 2610670 wurnet /wɚˈnɛt/ |  |
| 32 | `# ɪ ʃ` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604258 issure /ɪˈʃɚ/; 2604663 easha /ɪˈʃɑ/; 2604974 issays /ɪˈʃeɪz/ |  |
| 33 | `s ɪ ʃ` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2609175 haliraxoncish /ˌhæ.ləˈrɑk.sən.sɪʃ/; 2611960 seassurt /sɪˈʃʊrt/; 2612101 insishing /ˈaɪn.sɪʃ.ɪŋ/ |  |
| 34 | `v ɚ d` | 16 (0.08%) | 0 (0.00%) | 34.4 | 2604685 pralvard /ˈpʰræl.vɚd/; 2605073 bulverdses /ˈbʌl.vɚdz.ɪz/; 2605866 divord /ˈdɪ.vɚd/ |  |
| 35 | `# ɪ z` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604190 izations /ɪˈzeɪ.ʃənz/; 2606349 izatious /ɪˈzeɪ.ʃəs/; 2607042 esenfernen /əˈzɛn.fɚ.nən/ |  |
| 36 | `d ˈɔ l` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604538 dault /dɔlt/; 2604867 screadolled /ˈskri:ˌdɔld/; 2606346 pandolled /pʰənˈdɔld/ |  |
| 37 | `g z ə` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604049 dixaford /ˈdɪg.zə.fɚd/; 2605477 minadomexagier /mɪˌneɪ.dəʊˈmɛg.zə.gi:.ɚ/; 2605514 dixagrestly /ˈdɪg.zə.grəst.li:/ |  |
| 38 | `z ə s` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604590 loakisisst /ləʊˈkʰɪʒ.ɪ.zəst/; 2606283 shoxised /ˈʃɔg.zəst/; 2609161 housis /ˈhaʊ.zəs/ |  |
| 39 | `ʒ w ɚ` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604370 annellisuers /ə.nəˈlɪʒ.wɚz/; 2604794 reneizworts /ˌrɪˈni:ʒ.wɚts/; 2604853 unpersiwarks /ˌʌnˈpʰɚʒ.wɚks/ |  |
| 40 | `ʒ ɪ` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604590 loakisisst /ləʊˈkʰɪʒ.ɪ.zəst/; 2604754 pturegic /ˈtʰɚʒ.ɪk/; 2605908 gubursegesile /ˌgʌ.bɚʒ.ɪˈdʒɛ.səl/ |  |
| 41 | `ˈi: ʒ w` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604794 reneizworts /ˌrɪˈni:ʒ.wɚts/; 2606011 homigreasuam /ˌhɑ.məˈgri:ʒ.wəm/; 2606763 reasual /ˈri:ʒ.wəl/ |  |
| 42 | `ˈu ʒ m` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2606554 flusimen /ˈfluʒ.mən/; 2610272 jusimicking /ˈdʒuʒ.mɪk.ɪŋ/; 2610956 prusimial /ˌpʰruʒˈmi:.əl/ |  |
| 43 | `ˈɚ z #` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604231 bemirses /bɪˈmɚz.ɪz/; 2604520 shingirs /ˌʃɪnˈgɚz/; 2604591 arrs /ɚz/ |  |
| 44 | `ˈɚ ʒ w` | 15 (0.07%) | 0 (0.00%) | 32.3 | 2604853 unpersiwarks /ˌʌnˈpʰɚʒ.wɚks/; 2607427 ersuipting /ˈɚʒ.wəpt.ɪŋ/; 2609191 mursuas /ˈmɚʒ.wəz/ |  |
| 45 | `ŋ k s` | 43 (0.21%) | 1 (0.00%) | 30.2 | 2604081 ginksealded /ˌgɪŋkˈsi:ld.əd/; 2604940 canksple /ˈkʰæŋk.spəl/; 2605185 canksote /ˈkʰæŋkˌsəʊt/ | prankster |
| 46 | `# ˈæ tʃ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604642 atcherer /ˈæ.tʃɚ.ɚ/; 2604830 atch /ætʃ/; 2607932 atcharks /ˈæ.tʃɚks/ |  |
| 47 | `i: ʃ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2606207 teretia /ˈtʰɛ.ri:.ʃə/; 2606392 grureforecial /ˌgrʊ.rəˈfɔ.ri:.ʃəl/; 2606962 outpodished /ˈaʊtˌpʰɑ.di:ʃt/ |  |
| 48 | `k ʃ i:` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2607294 vorkshy /ˈvɚk.ʃi:/; 2607639 surkshy /ˈsɚk.ʃi:/; 2607833 bockshy /ˈbɑk.ʃi:/ |  |
| 49 | `l ˈæ l` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2606509 lallanine /ˈlæ.lə.nən/; 2608421 allallosick /əˈlæ.lə.sɪk/; 2611621 slallying /ˈslæ.li:.ɪŋ/ |  |
| 50 | `n d ˈɚ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2608768 overchindurls /ˈəʊ.vɚ.tʃɪn.dɚlz/; 2610736 sunderting /sənˈdɚt.ɪŋ/; 2610988 synderg /sənˈdɚg/ |  |
| 51 | `t ˈɔ #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2606394 steaw /stɔ/; 2607176 jinaw /dʒɪˈtʰɔ/; 2609362 cotaw /kʰəˈtʰɔ/ |  |
| 52 | `ʒ i: #` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2604165 senimosies /ˌsɛ.nəˈməʊʒ.i:z/; 2605841 aniatursiy /ə.nəˈtʃɚʒ.i:/; 2606217 blusiy /ˈbluʒ.i:/ |  |
| 53 | `ʒ w ɪ` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605679 subreisuic /səˈreɪʒ.wɪk/; 2607427 ersuipting /ˈɚʒ.wəpt.ɪŋ/; 2607819 litreasuidless /lɪˈtʰri:ʒ.wəd.ləs/ |  |
| 54 | `ˈeɪ ʒ w` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605679 subreisuic /səˈreɪʒ.wɪk/; 2607814 geisuer /ˈgeɪʒ.wɚ/; 2608212 chasuapen /ˈkʰeɪʒ.weɪ.pən/ |  |
| 55 | `ˈɚ n d` | 14 (0.07%) | 0 (0.00%) | 30.2 | 2605864 kerndle /ˈkʰɚn.dəl/; 2606801 turndrone /ˈtʰɚn.drəʊn/; 2607074 furndrap /ˈfɚnˌdræp/ |  |
| 56 | `d s ə` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607248 sandson /ˈsænd.sən/; 2609283 gardsander /ˈgɑrd.sənd.ɚ/; 2611190 honikedsonin /ˌhɑ.ni:ˈkɛd.sə.nən/ |  |
| 57 | `f ɚ n` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2605238 inforning /ˈɪn.fɚn.ɪŋ/; 2605608 foreferns /ˈfɔ.fɚnz/; 2607042 esenfernen /əˈzɛn.fɚ.nən/ |  |
| 58 | `f ˈaɪ z` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2606863 fises /ˈfaɪz.ɪz/; 2607050 prifizing /ˈpʰrɪˌfaɪz.ɪŋ/; 2607461 effizing /ˈɪˌfaɪz.ɪŋ/ |  |
| 59 | `i: p #` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607306 semprongiped /ˈsɛm.pʰrən.dʒi:pt/; 2607332 pontarip /ˈpɑn.tri:p/; 2607444 cunnyped /ˈkʰʌ.ni:pt/ |  |
| 60 | `m ˈæ b` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604877 indenocumabent /ˌɪn.dəˈnəʊ.kʰəˌmæ.bənt/; 2605329 comaboralin /kʰəˈmæ.brə.lən/; 2606586 persimabs /ˈpʰɚʒˌmæbz/ |  |
| 61 | `n ˈu ʒ` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2604154 nusurethed /ˈnuʒ.ɚθt/; 2604919 nusuawning /ˈnuʒˌwɔn.ɪŋ/; 2606387 unnusuered /ˌʌnˈnuʒ.wɚd/ |  |
| 62 | `p ˈɚ d` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2605252 purding /ˈpʰɚd.ɪŋ/; 2605651 pardmonal /ˈpʰɚd.mə.nəl/; 2605742 pardbaing /ˈpʰɚd.bə.ɪŋ/ |  |
| 63 | `s ˈu l` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2607015 sooly /ˈsu.li:/; 2608595 sewlinds /ˈsuˌlaɪndz/; 2608605 soolpards /ˈsul.pɚdz/ |  |
| 64 | `t w ə` | 13 (0.07%) | 0 (0.00%) | 28.1 | 2605903 medutewa /mɪˈdʌ.tʰwə/; 2606627 bayputuouses /ˈbeɪˌpʰʊ.twəs.ɪz/; 2607067 astetwas /əˈstɛ.twəz/ |  |
| 65 | `h ɚ #` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605074 dyeher /ˈdaɪ.hɚ/; 2605381 souteher /ˈsaʊˌtʰɪ.hɚ/; 2608206 benityweher /ˌbɪ.nə.ti:ˈwɛ.hɚ/ |  |
| 66 | `m ɪ v` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2610335 overmevolwoks /ˈəʊ.vɚ.mɪˌvəʊl.wəks/; 2610497 mivases /məˈveɪs.ɪz/; 2610783 seismive /ˈsaɪz.mɪv/ |  |
| 67 | `r ˈʌ l` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604106 rulpsists /ˈrʌlp.sɪsts/; 2604621 rullen /ˈrʌ.lən/; 2605258 brults /brʌlts/ |  |
| 68 | `s w ɪ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604781 enswix /ˈɛn.swɪks/; 2607537 lipotswist /laɪˈpʰəʊt.swɪst/; 2607972 swilipatotchel /swəˌlaɪ.pʰəˈtʰɑ.tʃəl/ |  |
| 69 | `s ˈɚ ʒ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604485 cersiopent /ˈsɚʒ.ə.pʰənt/; 2604691 sursia /ˈsɚʒ.ə/; 2605527 cersimal /ˈsɚʒ.məl/ |  |
| 70 | `ɚ k s` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2607071 witatorksiping /wəˈtʰeɪ.tɚk.səp.ɪŋ/; 2608664 besgorkserym /ˌbɛs.gɚkˈsɛ.rɪm/; 2611888 feforksack /ˈfɛ.fɚkˌsæk/ |  |
| 71 | `ɪ d ˈɚ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605483 pliderbor /pʰləˈdɚ.bɚ/; 2607742 iderdel /ɪˈdɚ.dəl/; 2607942 idirge /ɪˈdɚdʒ/ |  |
| 72 | `ʒ ə s` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2608913 disnullbosias /ˌdɪsˈnʌlˌbəʊʒ.əs/; 2610110 vercashest /vɚˈkʰeɪʒ.əst/; 2610948 banusised /bəˈnuʒ.əst/ |  |
| 73 | `ˈɚ ʒ m` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2605527 cersimal /ˈsɚʒ.məl/; 2606586 persimabs /ˈpʰɚʒˌmæbz/; 2606686 outmersimas /ˈaʊt.mɚʒ.məz/ |  |
| 74 | `ˈɪ k ˈeɪ` | 12 (0.06%) | 0 (0.00%) | 26.1 | 2604096 sicate /ˌsɪˈkeɪt/; 2604135 chicate /ˈtʃɪˌkʰeɪt/; 2605881 dicate /ˈdɪˌkʰeɪt/ |  |
| 75 | `w ɚ #` | 35 (0.17%) | 1 (0.00%) | 24.7 | 2604307 predigiwers /ˌpʰri:ˈdɪˌdʒi:.wɚz/; 2604370 annellisuers /ə.nəˈlɪʒ.wɚz/; 2604716 carewered /ˈkʰɑr.wɚd/ | thundershower |
| 76 | `# ˈaɪ n` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604056 eingals /ˈaɪn.gəlz/; 2604521 eyentegia /ˈaɪn.ti:.dʒə/; 2612101 insishing /ˈaɪn.sɪʃ.ɪŋ/ |  |
| 77 | `# ˈɪ ʒ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604726 easmasks /ˈɪʒ.mæsks/; 2604859 easurpic /ˈɪʒ.ɚ.pɪk/; 2605502 easmact /ˈɪʒˌmækt/ |  |
| 78 | `b ˈɔ #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606466 wobbaw /ˈwɑˌbɔ/; 2607641 darbaw /dɑrˈbɔ/; 2607690 jubbaw /ˈdʒʌˌbɔ/ |  |
| 79 | `h ə t` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2606521 relteadhitals /ˌrɪlˈti:d.hə.təlz/; 2606881 fecaccegerhate /ˌfi:.kʰəkˈsɛ.dʒɚ.hət/ |  |
| 80 | `h ˈɑ n` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607716 hanizement /ˈhɑˌnaɪz.mənt/; 2608398 honsign /ˈhɑnˌsaɪn/; 2609454 honersous /ˌhɑ.nɚˈsuz/ |  |
| 81 | `i: k #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605075 quargagriked /kʰwɛrˈgeɪ.gri:kt/; 2606856 senic /ˈsi:.ni:k/; 2607791 shanliked /ˈʃæn.li:kt/ |  |
| 82 | `i: t ə` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2609608 gopeleated /gɑˈpɛ.li:.təd/; 2611732 banovipita /ˌbæ.nəʊˈvɪ.pʰi:.tə/; 2614133 sposeritams /spəʊˈsɛ.ri:.təmz/ |  |
| 83 | `l ɚ s` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2606295 enclarsts /ˈɛn.klɚsts/; 2606605 linalersupple /laɪ.nə.lɚˈsʌ.pəl/; 2606614 crelersisting /ˈkrɛ.lɚ.sɪst.ɪŋ/ |  |
| 84 | `p ˈɛ m` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605929 spembastism /ˈspɛmˌbeɪst.ɪz.əm/; 2606702 diswhoppems /ˌdɪsˈwɑˌpʰɛmz/; 2607435 pemilum /ˈpʰɛ.mə.ləm/ |  |
| 85 | `v ˈəʊ n` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2607416 mavoned /ˈmɑˌvəʊnd/; 2607453 voned /vəʊnd/; 2607717 voned /vəʊnd/ |  |
| 86 | `ə p ˈɚ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605054 esispersitant /ˌɪ.sə.zəˈpʰɚ.sə.tənt/; 2607057 liroperten /ˌlaɪ.rəˈpʰɚ.tʰən/; 2607079 deperven /dəˈpʰɚ.vən/ |  |
| 87 | `ɚ p #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604248 acclerp /ˈæ.kʰlɚp/; 2610969 insureps /ˈɪn.zɚps/; 2611683 icauberped /ˌaɪˈkʰɔ.bɚpt/ |  |
| 88 | `ɚ tʃ #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604861 reelvernch /ˌrɪˈɛl.vɚtʃ/; 2604925 seehurches /ˈsi:.hɚtʃ.ɪz/; 2605241 movernches /ˈmʌ.vɚtʃ.ɪz/ |  |
| 89 | `ɚ θ #` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604154 nusurethed /ˈnuʒ.ɚθt/; 2605041 disurether /ˈdaɪ.zɚθ.ɚ/; 2607431 renhurthed /ˈrɛn.hɚθt/ |  |
| 90 | `ɪ ʃ ˈɑ` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604663 easha /ɪˈʃɑ/; 2604757 pescom /pɪˈʃɑm/; 2609048 fishotted /fɪˈʃɑt.ɪd/ |  |
| 91 | `ʃ ˈɪ k` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2612092 shicks /ʃɪks/; 2612437 simshick /ˈsaɪmˌʃɪk/; 2613125 minshicks /mənˈʃɪks/ |  |
| 92 | `ʒ ə t` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605987 matusiotle /məˈtuʒ.ə.tʰəl/; 2608829 timinasieter /ˌtʰɪ.məˈneɪʒ.ə.tɚ/; 2609896 affersiot /ˈæ.fɚʒ.ət/ |  |
| 93 | `ˈi: m p` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605452 rempaged /ˈri:m.pʰədʒd/; 2605911 trymplete /ˈtʰri:mˌpʰli:t/; 2606219 whindympels /ˌwɪnˈdi:m.pʰəlz/ |  |
| 94 | `ˈu l d` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604592 paluld /ˈpʰɔlˌjuld/; 2608709 banuld /bənˈjuld/; 2611406 miseasonduelder /ˌmɪsˈɪ.zənˌduld.ɚ/ |  |
| 95 | `ˈæ s ˈi:` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2605121 inacields /ˌɪnˈæˌsi:ldz/; 2609723 asenth /ˈæˌsi:nθ/; 2610766 gaseeds /ˈgæˌsi:dz/ |  |
| 96 | `ˈɛ r ˈu` | 11 (0.06%) | 0 (0.00%) | 24.0 | 2604133 hairute /ˌhɛˈrut/; 2609133 fairune /ˈfɛˌrun/; 2609604 aerew /ˈɛˌru/ |  |
| 97 | `ŋ ə` | 75 (0.38%) | 3 (0.01%) | 22.5 | 2604065 inedicience /ˌɪŋ.əˈdɪ.ʃəns/; 2604153 logicinghapons /ˌlɑ.dʒəˈsɪŋ.ə.pɑnz/; 2604329 ronent /ˈrɑŋ.ənt/ | gingham; orangutan; thingamabob |
| 98 | `# ˈɚ ʒ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605205 ersialment /ˈɚʒ.əl.mənt/; 2607427 ersuipting /ˈɚʒ.wəpt.ɪŋ/; 2613053 arrsiasher /ˈɚʒˌæʃ.ɚ/ |  |
| 99 | `dʒ ˈɛ d` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604908 gedabnerleded /ˈdʒɛ.dəb.nɚld.ɪd/; 2610654 jeadeflad /ˈdʒɛ.di:.fləd/; 2611005 lavergedoed /ˌlɑ.vɚˈdʒɛ.dəʊd/ |  |
| 100 | `f ˈɔ t` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604552 celifoty /ˌsɛ.ləˈfɔ.ti:/; 2605130 kiefaut /ˈkʰi:ˌfɔt/; 2607159 fautosed /ˈfɔ.təst/ |  |
| 101 | `k ˈɑ ð` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604187 cathents /ˈkɑ.ðənts/; 2604196 cauthize /ˈkʰɑˌðaɪz/; 2605222 scothern /ˈskɑ.ðɚn/ |  |
| 102 | `m ˈʌ v` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604171 movach /ˈmʌ.vətʃ/; 2604376 move /mʌv/; 2605241 movernches /ˈmʌ.vɚtʃ.ɪz/ |  |
| 103 | `n ˈi: p` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605916 conneap /kʰəˈni:p/; 2606102 cynipsha /səˈni:p.ʃə/; 2608666 wranneap /ˈræˌni:p/ |  |
| 104 | `s w ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605228 raintswons /ˈreɪnt.swənz/; 2606693 trehasewan /tʰrɪˈheɪ.swən/; 2607397 zendswasted /ˈzɛnd.swəst.əd/ |  |
| 105 | `s w ɚ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604950 enswer /ˈɛn.swɚ/; 2605221 heitasewered /heɪˈtʰeɪ.swɚd/; 2607679 passworted /ˈpʰɔ.swɚt.ɪd/ |  |
| 106 | `ŋ ə l` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604532 langellide /ˈlæŋ.əˌlaɪd/; 2605384 langular /ˈlæŋ.ə.lɚ/; 2608748 tanguling /ˈtʰæŋ.əl.ɪŋ/ |  |
| 107 | `ɚ p ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604618 milamperplest /məˈlæm.pɚ.pəl.əst/; 2605107 adaperped /əˈdeɪ.pɚ.pəd/; 2606285 theresturpel /θɛˈrɛ.stɚ.pəl/ |  |
| 108 | `ɚ ʃ ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604240 croversial /ˈkʰwʌ.vɚ.ʃəl/; 2605246 sepertias /ˈsɛ.pɚ.ʃəz/; 2605850 eighbortia /ˈeɪ.bɚ.ʃə/ |  |
| 109 | `ˈeɪ ʒ m` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604001 obeizmal /əˈbeɪʒ.məl/; 2605587 birmasimal /bɚˈmeɪʒ.məl/; 2605765 slatimy /ˈsleɪʒ.mi:/ |  |
| 110 | `ˈæ n ˈeɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2605247 annailing /ˈæˌneɪl.ɪŋ/; 2608759 pranatink /ˈpʰræˌneɪ.tʰɪŋk/; 2609360 nannaces /ˈnæˌneɪs.əz/ |  |
| 111 | `ˈɪ h ə` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2606414 elophehal /ˌɪ.ləˈfɪ.həl/; 2616244 bancehaled /bænˈsɪ.həld/ |  |
| 112 | `ˈʌ t ɪ` | 10 (0.05%) | 0 (0.00%) | 21.9 | 2604358 buttingful /ˈbʌ.tʰɪŋ.fəl/; 2605458 subtegy /ˈsʌ.tʰɪˌdʒi:/; 2607667 tatively /ˈtʰʌ.tʰɪv.li:/ |  |
| 113 | `w ə #` | 28 (0.14%) | 1 (0.00%) | 19.8 | 2604333 neewha /ˈni:.wə/; 2604729 cocratchequa /kʰəˈkʰræ.tʃə.kwə/; 2604880 assillanawa /ə.səˈleɪ.nə.wə/ | aqua |
| 114 | `ʒ w` | 101 (0.51%) | 5 (0.02%) | 19.2 | 2604117 gosuecam /ˈgəʊʒˌweɪ.kəm/; 2604370 annellisuers /ə.nəˈlɪʒ.wɚz/; 2604411 trousuy /ˈtʰruʒ.wi:/ | bourgeois; bourgeoisie; visualization |
| 115 | `# ˈɪ z` | 27 (0.14%) | 1 (0.00%) | 19.1 | 2606779 ysemist /ˈɪ.zi:.məst/; 2607316 eselephe /ˌɪˈzɛ.lə.fi:/; 2611406 miseasonduelder /ˌmɪsˈɪ.zənˌduld.ɚ/ | ism |
| 116 | `ˈi: n d` | 43 (0.21%) | 2 (0.01%) | 18.1 | 2604435 freendron /ˈfri:n.drən/; 2604648 pollyndopha /pʰəʊˈli:n.də.fə/; 2606629 oendant /ˈi:n.dənt/ | fiend; fiendish |
| 117 | `ˈæ ŋ ə` | 25 (0.13%) | 1 (0.00%) | 17.7 | 2604532 langellide /ˈlæŋ.əˌlaɪd/; 2605384 langular /ˈlæŋ.ə.lɚ/; 2605493 langaist /ˈlæŋ.ə.ɪst/ | orangutan |
| 118 | `p ˈɚ n` | 24 (0.12%) | 1 (0.00%) | 17.0 | 2604529 perneyha /ˈpʰɚ.ni:.hə/; 2604683 purns /pʰɚnz/; 2605166 pernic /ˈpʰɚ.nɪk/ | spurn |
| 119 | `n d ˈi:` | 39 (0.20%) | 2 (0.01%) | 16.5 | 2604625 rendeasted /ˈrɛnˌdi:st.ɪd/; 2604851 dendeal /dənˈdi:l/; 2605328 vendeatal /vənˈdi:t.əl/ | attendee; endear |
| 120 | `b ə m` | 23 (0.12%) | 1 (0.00%) | 16.3 | 2604327 aweasibum /əˈwi:ʒ.ə.bəm/; 2604349 verbancmayer /ˈvɚ.bə.meɪ.ɚ/; 2605615 bolubums /bəˈlu.bəmz/ | album |
| 121 | `ə n j` | 23 (0.12%) | 1 (0.00%) | 16.3 | 2604420 ulblanyabe /ˈʌl.blənˌjeɪb/; 2604598 souslenias /ˈsuz.lən.jəz/; 2605824 dervinuse /ˈdɚ.vənˌjus/ | unusual |
| 122 | `ʒ ə l` | 23 (0.12%) | 1 (0.00%) | 16.3 | 2605205 ersialment /ˈɚʒ.əl.mənt/; 2607051 bursial /ˈbɚʒ.əl/; 2607563 subursiolency /səˈbɚʒ.ə.lən.si:/ | ambrosial |
| 123 | `ʃ ə t` | 34 (0.17%) | 2 (0.01%) | 14.4 | 2604504 sasheted /ˈsæ.ʃət.ɪd/; 2604567 ululatioted /ˈʌ.ləˌleɪ.ʃət.ɪd/; 2605476 tatiot /ˈtʰeɪ.ʃət/ | associative; initiative |
| 124 | `d ˈɪ n` | 75 (0.38%) | 5 (0.02%) | 14.3 | 2604099 dentince /ˈdɪn.tɪns/; 2604478 dinsturge /ˌdɪnˈstɚdʒ/; 2604480 dentsmant /ˈdɪnt.smənt/ | din; dingy; dinnertime |
| 125 | `t ˈi: v` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2606571 rentieve /rənˈtʰi:v/; 2607689 tivicojourn /ˌtʰi:.vaɪˈkʰɑ.dʒɚn/; 2608129 ditieves /ˈdɪˌtʰi:vz/ | stevedore |
| 126 | `t ˈɚ d` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2604845 jectordly /dʒɛkˈtʰɚd.li:/; 2605390 unterd /ənˈtʰɚd/; 2607178 attorded /əˈtʰɚd.əd/ | sturdy |
| 127 | `ŋ ˈeɪ` | 20 (0.10%) | 1 (0.00%) | 14.2 | 2605584 bingave /ˌbɪŋˈeɪv/; 2605909 pangated /ˈpʰæŋˌeɪt.əd/; 2605953 junaste /ˈdʒʌŋˌeɪst/ | martingale |
| 128 | `t ˈɚ s` | 19 (0.10%) | 1 (0.00%) | 13.6 | 2604906 tursts /tʰɚsts/; 2605817 dintersted /dɪnˈtʰɚst.ɪd/; 2607105 atterst /əˈtʰɚst/ | terse |
| 129 | `# ˈɪ s` | 44 (0.22%) | 3 (0.01%) | 13.3 | 2604805 estertaval /ˌɪ.stɚˈtʰæ.vəl/; 2605054 esispersitant /ˌɪ.sə.zəˈpʰɚ.sə.tənt/; 2605324 isotardism /ˈɪ.sə.tɚd.əz.əm/ | ischemia; ischemic; isthmus |
| 130 | `ˈɚ z` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2604231 bemirses /bɪˈmɚz.ɪz/; 2604520 shingirs /ˌʃɪnˈgɚz/; 2604591 arrs /ɚz/ | jersey |
| 131 | `ˈɛ n f` | 18 (0.09%) | 1 (0.00%) | 12.9 | 2606835 alenfist /əˈlɛn.fɪst/; 2607004 menferessary /ˌmɛn.frəˈsɛ.ri:/; 2607042 esenfernen /əˈzɛn.fɚ.nən/ | tenfold |
| 132 | `ˈu s t` | 67 (0.34%) | 5 (0.02%) | 12.8 | 2604820 outcoosting /ˈaʊtˌkʰust.ɪŋ/; 2605211 loosted /ˈlust.ɪd/; 2605233 smoosts /smusts/ | acoustic; acoustically; boost |
| 133 | `# t ɪ` | 30 (0.15%) | 2 (0.01%) | 12.7 | 2604041 tixields /tʰɪkˈsi:ldz/; 2604183 tindye /tʰənˈdaɪ/; 2605065 tilifeas /tʰɪˈlaɪ.fəz/ | tympanic; tyrannosaurus |
| 134 | `l ə l` | 42 (0.21%) | 3 (0.01%) | 12.7 | 2604567 ululatioted /ˈʌ.ləˌleɪ.ʃət.ɪd/; 2605379 dellulade /ˈdɛ.ləˌleɪd/; 2606567 pololons /ˈpʰɑ.ləˌlɑnz/ | celluloid; hallelujah; milliliter |
| 135 | `ɚ m #` | 53 (0.27%) | 4 (0.02%) | 12.4 | 2604686 ratfistorm /ˈræt.fɪ.stɚm/; 2604901 amanorm /ˌæˈmæŋ.ɚm/; 2605359 cothorms /ˈkʰɑ.ðɚmz/ | flatworm; hookworm; roundworm |
| 136 | `t ɪ p` | 29 (0.14%) | 2 (0.01%) | 12.3 | 2604918 dailstip /ˈdeɪl.stɪp/; 2605421 stipanizling /stɪˈpʰæ.nɪ.zəl.ɪŋ/; 2606024 stintips /ˈstaɪn.tʰɪps/ | antipodes; centipede |
| 137 | `h ə #` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604152 rowhaing /ˈraʊ.hə.ɪŋ/; 2604529 perneyha /ˈpʰɚ.ni:.hə/; 2605393 aphobaha /əˈfəʊ.bə.hə/ | piranha |
| 138 | `h ˈɛ s` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2607070 hesses /ˈhɛs.ɪz/; 2607994 heschy /ˈhɛs.tʃi:/; 2610561 hesesique /ˈhɛ.səˌzi:k/ | behest |
| 139 | `s b ə` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604910 pricebusing /ˈpʰraɪs.bəs.ɪŋ/; 2605819 wrossba /ˈrɔs.bə/; 2606276 pepessbum /pʰəˈpʰɛs.bəm/ | misbegotten |
| 140 | `ɚ p t` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2605900 signiverpt /ˈsaɪ.nə.vɚpt/; 2606385 yutwurpt /ˈjʊ.twɚpt/; 2606883 jaborpt /ˈdʒæ.bɚpt/ | excerpt |
| 141 | `ˈaɪ f t` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604433 vifeterdy /ˈvaɪf.tɚ.di:/; 2606342 difetimped /ˈdaɪf.tʰɪm.pəd/; 2607824 sifeturb /ˈsaɪf.tɚb/ | lifetime |
| 142 | `ˈi: m b` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604148 keymba /ˈkʰi:m.bə/; 2604857 avimbed /əˈvi:m.bəd/; 2608109 vembons /ˈvi:m.bənz/ | steamboat |
| 143 | `ˈɔ r ˈeɪ` | 17 (0.09%) | 1 (0.00%) | 12.2 | 2604496 morates /ˈmɔˌreɪts/; 2607292 forail /ˈfɔˌreɪl/; 2610545 poratings /ˈpʰɔˌreɪ.tʰɪŋz/ | mores |
| 144 | `r ˈæ l` | 28 (0.14%) | 2 (0.01%) | 11.9 | 2604397 brallen /ˈbræ.lən/; 2604685 pralvard /ˈpʰræl.vɚd/; 2606045 draralas /drɑˈræ.ləz/ | heraldic; rally |
| 145 | `t ɪ r` | 28 (0.14%) | 2 (0.01%) | 11.9 | 2606246 verfictird /vɚˈfɪʃ.tɪrd/; 2606505 elephatere /ˈɪ.ləˌfæ.tɪr/; 2607554 butstaring /ˈbʌt.stɪr.ɪŋ/ | bacteriology; tyrannosaurus |
| 146 | `ˈɪ ŋ ə` | 27 (0.14%) | 2 (0.01%) | 11.5 | 2604065 inedicience /ˌɪŋ.əˈdɪ.ʃəns/; 2604153 logicinghapons /ˌlɑ.dʒəˈsɪŋ.ə.pɑnz/; 2604801 ersingizants /ɚˈsɪŋ.ə.zənts/ | gingham; thingamabob |
| 147 | `f t ə` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604947 unspiftle /ˌʌnˈspɪf.tʰəl/; 2606689 dooftal /ˈdɔf.təl/; 2606892 atiftainteven /əˌtʰi:f.tʰənˈtʰɛ.vən/ | chieftain |
| 148 | `n ˈeɪ n` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604014 bunnaint /ˈbʌˌneɪnt/; 2606775 menanter /ˈmɛˌneɪnt.ɚ/; 2610305 ginanciest /gəˈneɪn.tʃɛst/ | inane |
| 149 | `ˈi: n s` | 16 (0.08%) | 1 (0.00%) | 11.5 | 2604147 speansit /ˈspi:nˌsɪt/; 2605515 prerencile /pʰri:ˈri:n.səl/; 2606013 stikinsahly /stɪˈkʰi:nˌsɑ.li:/ | greenstone |
| 150 | `ɚ b #` | 37 (0.18%) | 3 (0.01%) | 11.2 | 2605158 bowmaverb /ˈbəʊˌmæ.vɚb/; 2605919 eleplaterb /ˈɛl.pʰlə.tʰɚb/; 2605956 binturb /ˈbaɪn.tʃɚb/ | adverb; proverb; suburb |
| 151 | `ʒ w ə` | 37 (0.18%) | 3 (0.01%) | 11.2 | 2605822 cosuoused /ˈkʰəʊʒ.wəst/; 2606011 homigreasuam /ˌhɑ.məˈgri:ʒ.wəm/; 2606763 reasual /ˈri:ʒ.wəl/ | visualization; visualize; visually |
| 152 | `# ˈɪ f` | 26 (0.13%) | 2 (0.01%) | 11.0 | 2604827 ephiking /ˈɪˌfaɪk.ɪŋ/; 2604839 ephus /ˈɪ.fəs/; 2605255 iffine /ˈɪˌfaɪn/ | if; iffy |
| 153 | `ɚ s #` | 68 (0.34%) | 6 (0.03%) | 11.0 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604284 migers /ˈmɪ.gɚs/; 2604728 rexcersed /ˈrɛk.sɚst/ | commerce; converse; gamekeepers |
| 154 | `m p s` | 36 (0.18%) | 3 (0.01%) | 10.9 | 2604103 tempseem /ˌtʰɛmpˈsi:m/; 2605264 sympsken /ˈsɪmp.skən/; 2605621 impsegues /əmpˈsɛgz/ | campsite; dumpster; jumpsuit |
| 155 | `d ˈu t` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605658 dewtikes /ˈduˌtʰaɪks/; 2606168 deutreteening /ˈdu.tʰrəˌtʰi:n.ɪŋ/; 2607297 dute /dut/ | duty |
| 156 | `l ˈaɪ r` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2606700 lireshet /ˈlaɪr.ʃət/; 2607057 liroperten /ˌlaɪ.rəˈpʰɚ.tʰən/; 2608256 liraterser /ˈlaɪ.rə.tʰɚs.ɚ/ | lyre |
| 157 | `n dʒ ɪ` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2606507 blonjic /ˈblɑn.dʒɪk/; 2608153 nartainpongided /nɑrˈtʰeɪn.pən.dʒəd.əd/; 2608715 grungids /ˈgrʌn.dʒədz/ | fungible |
| 158 | `ˈeɪ ʃ ɚ` | 15 (0.07%) | 1 (0.00%) | 10.8 | 2605118 rainatiartly /ˈreɪˌneɪ.ʃɚt.li:/; 2606239 assured /ˈeɪ.ʃɚd/; 2606469 reisherses /ˈreɪ.ʃɚs.əz/ | glacier |
| 159 | `s ˈi: l` | 45 (0.23%) | 4 (0.02%) | 10.5 | 2604041 tixields /tʰɪkˈsi:ldz/; 2604081 ginksealded /ˌgɪŋkˈsi:ld.əd/; 2604636 sealed /si:ld/ | ceiling; conceal; seal |
| 160 | `h ə` | 121 (0.60%) | 12 (0.06%) | 10.1 | 2604022 nehatersing /ˈnɪ.hə.tʰɚs.ɪŋ/; 2604152 rowhaing /ˈraʊ.hə.ɪŋ/; 2604529 perneyha /ˈpʰɚ.ni:.hə/ | exhalation; habitual; hallucinate |
| 161 | `m p ɪ` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604569 grimpicted /ˈgrɪm.pɪkt.ɪd/; 2607532 nisampister /nɪˈseɪm.pɪst.ɚ/; 2607913 bentavampitic /ˌbɛn.tʰəˈvæm.pɪ.tɪk/ | impish |
| 162 | `w ɪ k` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604781 enswix /ˈɛn.swɪks/; 2605679 subreisuic /səˈreɪʒ.wɪk/; 2606647 quictite /kʰwɪkˈtʰi:t/ | quixotic |
| 163 | `ˈeɪ m p` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604647 rameplying /ˈreɪm.pʰli:.ɪŋ/; 2605027 reamperan /ˌrɪˈeɪm.pʰrən/; 2605175 nocchampy /nəʊˈkʰeɪm.pi:/ | nameplate |
| 164 | `ˈi: n t` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2607498 reantany /ˈri:n.tʰə.ni:/; 2607922 dentite /ˈdi:nˌtʰi:t/; 2608380 renteever /ˈri:nˌtʰi:v.ɚ/ | meantime |
| 165 | `ˈi: n z` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604736 sleensed /sli:nzd/; 2605488 espeenses /ɪˈspi:nz.ɪz/; 2606059 eagens /ˌi:ˈgi:nz/ | smithereens |
| 166 | `ˈɔ r ˈi:` | 14 (0.07%) | 1 (0.00%) | 10.1 | 2604052 aureachecogan /ˌɔˈri:.tʃə.kʰə.gən/; 2605049 norile /ˈnɔˌri:l/; 2605786 reillanorerive /ˌrɪˌɪ.ləˈnɔˌri:.rɪv/ | gubernatorial |
| 167 | `b ˈɪ n` | 33 (0.17%) | 3 (0.01%) | 10.0 | 2604549 bints /bɪnts/; 2605598 benspenwarp /ˈbɪn.spənˌwɑrp/; 2605687 byngenth /ˈbɪnˌdʒi:nθ/ | bin; binge; rabbinic |
| 168 | `h i:` | 23 (0.12%) | 2 (0.01%) | 9.8 | 2604752 knighhis /ˈnaɪ.hi:z/; 2605198 bayhy /ˈbeɪ.hi:/; 2606345 borhying /ˈbɚ.hi:.ɪŋ/ | hegemony; hemophiliac |
| 169 | `k ə k` | 32 (0.16%) | 3 (0.01%) | 9.7 | 2604729 cocratchequa /kʰəˈkʰræ.tʃə.kwə/; 2604987 skeque /skəˈkʰeɪ/; 2605525 cocalacene /kʰəˈkʰeɪ.ləˌsi:n/ | cacao; cocoon; hierarchical |
| 170 | `ˈi: l d` | 168 (0.84%) | 18 (0.09%) | 9.5 | 2604027 hivield /hɪˈvi:ld/; 2604041 tixields /tʰɪkˈsi:ldz/; 2604042 outhelded /ˈaʊtˌhi:ld.əd/ | afield; airfield; backfield |
| 171 | `t ˈi: s` | 22 (0.11%) | 2 (0.01%) | 9.4 | 2605094 teast /tʰi:st/; 2605430 bentist /bɪnˈtʰi:st/; 2605495 steaster /ˈsti:st.ɚ/ | amniocentesis; teaspoon |
| 172 | `ʃ ə m` | 22 (0.11%) | 2 (0.01%) | 9.4 | 2604961 pimashiom /pʰɪˈmæ.ʃəm/; 2605518 paschamest /ˈpʰæ.ʃəm.ɪst/; 2606087 diciamemavifoxes /ˌdɪ.ʃə.mi:ˈmæ.və.fəʊks.əz/ | chemise; militiamen |
| 173 | `ˈɚ k ʃ` | 22 (0.11%) | 2 (0.01%) | 9.4 | 2606757 surkshet /ˈsɚk.ʃət/; 2607294 vorkshy /ˈvɚk.ʃi:/; 2607639 surkshy /ˈsɚk.ʃi:/ | worksheet; workshop |
| 174 | `# ɪ d` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2607742 iderdel /ɪˈdɚ.dəl/; 2607942 idirge /ɪˈdɚdʒ/; 2609302 idstruse /ɪdˈstruz/ | edema |
| 175 | `f r ˈəʊ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605053 phrosty /ˈfrəʊ.sti:/; 2606503 frocleaf /ˈfrəʊˌkli:f/; 2606735 fronsint /ˈfrəʊn.sɪnt/ | fro |
| 176 | `f t ɪ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2606342 difetimped /ˈdaɪf.tʰɪm.pəd/; 2607451 kerftips /ˈkʰɚf.tɪps/; 2608735 prelftipness /ˈpʰrɛlf.təp.nəs/ | weightlifting |
| 177 | `f ɚ s` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604631 leronfirsting /ˈlɛ.rən.fɚst.ɪŋ/; 2604958 firstrend /fɚˈstrɛnd/; 2605433 paramifiphers /ˌpʰɛ.rəˈmi:.fə.fɚs/ | firsthand |
| 178 | `m ˈi: s` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604384 overdonymiesting /ˈəʊ.vɚˌdɑ.nəˌmi:st.ɪŋ/; 2605783 meased /mi:st/; 2608373 ciduvimecipely /ˌsɪˈdʒu.vəˌmi:.saɪp.li:/ | paramecium |
| 179 | `r m p` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605352 carmpatement /ˈkʰɑrmˌpʰeɪt.mənt/; 2605364 armpolocurden /ˌɑrm.pəˈləʊ.kʰɚ.dən/; 2605668 plarmpen /ˈpʰlɑrm.pən/ | armpit |
| 180 | `r ˈaɪ l` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604089 retriles /ˌrɪˈtʰraɪlz/; 2604948 lerileys /lɪˈraɪ.li:z/; 2605663 chrile /kʰraɪl/ | rile |
| 181 | `t ˈɔ s` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604849 flowtocisted /fləʊˈtʰɔˌsaɪst.ɪd/; 2606150 pertostatinal /pʰɚˌtʰɔ.stəˈtʰɪ.nəl/; 2607822 tossist /ˈtʰɔs.ɪst/ | toss |
| 182 | `ˈeɪ l t` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604237 sentailtin /sənˈtʰeɪl.tən/; 2604298 carailty /ˌkʰɑˈreɪl.ti:/; 2605618 railtied /ˈreɪl.tʰi:d/ | frailty |
| 183 | `ˈu m z` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604522 umsband /ˈjumz.bənd/; 2605210 umsgrays /ˈjumz.greɪz/; 2608348 eumsdrals /ˈjumz.drəlz/ | doomsday |
| 184 | `ˈæ f ˈaɪ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604718 papphind /ˈpʰæˌfaɪnd/; 2605289 aphinds /ˌæˈfaɪndz/; 2605465 afficass /ˈæˌfaɪ.kʰəs/ | graphite |
| 185 | `ˈəʊ m b` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605267 combasking /ˈkʰəʊmˌbæsk.ɪŋ/; 2607817 tomblacer /ˈtʰəʊm.bləs.ɚ/; 2608009 cromble /ˈkʰrəʊm.bəl/ | homeboys |
| 186 | `ˈɪ g z` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2604049 dixaford /ˈdɪg.zə.fɚd/; 2605514 dixagrestly /ˈdɪg.zə.grəst.li:/; 2607501 jigzendses /ˈdʒɪgˌzi:ndz.əz/ | zigzag |
| 187 | `ˈɪ ŋ ɚ` | 13 (0.07%) | 1 (0.00%) | 9.4 | 2605490 ingered /ˈɪŋ.ɚd/; 2609834 ringered /ˈrɪŋ.ɚd/; 2612344 hingers /ˈhɪŋ.ɚz/ | gunslinger |
| 188 | `# ɪ t` | 21 (0.10%) | 2 (0.01%) | 9.0 | 2604221 etound /ɪˈtʰaʊnd/; 2604995 itiguing /əˈtʰi:g.ɪŋ/; 2605627 etellings /ɪˈtʰɛ.lɪŋz/ | eternal; eternity |
| 189 | `l j ˈu` | 21 (0.10%) | 2 (0.01%) | 9.0 | 2604592 paluld /ˈpʰɔlˌjuld/; 2604616 hullupses /ˈhʌlˌjups.əz/; 2605349 feliew /ˈfi:lˌju/ | devalue; devalued |
| 190 | `ɪ ʃ ˈi:` | 21 (0.10%) | 2 (0.01%) | 9.0 | 2604667 guisheet /gɪˈʃi:t/; 2605680 fisheet /fɪˈʃi:t/; 2606130 fishes /fəˈʃi:z/ | initiator; yeshiva |
| 191 | `# ˈʌ s` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2605317 assort /ˈʌˌsɔrt/; 2606271 assent /ˈʌ.sənt/; 2610267 ustigated /ˈʌ.stəˌgeɪt.ɪd/ | us |
| 192 | `f ˈɔ #` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604275 truffawing /tʰrəˈfɔ.ɪŋ/; 2604721 juffaw /ˈdʒʌˌfɔ/; 2609433 phawing /ˈfɔ.ɪŋ/ | guffaw |
| 193 | `k ˈaʊ s` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604562 eccoused /əˈkʰaʊst/; 2606143 echauce /ˈɛˌkʰaʊs/; 2607706 arkouse /ˈɑrˌkʰaʊs/ | cowslip |
| 194 | `n ɪ l` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604629 nanelindon /ˌnæ.nəˈlɪn.dən/; 2607021 sminillc /ˈsmɪ.nəlk/; 2608343 molinilitomere /ˌmɑˈlɪ.nəˌli:.tʰəʊ.mɪr/ | nonelectrical |
| 195 | `s ˈɪ ʃ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2609148 hicibersescit /ˌhɪ.sə.bɚˈsɪ.ʃɪt/; 2609676 siciating /ˈsɪ.ʃət.ɪŋ/; 2612794 acicient /əˈsɪ.ʃənt/ | transitional |
| 196 | `ə b ɚ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2609099 medabers /ˈmi:.də.bɚs/; 2609122 movensemabyrl /ˈmʌ.vənˌsɛ.mə.bɚl/; 2609127 oliberfily /ˈɑ.lə.bɚ.fi:.li:/ | caliber |
| 197 | `ˈɑ s ɚ` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2607597 posurfeit /ˈpʰɑ.sɚ.fɪt/; 2608204 elossors /əˈlɑ.sɚz/; 2608723 enturnocersts /ˌɛn.tʃɚˈnɑ.sɚsts/ | rhinoceros |
| 198 | `ˈəʊ n t` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604959 dontrant /ˈdəʊn.tʰrənt/; 2605899 prilonts /pʰraɪˈləʊnts/; 2606696 slonting /ˈsləʊnt.ɪŋ/ | wont |
| 199 | `ˈɛ ʃ i:` | 12 (0.06%) | 1 (0.00%) | 8.7 | 2604937 delendeshy /ˌdɪ.lənˈdɛ.ʃi:/; 2608678 heishy /ˈɛ.ʃi:/; 2613794 deshy /ˈdɛ.ʃi:/ | fleshy |
| 200 | `k ə f` | 20 (0.10%) | 2 (0.01%) | 8.5 | 2604167 cophew /kʰəˈfu/; 2604235 cophentral /kʰəˈfɛn.tʰrəl/; 2605879 cophype /kʰəˈfaɪp/ | francophone; sycophantic |
| 201 | `p ˈɚ ʒ` | 20 (0.10%) | 2 (0.01%) | 8.5 | 2604853 unpersiwarks /ˌʌnˈpʰɚʒ.wɚks/; 2606586 persimabs /ˈpʰɚʒˌmæbz/; 2610253 persiwhied /ˈpʰɚʒˌwaɪd/ | aspersion; dispersion |
| 202 | `n j ˈu` | 28 (0.14%) | 3 (0.01%) | 8.5 | 2604317 annune /ˈænˌjun/; 2604821 inewschies /ɪnˈjus.tʃəz/; 2605011 terminune /tʰɚˈmɪnˌjun/ | minuet; nonunion; unusual |
| 203 | `ʃ i: #` | 125 (0.63%) | 15 (0.07%) | 8.4 | 2604114 afishy /əˈfɪ.ʃi:/; 2604427 hergishy /hɚˈdʒɪ.ʃi:/; 2604627 occupparshy /əˈkʰʌ.pɚ.ʃi:/ | ashy; bushy; cushy |
| 204 | `ˈɚ ʒ` | 100 (0.50%) | 12 (0.06%) | 8.4 | 2604129 cursiuff /ˈkʰɚʒˌʌf/; 2604443 briversionness /brəˈvɚʒ.ən.nəs/; 2604485 cersiopent /ˈsɚʒ.ə.pʰənt/ | aspersion; aversion; conversion |
| 205 | `# ˈɛ t` | 27 (0.14%) | 3 (0.01%) | 8.2 | 2605139 etistly /ˈɛ.tʰɪst.li:/; 2605877 etorels /ˈɛ.tɚlz/; 2606402 etain /ˈɛˌtʰeɪn/ | etiquette; etymological; etymology |
| 206 | `g r ɪ` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2604660 grispokidly /grɪˈspɔˌkʰi:d.li:/; 2607792 kaygrill /ˈkʰeɪ.grəl/; 2609321 grinoge /grɪˈnəʊdʒ/ | agriculture; ambergris |
| 207 | `s ˈaɪ #` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2605308 snersais /ˈsnɚˌsaɪz/; 2605966 gurnsai /ˈgɚnˌsaɪ/; 2606061 claisigh /ˈkʰleɪˌsaɪ/ | bonsai; sigh |
| 208 | `ɪ z ˈi:` | 19 (0.10%) | 2 (0.01%) | 8.1 | 2604335 desine /dɪˈzi:n/; 2607134 visehistich /vɪˈzi:.hɪ.stɪtʃ/; 2607286 jiseach /dʒɪˈzi:tʃ/ | cuisine; disease |
| 209 | `f ɚ d` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604049 dixaford /ˈdɪg.zə.fɚd/; 2605849 vaphorder /ˈvæ.fɚd.ɚ/; 2609190 nerfesiferded /nɚˈfɛ.zɪ.fɚd.ɪd/ | oxford |
| 210 | `h ˈəʊ n` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604399 hones /həʊnz/; 2605695 terhoning /ˈtʰɚˌhəʊn.ɪŋ/; 2605790 hognaws /ˈhəʊ.nɑz/ | hone |
| 211 | `k t i:` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606452 desecty /dɪˈzɛk.tʰi:/; 2609378 whectilds /ˈwɛk.ti:ldz/; 2611833 backty /ˈbæk.ti:/ | benedictine |
| 212 | `k ˈɚ d` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606920 fecurdophe /fəˈkʰɚ.də.fi:/; 2609140 scurd /skɚd/; 2610328 curd /kʰɚd/ | curd |
| 213 | `k ˈɛ s` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2606562 chespret /ˈkʰɛ.sprət/; 2614233 kestark /ˈkʰɛ.stɚk/; 2615148 schesty /ˈskɛ.sti:/ | orchestral |
| 214 | `n r ə` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605504 dincanwras /dɪŋˈkʰeɪn.rəz/; 2608673 undenrents /ˌʌnˈdi:n.rənts/; 2610806 penrum /ˈpʰɛn.rəm/ | genre |
| 215 | `r ɪ r` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604061 reribysug /rɪˈrɪ.bə.səg/; 2607250 brearolloys /brəˈrəʊ.lɔɪz/; 2607637 frerelfeth /frɪˈri:l.fəθ/ | prerogative |
| 216 | `ə v ɚ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2605888 glorevers /ˈglɔ.rə.vɚz/; 2605900 signiverpt /ˈsaɪ.nə.vɚpt/; 2606930 siminomever /ˌsɪ.məˈnɑ.mə.vɚ/ | bolivar |
| 217 | `ɪ r ˈɪ` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604061 reribysug /rɪˈrɪ.bə.səg/; 2604923 irritining /ɪˈrɪ.tən.ɪŋ/; 2605419 lyricaleenthed /lɪˈrɪ.kʰəˌli:nθt/ | herein |
| 218 | `ˈu n t` | 11 (0.06%) | 1 (0.00%) | 8.0 | 2604838 nuntriage /ˈnun.trɪdʒ/; 2607788 pertunetied /pʰɚˈtʃun.ti:d/; 2608898 tuntize /ˈtʰunˌtʰaɪz/ | noontime |
| 219 | `f ə #` | 33 (0.17%) | 4 (0.02%) | 7.8 | 2604515 copha /ˈkʰɑ.fə/; 2604524 suffa /ˈsʌ.fə/; 2604648 pollyndopha /pʰəʊˈli:n.də.fə/ | alfalfa; alpha; sofa |
| 220 | `dʒ ə #` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2604521 eyentegia /ˈaɪn.ti:.dʒə/; 2606300 degialess /ˈdɛ.dʒə.ləs/; 2606884 stodgas /ˈstɑ.dʒəz/ | ninja; nostalgia |
| 221 | `ˈæ n f` | 18 (0.09%) | 2 (0.01%) | 7.7 | 2605326 lanficked /ˈlæn.fɪkt/; 2605715 glanfin /ˈglæn.fən/; 2607759 anfer /ˈæn.fɚ/ | fanfare; manfully |
| 222 | `l b ə` | 25 (0.13%) | 3 (0.01%) | 7.6 | 2604242 albleds /ˈæl.bəldz/; 2606754 earlbant /ˈɚl.bənt/; 2609319 dechnollbas /ˌdɛkˈnəʊl.bəz/ | albacore; albatross; album |
| 223 | `k ˈɑ s` | 32 (0.16%) | 4 (0.02%) | 7.5 | 2604023 cosign /ˈkʰɑ.sən/; 2604068 flicostha /flɪˈkʰɑs.tʃə/; 2604112 costen /ˈkʰɑ.stən/ | caustic; cosset; cost |
| 224 | `p ə #` | 32 (0.16%) | 4 (0.02%) | 7.5 | 2604020 soccrepa /ˈsɑ.kʰri:.pə/; 2605413 gappa /ˈgæ.pə/; 2606890 crintatfispa /ˌkʰrɪn.tətˈfɪ.spə/ | dopa; kappa; poppa |
| 225 | `# p ɪ` | 39 (0.20%) | 5 (0.02%) | 7.5 | 2604514 pidited /pʰɪˈdi:t.əd/; 2604757 pescom /pɪˈʃɑm/; 2604961 pimashiom /pʰɪˈmæ.ʃəm/ | peculiarity; penumbra; peyote |
| 226 | `r ˈi: l` | 82 (0.41%) | 11 (0.05%) | 7.5 | 2604456 windrield /wɪnˈdri:ld/; 2604706 rescenreld /ˈrɛ.sənˌri:ld/; 2604707 ollarield /ˈɑˌlɛˌri:ld/ | creel; freelance; freeloader |
| 227 | `d ˈi: l` | 38 (0.19%) | 5 (0.02%) | 7.3 | 2604474 pradields /ˈpʰræˌdi:ldz/; 2604851 dendeal /dənˈdi:l/; 2604979 rediles /ri:ˈdi:lz/ | deal; dealership; delouse |
| 228 | `d ɚ t` | 24 (0.12%) | 3 (0.01%) | 7.3 | 2604265 slanderts /ˈsleɪn.dɚts/; 2604786 doddertot /ˈdɑ.dɚˌtʰɑt/; 2606177 coddert /ˈkʰɑ.dɚt/ | undertake; undertone; undertow |
| 229 | `n ˈeɪ #` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2604338 preneigh /pʰrɪˈneɪ/; 2605540 ineigh /əˈneɪ/; 2605885 neighly /ˈneɪ.li:/ | nay; neigh |
| 230 | `ɪ n ˈi:` | 17 (0.09%) | 2 (0.01%) | 7.3 | 2605409 whinitebaing /wɪˈni:.tə.bə.ɪŋ/; 2608051 sellanytibs /ˈsɛ.lɪˌni:.tʰəbz/; 2608058 ninnilds /nəˈni:ldz/ | beneath; heterogeneity |
| 231 | `# l ɛ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604948 lerileys /lɪˈraɪ.li:z/; 2605229 lexceeks /lɪgˈzi:ks/; 2607037 lexcelet /lɛkˈsɛ.lət/ | lessee |
| 232 | `b l ˈɔ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2607917 bloss /blɔs/; 2609299 blaw /blɔ/; 2614683 blorticking /ˈblɔr.tʰɪk.ɪŋ/ | blog |
| 233 | `b ˈæ f` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605611 baphaly /ˈbæ.fə.li:/; 2606241 baffolout /ˈbæ.fəʊˌlaʊt/; 2606641 baffings /ˈbæˌfɪŋz/ | baffle |
| 234 | `d b ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605742 pardbaing /ˈpʰɚd.bə.ɪŋ/; 2608776 fencidbet /ˈfɛn.səd.bət/; 2610133 rhidebup /ˈraɪd.bəp/ | bedbug |
| 235 | `dʒ ˈi: l` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604843 overadersogiels /ˈəʊ.vɚ.ə.dɚ.səˌdʒi:lz/; 2605746 lexpengeal /ˈlɛk.spənˌdʒi:l/; 2605857 lengealding /ˈlɛnˌdʒi:ld.ɪŋ/ | congeal |
| 236 | `f ˈeɪ ʃ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605195 feishy /ˈfeɪ.ʃi:/; 2608152 fationed /ˈfeɪ.ʃənd/; 2608674 affacious /əˈfeɪ.ʃəs/ | facial |
| 237 | `i: n ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605788 sexosenuting /si:kˈsəʊ.si:.nət.ɪŋ/; 2606121 coutinen /ˈkʰaʊ.tʰi:.nən/; 2608568 cupbasenald /ˈkʰʌ.bə.si:.nəld/ | dreariness |
| 238 | `k ˈɑ ʃ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2609539 schotshaing /ˈskɑ.ʃə.ɪŋ/; 2611187 kash /kɑʃ/; 2612086 kashered /ˈkʰɑ.ʃɚd/ | caution |
| 239 | `k ˈʌ ŋ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604312 boidecungalit /ˌbɔɪ.dəˈkʰʌŋ.gə.lɪt/; 2607274 kunginct /ˈkʰʌŋ.gɪŋkt/; 2607756 cunkersts /ˈkʰʌŋ.kʰɚsts/ | skunk |
| 240 | `l i: n` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605528 ecleands /ˈɪ.kʰli:ndz/; 2607165 wilinthed /ˈwɪ.li:nθt/; 2608952 plenaggedom /pʰli:ˈnæ.gə.dəm/ | cleanliness |
| 241 | `m ˈi: k` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605637 micowns /ˈmi:ˌkʰaʊnz/; 2607865 meexia /ˈmi:k.ʃə/; 2611341 behimiquer /ˈbeɪ.həˌmi:k.ɚ/ | meek |
| 242 | `m ˈæ p` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605186 easthmap /ˈi:ʒˌmæp/; 2608773 maptitack /ˈmæp.tʰəˌtʰæk/; 2610789 cogrocommapshy /kʰɑˈgrəʊ.kəˌmæp.ʃi:/ | map |
| 243 | `m ˈɑ p` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2607568 mopeeved /ˈmɑˌpʰi:vd/; 2610369 yammopoying /jəˈmɑ.pʰɔɪ.ɪŋ/; 2612547 moptine /ˈmɑpˌtʰaɪn/ | mop |
| 244 | `s l ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606902 slidows /sləˈdaʊz/; 2608289 adslums /ˈæd.sləmz/; 2608660 slaransen /sləˈreɪn.sən/ | bracelet |
| 245 | `s ˈɚ d` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604949 slansurd /slənˈsɚd/; 2604991 surd /sɚd/; 2606315 surder /ˈsɚd.ɚ/ | absurd |
| 246 | `t w ɪ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604657 retwits /ˈrɪ.twəts/; 2610915 eurtwist /ˈjur.twəst/; 2612956 restwifted /ˈrɪs.twəft.əd/ | notwithstanding |
| 247 | `w ɪ s` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2607537 lipotswist /laɪˈpʰəʊt.swɪst/; 2610915 eurtwist /ˈjur.twəst/; 2615518 peewist /ˈpʰi:.wəst/ | linguist |
| 248 | `ə tʃ #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604084 couthach /ˈkʰʌ.θətʃ/; 2604171 movach /ˈmʌ.vətʃ/; 2604956 assach /ˈæ.sətʃ/ | spinach |
| 249 | `ɚ t ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605322 itchertelovetors /ˌɪ.tʃɚ.təˈlʌ.və.tɚz/; 2605596 affertaing /ˈæ.fɚ.tʰə.ɪŋ/; 2608416 escissierta /ɪˈsɪʒ.ɚ.tə/ | comfortably |
| 250 | `ɚ v ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606281 attratervas /əˈtʰræ.tɚ.vəz/; 2613576 destifavervan /ˌdɪ.stɪˈfeɪ.vɚ.vən/; 2614488 learingervened /li:ˈri:n.dʒɚ.vənd/ | interval |
| 251 | `ɛ d` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2605147 headmetan /hɛdˈmɛ.tən/; 2605664 meadmirvalip /mɛdˈmɚ.və.ləp/; 2607877 vedallegedoze /vɪˈdæ.li:.dʒəˌdəʊz/ | forehead |
| 252 | `ʃ ˈɔ #` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606287 shaw /ʃɔ/; 2607396 isshaw /ˈɪsˌʃɔ/; 2607821 diffshawness /ˈdɪfˌʃɔ.nəs/ | scrimshaw |
| 253 | `ˈi: r d` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2604447 deered /di:rd/; 2605986 yeards /ji:rdz/; 2607715 sudeereds /ˈsʌˌdi:rdz/ | engineered |
| 254 | `ˈɑ ʃ ə` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606738 soceant /ˈsɑ.ʃənt/; 2607610 spaschal /ˈspɑ.ʃəl/; 2608654 hotsha /ˈhɑ.ʃə/ | caution |
| 255 | `ˈɚ n t` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2607405 ciperntatite /sɪˈpʰɚn.təˌtʰaɪt/; 2607623 urnteeing /ˈɚnˌtʰi:.ɪŋ/; 2611093 waterntlic /wəˈtʰɚn.tʰə.lɪk/ | turntable |
| 256 | `ˈɛ r ˈəʊ` | 10 (0.05%) | 1 (0.00%) | 7.3 | 2606355 trarrow /ˈtʰrɛˌrəʊ/; 2606384 derote /ˈdɛˌrəʊt/; 2609361 aerolded /ˈɛˌrəʊld.əd/ | farrow |
| 257 | `ɪ tʃ #` | 23 (0.12%) | 3 (0.01%) | 7.0 | 2605645 oritch /ˈɔ.rɪtʃ/; 2605922 enrich /ˈɛn.rɪtʃ/; 2607134 visehistich /vɪˈzi:.hɪ.stɪtʃ/ | eldritch; ostrich; sandwich |
| 258 | `ɪ ŋ k` | 43 (0.21%) | 6 (0.03%) | 7.0 | 2604438 gantinkulttion /ˌgæn.tɪŋˈkʰʌlt.ʃən/; 2604481 harninct /ˈhɑr.nɪŋkt/; 2604505 mainuflink /ˈmeɪn.jə.flɪŋk/ | hyperlink; instinct; larynx |
| 259 | `ˈɪ v #` | 43 (0.21%) | 6 (0.03%) | 7.0 | 2604381 dive /dɪv/; 2604428 reprived /ˌrɪˈpʰrɪvd/; 2604486 dirborhive /ˈdaɪr.bɚˌhɪv/ | associative; forgive; give |
| 260 | `# ˈɑ t` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605172 autater /ˈɑˌtʰeɪt.ɚ/; 2605236 otters /ˈɑ.tɚz/; 2607264 otters /ˈɑ.tɚz/ | otter; ottoman |
| 261 | `ɚ θ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2604154 nusurethed /ˈnuʒ.ɚθt/; 2605041 disurether /ˈdaɪ.zɚθ.ɚ/; 2607431 renhurthed /ˈrɛn.hɚθt/ | afterthought; neanderthal |
| 262 | `ˈɛ r ˈeɪ` | 16 (0.08%) | 2 (0.01%) | 6.9 | 2605116 derrates /ˈdɛˌreɪts/; 2605415 airane /ˈɛˌreɪn/; 2606737 remarrales /ˌrɪˈmɛˌreɪlz/ | narrate; serrate |
| 263 | `ɚ t #` | 93 (0.47%) | 14 (0.07%) | 6.7 | 2604107 bumerts /ˈbʌ.mɚts/; 2604265 slanderts /ˈsleɪn.dɚts/; 2604292 asteurted /ˈæs.tʃɚt.əd/ | advert; comfort; concert |
| 264 | `k t ˈi:` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2606647 quictite /kʰwɪkˈtʰi:t/; 2607749 nocteeds /ˈnɑkˌtʰi:dz/; 2608761 bistacteers /bəˈstækˌtʰi:rz/ | abductee; inductee |
| 265 | `ŋ k ˈeɪ` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2605411 chincate /tʃɪŋˈkʰeɪt/; 2605504 dincanwras /dɪŋˈkʰeɪn.rəz/; 2606338 wronkeishy /ˈrɔŋˌkʰeɪ.ʃi:/ | truncate; truncation |
| 266 | `ɪ m #` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604039 lambymed /ˈlæm.bəmd/; 2605570 whemprim /ˈwɛm.prəm/; 2606764 fourymly /ˈfɔ.rɪm.li:/ | acronym; homonym |
| 267 | `ʒ i:` | 15 (0.07%) | 2 (0.01%) | 6.5 | 2604165 senimosies /ˌsɛ.nəˈməʊʒ.i:z/; 2605841 aniatursiy /ə.nəˈtʃɚʒ.i:/; 2606217 blusiy /ˈbluʒ.i:/ | adagio; nauseating |
| 268 | `# tʃ ɪ` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2605411 chincate /tʃɪŋˈkʰeɪt/; 2607786 chiview /tʃɪˈvu/; 2608254 chidowse /tʃɪˈdaʊs/ | chimera; chimpanzee; chinchilla |
| 269 | `ɪ f t` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2604365 babbalifts /ˈbæ.bə.lɪfts/; 2605376 indeft /ˈɪn.dɪft/; 2607400 rocifting /ˈrɑ.sɪft.ɪŋ/ | fifteen; fifteenth; uplift |
| 270 | `ˈɪ n ʃ` | 21 (0.10%) | 3 (0.01%) | 6.4 | 2606020 incianed /ˈɪn.ʃənd/; 2606148 kinsurted /ˈkʰɪn.ʃɚt.ɪd/; 2607433 denshy /ˈdɪn.ʃi:/ | insurance; kinship; provincial |
| 271 | `ɪ t ˈi:` | 27 (0.14%) | 4 (0.02%) | 6.4 | 2604995 itiguing /əˈtʰi:g.ɪŋ/; 2605105 overmititer /ˈəʊ.vɚ.məˌtʰi:t.ɚ/; 2605554 tetritield /ˌtʰɛ.trəˈtʰi:ld/ | comparability; identity; inferiority |
| 272 | `# w ɪ` | 44 (0.22%) | 7 (0.03%) | 6.2 | 2604306 rewiticked /ˌrɪ.wɪˈtʰɪkt/; 2604308 whimwook /wɪmˈwʊk/; 2604456 windrield /wɪnˈdri:ld/ | whichever; withdraw; withdrawing |
| 273 | `t ˈeɪ #` | 26 (0.13%) | 4 (0.02%) | 6.1 | 2604409 stays /steɪz/; 2606153 ectaying /ˈɛkˌtʰeɪ.ɪŋ/; 2606841 cintay /ˈsɪnˌtʰeɪ/ | latte; mainstay; satay |
| 274 | `r ˈi: p` | 20 (0.10%) | 3 (0.01%) | 6.1 | 2604326 reeps /ri:ps/; 2604547 dreapying /ˈdri:.pi:.ɪŋ/; 2604677 reepiruddel /ˈri:.pʰɪˌrʌ.dəl/ | creep; creepy; reap |
| 275 | `ʃ ˈi: #` | 20 (0.10%) | 3 (0.01%) | 6.1 | 2605522 yashee /jəˈʃi:/; 2606130 fishes /fəˈʃi:z/; 2606421 rishee /rɪˈʃi:/ | banshee; she; xi |
| 276 | `b ˈeɪ n` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2605013 bange /beɪndʒ/; 2606030 baindace /ˈbeɪnˌdeɪs/; 2606373 baint /beɪnt/ | bane; urbane |
| 277 | `f r ɪ` | 14 (0.07%) | 2 (0.01%) | 6.0 | 2605810 frimedes /frəˈmi:dz/; 2607637 frerelfeth /frɪˈri:l.fəθ/; 2607654 friscrats /frəˈskræts/ | epinephrine; suffrage |
| 278 | `ˈeɪ ʃ i:` | 37 (0.18%) | 6 (0.03%) | 6.0 | 2604927 vemilvertacey /vi:ˈmɪl.vɚˌtʰeɪ.ʃi:/; 2604986 seishy /ˈseɪ.ʃi:/; 2605195 feishy /ˈfeɪ.ʃi:/ | emaciate; fellatio; glaciate |
| 279 | `b ə #` | 42 (0.21%) | 7 (0.03%) | 5.9 | 2604148 keymba /ˈkʰi:m.bə/; 2604604 moubas /ˈmu.bəz/; 2604668 poshoromba /pʰəʊˈʃɔ.rəm.bə/ | amoeba; jojoba; mamba |
| 280 | `d ˈɪ m` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2604425 dembie /ˈdɪm.bi:/; 2605071 holindimpanony /ˌhəʊ.lənˌdɪm.pəˈnɑ.ni:/; 2605580 demateaw /ˈdɪ.mə.tɑ/ | dim; diminution; dimple |
| 281 | `k ˈæ k` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2606411 cackling /ˈkʰæ.kʰəl.ɪŋ/; 2608819 khakouder /ˈkæˌkʰaʊd.ɚ/; 2609381 cackward /ˈkʰæ.kʰwɚd/ | cackle; cactus; khakis |
| 282 | `ˈeɪ h` | 19 (0.10%) | 3 (0.01%) | 5.8 | 2605198 bayhy /ˈbeɪ.hi:/; 2606722 jittorcahern /ˌdʒɪ.tɚˈkeɪ.hɚn/; 2607117 rechahes /ˌrɪˈtʃeɪ.həz/ | greyhound; mayhem; playhouse |
| 283 | `w i: #` | 24 (0.12%) | 4 (0.02%) | 5.7 | 2604339 passuy /ˈpʰæ.swi:/; 2604411 trousuy /ˈtʰruʒ.wi:/; 2605801 athwiing /ˈæθ.wi:.ɪŋ/ | colloquy; kiwi; soliloquy |
| 284 | `h ˈaɪ t` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605689 heightying /ˈhaɪ.ti:.ɪŋ/; 2605722 highted /ˈhaɪ.təd/; 2606811 hytists /ˈhaɪ.tʰəsts/ | height; heighten |
| 285 | `t ˈeɪ d` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2604587 attaidurchin /əˈtʰeɪ.dɚ.tʃən/; 2604612 dintaid /dənˈtʰeɪd/; 2605740 dectadida /dɪkˈtʰeɪ.di:.də/ | stadium; staid |
| 286 | `v ə m` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605851 binvamed /ˈbaɪn.vəmd/; 2608176 entertavum /ˌɛn.tɚˈtʰeɪ.vəm/; 2608373 ciduvimecipely /ˌsɪˈdʒu.vəˌmi:.saɪp.li:/ | gravimeter; ovum |
| 287 | `ɪ g #` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605058 jerpig /ˈdʒɚ.pɪg/; 2605068 rabbonodeveppig /ˌræ.bəˈnɑ.dʒi:.vɛ.pɪg/; 2610324 verfig /ˈvɚ.fɪg/ | pfennig; shindig |
| 288 | `ˈu h` | 13 (0.07%) | 2 (0.01%) | 5.6 | 2605791 douhuing /ˈdu.hu.ɪŋ/; 2609883 touhas /ˈtʰu.həz/; 2609920 assoohm /əˈsu.həm/ | brouhaha; shoehorn |
| 289 | `h ɪ` | 88 (0.44%) | 16 (0.08%) | 5.6 | 2604027 hivield /hɪˈvi:ld/; 2604269 hemotterst /hɪˈmɑ.tʰɚst/; 2604318 lislagehic /ˌlaɪ.ləˈgi:.hɪk/ | hereafter; hereby; herein |
| 290 | `n ˈi: l` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2606434 lannealing /ˌlæˈni:l.ɪŋ/; 2608058 ninnilds /nəˈni:ldz/; 2608305 obnieldity /əbˈni:ld.ɪ.ti:/ | anneal; corneal; kneel |
| 291 | `t ɚ dʒ` | 18 (0.09%) | 3 (0.01%) | 5.5 | 2606261 ainterjuring /ˈeɪn.tɚˌdʒʊr.ɪŋ/; 2607495 benterjingening /ˌbɪn.tʰɚˈdʒɪŋ.gən.ɪŋ/; 2610986 illetyrge /ˈɪ.lə.tɚdʒ/ | interject; interjection; liturgy |
| 292 | `p ə m` | 23 (0.12%) | 4 (0.02%) | 5.4 | 2604873 flimpum /ˈflɪm.pʰəm/; 2606484 reampumed /ˈri:m.pʰəmd/; 2607058 soteferpum /ˈsəʊt.fɚ.pəm/ | anthropomorphic; anthropomorphism; dopamine |
| 293 | `r ˈɑ #` | 23 (0.12%) | 4 (0.02%) | 5.4 | 2605568 crah /kʰrɑ/; 2606460 drahs /drɑz/; 2606676 praw /pʰrɑ/ | bra; hurrah; rah |
| 294 | `h ə l` | 28 (0.14%) | 5 (0.02%) | 5.4 | 2606200 outcocalehal /ˈaʊt.kʰəˌkʰeɪl.həl/; 2606414 elophehal /ˌɪ.ləˈfɪ.həl/; 2607102 disherhaler /dɪˈʃɚ.həl.ɚ/ | exhalation; hallucinate; hallucination |
| 295 | `ˈɛ r ˈi:` | 28 (0.14%) | 5 (0.02%) | 5.4 | 2604177 flairetes /ˈflɛˌri:ts/; 2604707 ollarield /ˈɑˌlɛˌri:ld/; 2607089 skerields /ˈskɛˌri:ldz/ | actuary; libertarian; librarian |
| 296 | `# ˈɪ ʃ` | 27 (0.14%) | 5 (0.02%) | 5.2 | 2604891 eshock /ˈɪˌʃɑk/; 2604922 issiling /ˈɪ.ʃəl.ɪŋ/; 2604978 issemn /ˈɪˌʃɛm/ | issuance; issue; issued |
| 297 | `s ɚ s` | 17 (0.09%) | 3 (0.01%) | 5.2 | 2604728 rexcersed /ˈrɛk.sɚst/; 2605232 reacsurstal /ˌrɪˌækˈsɚst.əl/; 2608065 cerstripuba /sɚˈstrɪ.pʰə.bə/ | exercise; exorcism; exorcist |
| 298 | `# g ɪ` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604667 guisheet /gɪˈʃi:t/; 2605143 guiliting /gɪˈli:t.ɪŋ/; 2605501 gitode /gɪˈtʰəʊd/ | gimmicky; guitar |
| 299 | `# ˈɚ k` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604137 archetoing /ˈɚkˌtʰəʊ.ɪŋ/; 2605772 arctuses /ˈɚk.təs.ɪz/; 2607380 irkser /ˈɚks.ɚ/ | irk; irksome |
| 300 | `d ˈaʊ #` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2606902 slidows /sləˈdaʊz/; 2608149 shoedau /ˈʃuˌdaʊ/; 2608827 scodow /ˈskɔˌdaʊ/ | endow; landau |
| 301 | `k ˈæ ŋ` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604940 canksple /ˈkʰæŋk.spəl/; 2605185 canksote /ˈkʰæŋkˌsəʊt/; 2605350 scangous /ˈskæŋ.əs/ | canker; kangaroo |
| 302 | `k ˈɪ s` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604450 dichist /daɪˈkɪst/; 2605876 chisk /kʰɪsk/; 2606455 chistened /ˈkʰɪ.sənd/ | anarchist; kiss |
| 303 | `n ˈi: s` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604440 sanneases /ˈsæˌni:s.əz/; 2605033 penesunances /pʰəˈni:.sə.nəns.ɪz/; 2607213 sunices /suˈni:s.ɪz/ | niece; psychokinesis |
| 304 | `p ɪ ʃ` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604757 pescom /pɪˈʃɑm/; 2611179 turbipish /ˈtʰɚ.bi:.pɪʃ/; 2611284 pishers /pʰəˈʃɚz/ | impish; sheepish |
| 305 | `w ɚ t` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604794 reneizworts /ˌrɪˈni:ʒ.wɚts/; 2605461 elftwart /ˈɛlf.tʰwɚt/; 2607679 passworted /ˈpʰɔ.swɚt.ɪd/ | liverwort; stalwart |
| 306 | `ʃ ˈɑ #` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2604274 eschah /ˈɛˌʃɑ/; 2604663 easha /ɪˈʃɑ/; 2610203 rebeashaing /ˌrɪˈbɛˌʃɑ.ɪŋ/ | pasha; shah |
| 307 | `ˈi: h ə` | 12 (0.06%) | 2 (0.01%) | 5.2 | 2605008 fehamited /ˈfi:.həˌmaɪt.ɪd/; 2605835 fessofanehase /fəˌsɔ.fəˈni:.həs/; 2608825 mehallexips /ˈmi:.həˌlɪg.zəps/ | rehabilitate; rehabilitation |
| 308 | `ˈi: ʒ` | 41 (0.20%) | 8 (0.04%) | 5.1 | 2604018 chesiat /ˈkʰi:ʒ.ət/; 2604057 wheretanesia /ˌwɛr.tʰəˈni:ʒ.ə/; 2604327 aweasibum /əˈwi:ʒ.ə.bəm/ | adhesion; amnesia; anesthesia |
| 309 | `ŋ ɚ` | 31 (0.15%) | 6 (0.03%) | 5.1 | 2604059 nangern /ˈnæŋ.ɚn/; 2604901 amanorm /ˌæˈmæŋ.ɚm/; 2605180 ongerfy /ˌɔŋ.ɚˈfaɪ/ | cliffhanger; conger; gunslinger |
| 310 | `l ˈɛ d` | 21 (0.10%) | 4 (0.02%) | 5.0 | 2604356 recolled /ˌrɪ.kʰəˈlɛd/; 2604394 chumphiledding /ˈtʃʌm.fəˌlɛd.ɪŋ/; 2605794 domplead /dəmˈpʰlɛd/ | bobsled; lead; leaden |
| 311 | `ʃ ˈəʊ #` | 16 (0.08%) | 3 (0.01%) | 4.9 | 2604264 show /ʃəʊ/; 2604277 fanshowing /fənˈʃəʊ.ɪŋ/; 2605702 nuishows /ˌnuˈʃəʊz/ | roadshow; show; sideshow |
| 312 | `ɪ p #` | 72 (0.36%) | 15 (0.07%) | 4.9 | 2604093 elltilizantibonophip /ˌɪl.tɪ.lə.zən.təˈbɑ.nə.fɪp/; 2604380 ghounababip /guˈnæ.bə.bəp/; 2604507 immip /ˈɪ.mɪp/ | acquaintanceship; catnip; cowslip |
| 313 | `m ə b` | 25 (0.13%) | 5 (0.02%) | 4.8 | 2605998 mabentialer /məˈbi:n.ʃəl.ɚ/; 2606357 rantomammabin /ˌræn.təˈmæ.mə.bən/; 2606543 preporphermaba /ˌpʰri:.pɔrˈfɛr.mə.bə/ | estimable; flammability; flammable |
| 314 | `t ˈi: l` | 48 (0.24%) | 10 (0.05%) | 4.8 | 2604563 inhornteel /ˌɪn.hɔrnˈtʰi:l/; 2604915 goatiltiquy /gəʊˈtʰi:l.tʰə.kʰi:/; 2605203 awestateld /ˈɑ.stəˌtʰi:ld/ | genteel; steal; steel |
| 315 | `# l ɪ` | 34 (0.17%) | 7 (0.03%) | 4.8 | 2604585 lisertoolize /lɪˈsɪr.tuˌlaɪz/; 2605419 lyricaleenthed /lɪˈrɪ.kʰəˌli:nθt/; 2606017 lifecting /ləˈfɛkt.ɪŋ/ | linguine; linguistic; linguistically |
| 316 | `# ʃ ɪ` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2606463 shingadyfiest /ʃɪŋˈeɪ.di:.fi:.əst/; 2607676 shizzahs /ʃɪˈzɑz/; 2607741 shituling /ʃɪˈtʰul.ɪŋ/ | chicanery; chiffon |
| 317 | `f ˈaɪ d` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2607414 ressitorefide /ˌrɛ.səˈtʰɔ.ri:ˌfaɪd/; 2609557 inifide /ˈɪ.nəˌfaɪd/; 2611425 donfidely /dənˈfaɪd.li:/ | confide; sulfide |
| 318 | `g ˈeɪ #` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2606074 phiggae /fɪˈgeɪ/; 2607986 kuggaeal /ˌkʰʌˈgeɪ.əl/; 2608885 gaggaes /ˈgæˌgeɪz/ | gay; reggae |
| 319 | `p ɚ l` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2604191 tardspurld /ˈtʰɑrd.spɚld/; 2608013 perlifurlooory /pʰɚˌlɪ.fɚˈlu.ɔr.i:/; 2611347 pearloidment /pʰɚˈlɔɪd.mənt/ | hyperlink; purloin |
| 320 | `s ɚ k` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2604437 dixarking /ˈdɪk.sɚk.ɪŋ/; 2605914 discircatard /ˌdɪs.sɚˈkʰeɪ.tʰɚd/; 2611648 tiensarking /ˈtʰaɪn.sɚk.ɪŋ/ | circadian; circuitous |
| 321 | `t ˈəʊ k` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2605585 aeratoke /ˌɛ.rəˈtʰəʊk/; 2608389 hintokes /ˈhɪnˌtʰəʊks/; 2609014 tartoctining /tʰɑrˈtʰəʊk.tʰən.ɪŋ/ | stoke; token |
| 322 | `t ˈɚ k` | 11 (0.06%) | 2 (0.01%) | 4.8 | 2607119 dittorkest /dɪˈtʰɚk.ɪst/; 2609556 stercrup /ˈstɚ.kʰrəp/; 2609940 minterctisting /ˌmɪnˈtʰɚk.tʰəst.ɪŋ/ | turkey; turquoise |
| 323 | `ˈeɪ n t` | 102 (0.51%) | 22 (0.11%) | 4.7 | 2604014 bunnaint /ˈbʌˌneɪnt/; 2604192 hondant /ˈhʌnˌdeɪnt/; 2604374 cantate /ˈkʰeɪnˌtʰeɪt/ | acquaint; acquaintance; acquaintanceship |
| 324 | `d ˈi: t` | 20 (0.10%) | 4 (0.02%) | 4.7 | 2604514 pidited /pʰɪˈdi:t.əd/; 2605328 vendeatal /vənˈdi:t.əl/; 2606106 birditful /ˈbɚˌdi:t.fəl/ | detainee; detoured; detox |
| 325 | `d ˈəʊ l` | 20 (0.10%) | 4 (0.02%) | 4.7 | 2604840 vemuburdoler /vɪˈmʌ.bɚˌdəʊl.ɚ/; 2607789 adabedolts /ˈæ.də.bi:ˌdəʊlts/; 2607898 dolts /dəʊlts/ | condolence; doldrums; dole |
| 326 | `h ɛ` | 20 (0.10%) | 4 (0.02%) | 4.7 | 2604593 fornaheting /ˈfɔrˌnaɪ.hɛt.ɪŋ/; 2604673 hemadence /hɪˈmæ.dəns/; 2604996 reskahents /ˌrɪˈskɑ.hɪnts/ | forehead; heptathlon; heraldic |
| 327 | `r ˈɔ r` | 20 (0.10%) | 4 (0.02%) | 4.7 | 2607752 crorined /ˈkʰrɔˌri:nd/; 2608142 broarald /ˈbrɔ.rəld/; 2608406 groraled /ˈgrɔ.rəld/ | drawer; extraordinarily; roar |
| 328 | `ˈi: n θ` | 38 (0.19%) | 8 (0.04%) | 4.7 | 2604467 calenth /kʰəˈli:nθ/; 2605419 lyricaleenthed /lɪˈrɪ.kʰəˌli:nθt/; 2605687 byngenth /ˈbɪnˌdʒi:nθ/ | eighteenth; fifteenth; fourteenth |
| 329 | `ɚ n #` | 119 (0.59%) | 26 (0.12%) | 4.7 | 2604059 nangern /ˈnæŋ.ɚn/; 2604091 chedernism /ˈtʃɛ.dɚn.əz.əm/; 2604095 arternly /ˈɑr.tɚn.li:/ | andiron; auburn; cavern |
| 330 | `ɚ s t` | 87 (0.43%) | 19 (0.09%) | 4.7 | 2604008 comerst /ˈkʰʌ.mɚst/; 2604246 entomersted /ˈɛn.tə.mɚst.ɪd/; 2604269 hemotterst /hɪˈmɑ.tʰɚst/ | bratwurst; cornerstone; firsthand |
| 331 | `ˈɔ #` | 127 (0.64%) | 28 (0.13%) | 4.7 | 2604058 tawnawer /ˈtʰɑˌnɔ.ɚ/; 2604150 middaw /ˈmɪˌdɔ/; 2604243 haw /hɔ/ | bylaw; caw; chainsaw |
| 332 | `# ˈɛ ʃ` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2604274 eschah /ˈɛˌʃɑ/; 2604951 heishas /ˈɛ.ʃəz/; 2605277 eschas /ˈɛ.ʃəz/ | echelon; eschewed; eschewing |
| 333 | `b ˈi: n` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2605998 mabentialer /məˈbi:n.ʃəl.ɚ/; 2607201 bensign /ˈbi:n.sən/; 2608445 bendart /ˈbi:nˌdɑrt/ | bean; soybean; verbena |
| 334 | `b ˈʊ r` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2604164 burompy /ˈbʊ.rəm.pi:/; 2608391 booroinal /ˌbʊˈrɔɪn.əl/; 2611006 mogeboor /ˈmɑ.dʒəˌbʊr/ | boor; boorish; bourgeoisie |
| 335 | `k ˈu s` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2604820 outcoosting /ˈaʊtˌkʰust.ɪŋ/; 2607401 coos /kʰus/; 2608934 cooses /ˈkʰus.ɪz/ | acoustic; acoustically; coos |
| 336 | `p ə dʒ` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2605214 bysimpage /bəˈzɪm.pʰədʒ/; 2605452 rempaged /ˈri:m.pʰədʒd/; 2608781 pejusuama /pʰəˈdʒuʒ.wə.mə/ | apogee; pajama; pejorative |
| 337 | `tʃ ə #` | 15 (0.07%) | 3 (0.01%) | 4.6 | 2604068 flicostha /flɪˈkʰɑs.tʃə/; 2604787 catchas /ˈkʰæ.tʃəz/; 2605020 swostas /ˈswəʊs.tʃəz/ | betcha; dacha; gotcha |
| 338 | `d ˈi: n` | 32 (0.16%) | 7 (0.03%) | 4.5 | 2604122 dean /di:n/; 2604364 dencay /ˈdi:nˌkʰeɪ/; 2605213 caudines /ˈkʰɑˌdi:nz/ | clonidine; dean; denationalization |
| 339 | `l d #` | 354 (1.77%) | 83 (0.40%) | 4.4 | 2604006 learald /ˈlɛ.rəld/; 2604017 honlatled /ˈɑn.lə.tʰəld/; 2604027 hivield /hɪˈvi:ld/ | afield; airfield; backfield |
| 340 | `# ˈʌ b` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2608301 aberteer /ˈʌ.bɚˌtʰi:r/; 2608675 aboard /ˈʌˌbɔrd/; 2609558 abluva /ˈʌˌblu.və/ | ablate; ablation |
| 341 | `h ɪ l` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604753 dehyllable /ˈdɪ.həl.ə.bəl/; 2607097 hillanda /həˈleɪn.də/; 2611538 hilladerel /hɪˈleɪ.dɚl/ | hilarious; hilarity |
| 342 | `k ˈeɪ b` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604144 ficable /fəˈkʰeɪ.bəl/; 2605793 scable /ˈskeɪ.bəl/; 2606947 eccabertark /ˌɪˈkʰeɪ.bɚ.tɚk/ | cable; cablegram |
| 343 | `k ˈɔ s` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604650 caust /kʰɔst/; 2604837 cuckossed /ˈkʰʌˌkʰɔst/; 2605662 caustied /ˈkɔˌstaɪd/ | accost; holocaust |
| 344 | `k ˈɚ n` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2605864 kerndle /ˈkʰɚn.dəl/; 2607350 colonion /ˈkʰɚn.jən/; 2608140 coloniciles /ˈkʰɚˌnɪ.səlz/ | colonel; kernel |
| 345 | `k ˈɚ ʒ` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604129 cursiuff /ˈkʰɚʒˌʌf/; 2606407 cursiexia /ˈkʰɚʒˌɛk.ʃə/; 2609892 umacregiles /ˌʌ.məˈkʰɚʒ.əlz/ | excursion; incursion |
| 346 | `l æ n` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604949 slansurd /slənˈsɚd/; 2606776 plandoted /pʰlænˈdəʊt.ɪd/; 2607019 blangone /blænˈgəʊn/ | clandestine; transplantation |
| 347 | `m b ɪ` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604039 lambymed /ˈlæm.bəmd/; 2612055 plambinored /ˈpʰlæm.bɪ.nɚd/; 2612248 flibowmbin /ˌflɪˈbəʊm.bən/ | ambiguity; gambit |
| 348 | `m b ˈɔ` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2605343 phembobbin /fəmˈbɔ.bən/; 2609215 prembort /ˈpʰri:mˌbɔrt/; 2609973 umborgely /əmˈbɔrdʒ.li:/ | discombobulate; emboss |
| 349 | `n s ˈəʊ` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2606007 tansoak /ˈtʰænˌsəʊk/; 2606018 glonso /glənˈsəʊ/; 2606296 ansews /ənˈsəʊz/ | consolable; consoling |
| 350 | `n ˈaɪ d` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604340 snidloffed /ˈsnaɪdˌlɔft/; 2604615 nidice /ˈnaɪ.dəs/; 2609092 pornidely /ˈpʰɔrˌnaɪd.li:/ | cyanide; snide |
| 351 | `ə v #` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2606778 troctive /ˈtʰrɑk.təv/; 2610301 cocolternive /kʰəˈkʰəʊl.tʰɚ.nəv/; 2610370 grottive /ˈgrɔ.təv/ | olive; percussive |
| 352 | `ɪ n dʒ` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604332 cytinjure /ˈsaɪ.tɪnˌdʒʊr/; 2606900 fingeaches /fɪnˈdʒi:tʃ.əz/; 2608026 mingenned /mɪnˈdʒɛnd/ | harbinger; laryngitis |
| 353 | `ˈu z m` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2610917 paybolusmic /ˌpʰeɪ.bəˈluz.mɪk/; 2613829 proosmy /ˈpʰruz.mi:/; 2617107 dixewsmas /dɪkˈsuz.məz/ | newsman; newsmen |
| 354 | `ˈɔ r əʊ` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2604028 horrow /ˈhɔ.rəʊ/; 2604508 barrow /ˈbɔ.rəʊ/; 2605503 orrow /ˈɔ.rəʊ/ | chlorofluorocarbon; saguaro |
| 355 | `ˈəʊ l j` | 10 (0.05%) | 2 (0.01%) | 4.4 | 2607761 folure /ˈfəʊlˌjʊr/; 2610271 bremoliondavenet /brɪˌməʊl.jənˈdeɪ.və.nɪt/; 2610295 ganolumy /ˈgæˌnəʊl.ju.mi:/ | imbroglio; magnolia |
| 356 | `ɪ n d` | 35 (0.17%) | 8 (0.04%) | 4.4 | 2604183 tindye /tʰənˈdaɪ/; 2604239 inducumbaster /ənˈdu.kʰəm.bə.stɚ/; 2604456 windrield /wɪnˈdri:ld/ | appendectomy; endearment; endeavor |
| 357 | `ɪ tʃ` | 35 (0.17%) | 8 (0.04%) | 4.4 | 2604219 cichem /səˈtʃɛm/; 2605645 oritch /ˈɔ.rɪtʃ/; 2605841 aniatursiy /ə.nəˈtʃɚʒ.i:/ | divestiture; eldritch; furniture |
| 358 | `ˈaɪ n d` | 122 (0.61%) | 29 (0.14%) | 4.3 | 2604173 undinded /ˌʌnˈdaɪnd.ɪd/; 2604320 bodescrind /ˈbəʊ.dəˌskraɪnd/; 2604542 kindstize /ˈkaɪndˌstaɪz/ | behind; bind; blind |
| 359 | `# dʒ ɪ` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2604055 jivimbencism /dʒɪˈvɪm.bəns.ɪz.əm/; 2604352 unjilarncet /ˌʌn.dʒəˈlɚn.sət/; 2606386 gicleted /dʒɪˈkʰli:t.ɪd/ | gymnasium; gymnastic; jingoistic |
| 360 | `d l ə` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2605109 woodlate /ˈwʊd.lət/; 2608920 urbidlalicken /jɚˈbaɪd.lə.lɪ.kən/; 2609031 lidelets /ˈlaɪd.ləts/ | bedlam; hoodlum; windlass |
| 361 | `l t ɪ` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2604093 elltilizantibonophip /ˌɪl.tɪ.lə.zən.təˈbɑ.nə.fɪp/; 2606895 amorltymize /ˌæˈmɚl.təm.aɪz/; 2607177 overensealtings /ˈəʊ.vɚ.ɪnˌsi:l.tʰɪŋz/ | cultivation; multilateral; revolting |
| 362 | `n ˈi: m` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2604417 scaneems /skəˈni:mz/; 2604939 ravanemoly /ˌræ.vəˈni:.mə.li:/; 2605093 kneemive /ˈni:m.ɪv/ | anemia; anemic; phonemic |
| 363 | `n ˈi: t` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2605409 whinitebaing /wɪˈni:.tə.bə.ɪŋ/; 2605823 raronitpout /ˌræˌrʌˈni:tˌpʰaʊt/; 2606793 turneat /ˈtʰɚˌni:t/ | bonito; incognito; neat |
| 364 | `r ˈu n` | 14 (0.07%) | 3 (0.01%) | 4.3 | 2606179 runates /ˈru.nəts/; 2609133 fairune /ˈfɛˌrun/; 2610882 prunaled /ˈpʰru.nəld/ | croon; prune; rune |
| 365 | `p r ˈeɪ` | 51 (0.26%) | 12 (0.06%) | 4.3 | 2604740 praking /ˈpʰreɪk.ɪŋ/; 2604989 pracias /ˈpʰreɪ.ʃəz/; 2605141 unprate /ˌʌnˈpʰreɪt/ | appraise; deprave; hairspray |
| 366 | `h ˈæ k` | 18 (0.09%) | 4 (0.02%) | 4.3 | 2604741 hacker /ˈhæk.ɚ/; 2605906 hacking /ˈhæk.ɪŋ/; 2607094 hacking /ˈhæk.ɪŋ/ | hack; hackle; hackney |
| 367 | `l ˈi: m` | 18 (0.09%) | 4 (0.02%) | 4.3 | 2604209 gergleam /dʒɚˈgli:m/; 2609066 cleam /kʰli:m/; 2611249 deleamed /ˈdɪˌli:md/ | agleam; gleam; lemur |
| 368 | `ˈæ d ɚ` | 18 (0.09%) | 4 (0.02%) | 4.3 | 2605927 cadorve /ˈkʰæ.dɚv/; 2606169 taderns /ˈtʰæ.dɚnz/; 2606955 vaderscore /ˈvæ.dɚˌskɔr/ | adoration; bladder; gallbladder |
| 369 | `ˈɪ k l` | 18 (0.09%) | 4 (0.02%) | 4.3 | 2605528 ecleands /ˈɪ.kʰli:ndz/; 2608597 declide /ˈdɪˌkʰlaɪd/; 2608905 bilicklas /bəˈlɪ.kʰləz/ | acyclovir; bicyclist; bricklayer |
| 370 | `i: d` | 63 (0.32%) | 15 (0.07%) | 4.3 | 2604979 rediles /ri:ˈdi:lz/; 2605297 enreadatial /ˌɪn.ri:ˈdeɪ.ʃəl/; 2605315 edisscrity /i:ˈdɪ.skrəˌtʰi:/ | antidepressant; bandleader; birdied |
| 371 | `d ˈɪ t` | 22 (0.11%) | 5 (0.02%) | 4.3 | 2605215 detlifed /ˌdɪt.lɪˈfɛd/; 2606137 dedittener /ˌdɪˈdɪ.tən.ɚ/; 2606381 ditteding /ˈdɪ.təd.ɪŋ/ | detach; ditsy; ditto |
| 372 | `t ɪ ʃ` | 22 (0.11%) | 5 (0.02%) | 4.3 | 2604032 gantish /ˈgæn.tʰɪʃ/; 2606051 attishing /ˈæ.tʰɪʃ.ɪŋ/; 2606317 reclystishes /ˌrɪˈkʰlɪ.stɪʃ.ɪz/ | brutish; fetish; flattish |
| 373 | `t ˈəʊ l` | 22 (0.11%) | 5 (0.02%) | 4.3 | 2605151 tolsixing /ˈtʰəʊl.sɪks.ɪŋ/; 2606193 toldle /ˈtʰəʊl.dəl/; 2606967 stollsies /ˈstəʊl.si:z/ | ayatollah; extol; tole |
| 374 | `ˈeɪ n d` | 22 (0.11%) | 5 (0.02%) | 4.3 | 2604086 veinda /ˈveɪn.də/; 2604265 slanderts /ˈsleɪn.dɚts/; 2604586 chandaing /ˈkʰeɪn.də.ɪŋ/ | attainder; harebrained; raindrop |
| 375 | `d ˈɪ ŋ` | 26 (0.13%) | 6 (0.03%) | 4.2 | 2605069 dingern /ˈdɪŋ.gɚn/; 2606242 dingie /ˈdɪŋ.gi:/; 2607465 dingake /ˈdɪŋˌeɪk/ | ding; dinghy; dingle |
| 376 | `s ˈaɪ l` | 26 (0.13%) | 6 (0.03%) | 4.2 | 2605378 sildly /ˈsaɪld.li:/; 2605649 cile /saɪl/; 2605760 elfincileness /ˈɛl.fɪnˌsaɪl.nəs/ | asylum; irreconcilable; reconcile |
| 377 | `t ɪ l` | 26 (0.13%) | 6 (0.03%) | 4.2 | 2604093 elltilizantibonophip /ˌɪl.tɪ.lə.zən.təˈbɑ.nə.fɪp/; 2605065 tilifeas /tʰɪˈlaɪ.fəz/; 2605932 nolpitilted /ˈnəʊl.pʰə.tɪlt.əd/ | dactyl; infantile; multilateral |
| 378 | `s ˈaɪ n` | 38 (0.19%) | 9 (0.04%) | 4.2 | 2605395 tricind /ˈtʰrɪˌsaɪnd/; 2605531 insigning /ˈɪnˌsaɪn.ɪŋ/; 2605900 signiverpt /ˈsaɪ.nə.vɚpt/ | assign; consign; cynosure |
| 379 | `ˈəʊ ʒ` | 53 (0.27%) | 13 (0.06%) | 4.1 | 2604117 gosuecam /ˈgəʊʒˌweɪ.kəm/; 2604165 senimosies /ˌsɛ.nəˈməʊʒ.i:z/; 2604475 losimying /ˈləʊʒ.mi:.ɪŋ/ | ambrosia; ambrosial; closure |
| 380 | `k ˈɔ l` | 21 (0.10%) | 5 (0.02%) | 4.1 | 2606431 call /kʰɔl/; 2606905 called /kʰɔld/; 2609519 gopycol /ˌgɑ.pi:ˈkʰɔl/ | call; callback; catcall |
| 381 | `p ˈi: n` | 21 (0.10%) | 5 (0.02%) | 4.1 | 2604013 somepien /ˈsʌmˌpʰi:n/; 2604147 speansit /ˈspi:nˌsɪt/; 2604809 ampinverged /æmˈpʰi:n.vɚgd/ | peanut; penalizing; penile |
| 382 | `t ˈi: d` | 21 (0.10%) | 5 (0.02%) | 4.1 | 2606083 valancenteed /ˌvæˈlæn.sənˌtʰi:d/; 2606521 relteadhitals /ˌrɪlˈti:d.hə.təlz/; 2606615 shatteeded /ˈʃæˌtʰi:d.ɪd/ | guaranteed; steed; tedious |
| 383 | `ɪ r` | 138 (0.69%) | 35 (0.17%) | 4.1 | 2604061 reribysug /rɪˈrɪ.bə.səg/; 2604398 irrabobbons /ɪˈræ.bɔ.bənz/; 2604436 bliraph /bləˈræf/ | bacteriology; berate; cashmere |
| 384 | `f ɪ s` | 17 (0.09%) | 4 (0.02%) | 4.1 | 2604551 draffice /ˈdræ.fɪs/; 2604686 ratfistorm /ˈræt.fɪ.stɚm/; 2606080 phystortibral /fəˈstɔr.tə.brəl/ | artifice; office; pacifist |
| 385 | `t ɪ m` | 17 (0.09%) | 4 (0.02%) | 4.1 | 2604541 anstimbans /ˈæn.stəm.bənz/; 2605122 timinfaing /tʰɪˈmɪn.fə.ɪŋ/; 2606342 difetimped /ˈdaɪf.tʰɪm.pəd/ | guesstimate; optimistically; sanctimony |
| 386 | `ˈeɪ ʒ` | 48 (0.24%) | 12 (0.06%) | 4.0 | 2604001 obeizmal /əˈbeɪʒ.məl/; 2604788 blaziaoed /ˈbleɪʒˌaʊd/; 2605587 birmasimal /bɚˈmeɪʒ.məl/ | abrasion; aphasia; beige |
| 387 | `r ɪ n` | 40 (0.20%) | 10 (0.05%) | 4.0 | 2604338 preneigh /pʰrɪˈneɪ/; 2604764 audorent /ˈɔˌdɔ.rənt/; 2604887 erinteems /ˈɛ.rɪnˌtʰi:mz/ | aspirin; ephedrine; epinephrine |
| 388 | `s ə #` | 40 (0.20%) | 10 (0.05%) | 4.0 | 2604404 mounsas /ˈmaʊn.səz/; 2604703 eatibersa /i:ˈtɪ.bɚ.sə/; 2604870 chesteing /ˈtʃɛ.sə.ɪŋ/ | balsa; kielbasa; matzoh |
| 389 | `ɑ #` | 40 (0.20%) | 10 (0.05%) | 4.0 | 2604062 epexilonna /ˌɛ.pəkˈsɪ.lə.nə/; 2604111 eltanhas /ˈɛl.tʰən.hɑz/; 2605280 rhephas /ˈri:.pʰəz/ | alleluia; aloha; balaclava |
| 390 | `# h ɛ` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2604673 hemadence /hɪˈmæ.dəns/; 2605147 headmetan /hɛdˈmɛ.tən/; 2605602 helindles /hɛˈlɪn.dəlz/ | heptathlon; heraldic; hexagonal |
| 391 | `l d s` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2605600 nildsize /ˈnaɪldˌsaɪz/; 2607806 pildsided /ˈpʰaɪld.səd.ɪd/; 2608053 hildsas /ˈhaɪld.sɑz/ | feldspar; goldsmith; oldster |
| 392 | `r ˈu ʒ` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2604411 trousuy /ˈtʰruʒ.wi:/; 2604672 rousifed /ˈruʒˌi:ft/; 2607585 brusia /ˈbruʒ.ə/ | extrusion; intrusion; rouge |
| 393 | `v ˈeɪ n` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2604086 veinda /ˈveɪn.də/; 2604641 tarvanged /ˈtʰɑrˌveɪndʒd/; 2607626 obvainting /əbˈveɪnt.ɪŋ/ | vain; vane; vein |
| 394 | `ŋ i:` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2606457 ejinekin /ɪˈdʒɪŋ.i:.kən/; 2607308 fawmanangy /ˌfɔ.məˈnæŋ.i:/; 2607887 thangy /ˈθæŋ.i:/ | dinghy; stringy; thingy |
| 395 | `ˈaɪ t l` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2606122 eyetelens /ˈaɪt.lənz/; 2607018 equitlemn /ˌɛˈkʰwaɪt.ləm/; 2607141 ditelines /ˈdaɪtˌlaɪnz/ | nightlife; sprightly; unsightly |
| 396 | `ˈæ f ɚ` | 13 (0.07%) | 3 (0.01%) | 4.0 | 2605596 affertaing /ˈæ.fɚ.tʰə.ɪŋ/; 2605849 vaphorder /ˈvæ.fɚd.ɚ/; 2607152 affering /ˈæ.fɚ.ɪŋ/ | afferent; affirmation; aphorism |
| 397 | `ʒ ə #` | 28 (0.14%) | 7 (0.03%) | 4.0 | 2604057 wheretanesia /ˌwɛr.tʰəˈni:ʒ.ə/; 2604691 sursia /ˈsɚʒ.ə/; 2605286 thresia /ˈθri:ʒ.ə/ | ambrosia; amnesia; anesthesia |
| 398 | `n s ˈi:` | 43 (0.21%) | 11 (0.05%) | 3.9 | 2604210 ancine /ənˈsi:n/; 2604530 venceiving /ˈvɛnˌsi:v.ɪŋ/; 2604601 dainseed /ˈdeɪnˌsi:d/ | conceal; concede; conceit |
| 399 | `ˈu v #` | 24 (0.12%) | 6 (0.03%) | 3.9 | 2604051 yearduves /jɚdˈjuvz/; 2605480 troove /tʰruv/; 2605724 eschoove /ˈɛˌʃuv/ | approve; behoove; countermove |
| 400 | `s ˈɛ r` | 50 (0.25%) | 13 (0.06%) | 3.9 | 2604322 sere /sɛr/; 2604744 dexcerit /dɪkˈsɛ.rət/; 2604852 drandsered /ˈdrændˌsɛrd/ | acerbic; cerebral; ceremony |
